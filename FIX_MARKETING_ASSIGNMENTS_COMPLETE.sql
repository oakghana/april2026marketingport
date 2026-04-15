-- =====================================================
-- COMPREHENSIVE FIX FOR MARKETING ASSIGNMENTS
-- Fixes: "Could not find a relationship between marketing_team_assignments and user_profiles"
-- Run this in Supabase SQL editor
-- =====================================================

-- STEP 1: Check if table exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_tables WHERE tablename = 'marketing_team_assignments') THEN
    -- Create the table if it doesn't exist
    CREATE TABLE marketing_team_assignments (
      id SERIAL PRIMARY KEY,
      request_type VARCHAR(50) NOT NULL CHECK (request_type IN ('pest', 'meeting', 'card', 'flight', 'hotel', 'protocol')),
      pest_request_id INTEGER REFERENCES pest_requests(id) ON DELETE CASCADE,
      meeting_request_id UUID REFERENCES meeting_requests(id) ON DELETE CASCADE,
      card_request_id UUID REFERENCES card_requests(id) ON DELETE CASCADE,
      flight_request_id UUID REFERENCES flight_requests(id) ON DELETE CASCADE,
      hotel_request_id UUID REFERENCES hotel_requests(id) ON DELETE CASCADE,
      assigned_to UUID NOT NULL,
      assigned_by UUID,
      location_id INTEGER REFERENCES locations(id),
      status VARCHAR(50) DEFAULT 'assigned',
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT single_request_check CHECK (
        (pest_request_id IS NOT NULL)::int +
        (meeting_request_id IS NOT NULL)::int +
        (card_request_id IS NOT NULL)::int +
        (flight_request_id IS NOT NULL)::int +
        (hotel_request_id IS NOT NULL)::int = 1
      )
    );
  END IF;
END $$;

-- STEP 2: Drop any existing foreign key constraints (they might have wrong names)
ALTER TABLE marketing_team_assignments
  DROP CONSTRAINT IF EXISTS marketing_team_assignments_assigned_to_fkey CASCADE;

ALTER TABLE marketing_team_assignments
  DROP CONSTRAINT IF EXISTS marketing_team_assignments_assigned_by_fkey CASCADE;

ALTER TABLE marketing_team_assignments
  DROP CONSTRAINT IF EXISTS fk_assigned_to CASCADE;

ALTER TABLE marketing_team_assignments
  DROP CONSTRAINT IF EXISTS fk_assigned_by CASCADE;

-- STEP 3: Add foreign key constraints with EXACT names expected by Supabase queries
ALTER TABLE marketing_team_assignments
  ADD CONSTRAINT marketing_team_assignments_assigned_to_fkey
    FOREIGN KEY (assigned_to) 
    REFERENCES user_profiles(id) 
    ON DELETE CASCADE;

ALTER TABLE marketing_team_assignments
  ADD CONSTRAINT marketing_team_assignments_assigned_by_fkey
    FOREIGN KEY (assigned_by) 
    REFERENCES user_profiles(id) 
    ON DELETE SET NULL;

-- STEP 4: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_marketing_assignments_assigned_to 
  ON marketing_team_assignments(assigned_to);

CREATE INDEX IF NOT EXISTS idx_marketing_assignments_assigned_by 
  ON marketing_team_assignments(assigned_by);

CREATE INDEX IF NOT EXISTS idx_marketing_assignments_meeting 
  ON marketing_team_assignments(meeting_request_id) 
  WHERE meeting_request_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_marketing_assignments_card 
  ON marketing_team_assignments(card_request_id) 
  WHERE card_request_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_marketing_assignments_pest 
  ON marketing_team_assignments(pest_request_id) 
  WHERE pest_request_id IS NOT NULL;

-- STEP 5: Add composite index for common queries
CREATE INDEX IF NOT EXISTS idx_marketing_assignments_type_status 
  ON marketing_team_assignments(request_type, status);

-- STEP 6: Enable Row Level Security
ALTER TABLE marketing_team_assignments ENABLE ROW LEVEL SECURITY;

-- STEP 7: Create RLS policies for marketing staff
DROP POLICY IF EXISTS "Marketing staff can view assignments" ON marketing_team_assignments;
CREATE POLICY "Marketing staff can view assignments" ON marketing_team_assignments
  FOR SELECT USING (
    auth.uid() = assigned_to OR
    auth.uid() = assigned_by OR
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office')
    )
  );

DROP POLICY IF EXISTS "Marketing heads can create assignments" ON marketing_team_assignments;
CREATE POLICY "Marketing heads can create assignments" ON marketing_team_assignments
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office')
    )
  );

DROP POLICY IF EXISTS "Marketing heads can update assignments" ON marketing_team_assignments;
CREATE POLICY "Marketing heads can update assignments" ON marketing_team_assignments
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office')
    )
  );

DROP POLICY IF EXISTS "Marketing heads can delete assignments" ON marketing_team_assignments;
CREATE POLICY "Marketing heads can delete assignments" ON marketing_team_assignments
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office')
    )
  );

-- STEP 8: Verify everything is set up correctly
SELECT 
    '✅ MARKETING ASSIGNMENTS FULLY CONFIGURED!' as status;

-- Show foreign key constraints
SELECT 
    con.conname as constraint_name,
    a.attname as column_name,
    confrelid::regclass as referenced_table,
    af.attname as referenced_column,
    con.confdeltype as on_delete_action
FROM pg_constraint con
JOIN pg_attribute a ON a.attnum = ANY(con.conkey) AND a.attrelid = con.conrelid
JOIN pg_attribute af ON af.attnum = ANY(con.confkey) AND af.attrelid = con.confrelid
WHERE con.conrelid = 'marketing_team_assignments'::regclass
  AND con.contype = 'f'
ORDER BY con.conname;

-- Show indexes
SELECT 
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'marketing_team_assignments'
ORDER BY indexname;

-- Show RLS policies
SELECT 
    polname as policy_name,
    polcmd as command,
    polpermissive as permissive,
    polroles::regrole[] as roles
FROM pg_policy
WHERE polrelid = 'marketing_team_assignments'::regclass
ORDER BY polname;
