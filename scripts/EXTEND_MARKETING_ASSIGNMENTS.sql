-- =====================================================
-- EXTEND MARKETING ASSIGNMENTS FOR MEETING & CARD REQUESTS
-- Run this in Supabase SQL Editor
-- =====================================================

-- Step 1: Update request_type check constraint to include meeting and card
ALTER TABLE marketing_team_assignments 
  DROP CONSTRAINT IF EXISTS marketing_team_assignments_request_type_check;

ALTER TABLE marketing_team_assignments 
  ADD CONSTRAINT marketing_team_assignments_request_type_check 
  CHECK (request_type IN ('pest', 'meeting', 'card'));

-- Step 2: Add columns for meeting and card request references
ALTER TABLE marketing_team_assignments 
  ADD COLUMN IF NOT EXISTS meeting_request_id INTEGER REFERENCES meeting_requests(id) ON DELETE CASCADE;

ALTER TABLE marketing_team_assignments 
  ADD COLUMN IF NOT EXISTS card_request_id INTEGER REFERENCES card_requests(id) ON DELETE CASCADE;

-- Step 3: Create indexes for new foreign keys
CREATE INDEX IF NOT EXISTS idx_mkt_assignments_meeting ON marketing_team_assignments(meeting_request_id);
CREATE INDEX IF NOT EXISTS idx_mkt_assignments_card ON marketing_team_assignments(card_request_id);

-- Step 4: Add check constraint to ensure only one request type is set
ALTER TABLE marketing_team_assignments 
  DROP CONSTRAINT IF EXISTS marketing_team_assignments_single_request_check;

ALTER TABLE marketing_team_assignments 
  ADD CONSTRAINT marketing_team_assignments_single_request_check 
  CHECK (
    (pest_request_id IS NOT NULL AND meeting_request_id IS NULL AND card_request_id IS NULL) OR
    (pest_request_id IS NULL AND meeting_request_id IS NOT NULL AND card_request_id IS NULL) OR
    (pest_request_id IS NULL AND meeting_request_id IS NULL AND card_request_id IS NOT NULL)
  );

-- Step 5: Update the generated request_id column to handle all request types
ALTER TABLE marketing_team_assignments 
  DROP COLUMN IF EXISTS request_id CASCADE;

ALTER TABLE marketing_team_assignments 
  ADD COLUMN request_id TEXT GENERATED ALWAYS AS (
    COALESCE(
      pest_request_id::text,
      meeting_request_id::text,
      card_request_id::text,
      ''
    )
  ) STORED;

-- Step 6: Create a helper function to get request details
CREATE OR REPLACE FUNCTION get_assignment_request_info(assignment_row marketing_team_assignments)
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  IF assignment_row.request_type = 'pest' THEN
    SELECT json_build_object(
      'type', 'pest',
      'id', pr.id,
      'status', pr.status,
      'priority', pr.priority,
      'description', pr.description,
      'created_at', pr.created_at
    ) INTO result
    FROM pest_requests pr
    WHERE pr.id = assignment_row.pest_request_id;
  ELSIF assignment_row.request_type = 'meeting' THEN
    SELECT json_build_object(
      'type', 'meeting',
      'id', mr.id,
      'title', mr.title,
      'meeting_date', mr.meeting_date,
      'status', mr.status,
      'created_at', mr.created_at
    ) INTO result
    FROM meeting_requests mr
    WHERE mr.id = assignment_row.meeting_request_id;
  ELSIF assignment_row.request_type = 'card' THEN
    SELECT json_build_object(
      'type', 'card',
      'id', cr.id,
      'card_type', cr.card_type,
      'status', cr.status,
      'employee_name', cr.employee_name,
      'created_at', cr.created_at
    ) INTO result
    FROM card_requests cr
    WHERE cr.id = assignment_row.card_request_id;
  END IF;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql STABLE;

-- Step 7: Update RLS policies to include new request types (if needed)
-- The existing policies should work since they filter by assigned_to/assigned_by

-- Verification
SELECT 
    '✅ MARKETING ASSIGNMENTS TABLE EXTENDED!' as status,
    'Table now supports pest, meeting, and card requests' as message;

-- Show updated table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'marketing_team_assignments'
  AND column_name IN ('request_type', 'pest_request_id', 'meeting_request_id', 'card_request_id', 'request_id')
ORDER BY ordinal_position;

-- Show constraints
SELECT 
    con.conname as constraint_name,
    con.contype as constraint_type,
    pg_get_constraintdef(con.oid) as definition
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
WHERE rel.relname = 'marketing_team_assignments'
  AND con.conname LIKE '%request%'
ORDER BY con.conname;
