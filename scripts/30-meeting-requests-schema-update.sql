-- =====================================================
-- Meeting Requests Schema Update
-- Ensures all necessary fields exist for the meeting form
-- =====================================================

-- Create meeting_types table if it doesn't exist
CREATE TABLE IF NOT EXISTS meeting_types (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default meeting types if table is empty
INSERT INTO meeting_types (name, description) 
VALUES 
  ('Strategy Session', 'Strategic planning and decision-making meetings'),
  ('Client Meeting', 'Meetings with clients or stakeholders'),
  ('Team Meeting', 'Internal team discussions and updates'),
  ('Training', 'Training sessions and workshops'),
  ('Review Meeting', 'Performance or project review meetings'),
  ('Other', 'Other types of meetings')
ON CONFLICT (name) DO NOTHING;

-- Add missing fields to meeting_requests table
ALTER TABLE meeting_requests
ADD COLUMN IF NOT EXISTS request_number VARCHAR(50) UNIQUE,
ADD COLUMN IF NOT EXISTS location_id INTEGER,
ADD COLUMN IF NOT EXISTS custom_location VARCHAR(255),
ADD COLUMN IF NOT EXISTS meeting_type_id INTEGER,
ADD COLUMN IF NOT EXISTS custom_meeting_type VARCHAR(100),
ADD COLUMN IF NOT EXISTS duration_hours DECIMAL(4,2),
ADD COLUMN IF NOT EXISTS attendee_count INTEGER,
ADD COLUMN IF NOT EXISTS estimated_cost DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS agenda TEXT,
ADD COLUMN IF NOT EXISTS special_requirements TEXT,
ADD COLUMN IF NOT EXISTS department_id INTEGER,
ADD COLUMN IF NOT EXISTS rank_id INTEGER,
ADD COLUMN IF NOT EXISTS hod_id UUID,
ADD COLUMN IF NOT EXISTS hod_approved BOOLEAN DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_approval_date TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS hod_comments TEXT,
ADD COLUMN IF NOT EXISTS marketing_approved BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS marketing_approval_date TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS assigned_to UUID,
ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS assignment_notes TEXT,
ADD COLUMN IF NOT EXISTS require_water BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS require_snack BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS require_chocolate BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS require_lunch BOOLEAN DEFAULT FALSE;

-- Generate request_number for existing records that don't have one
UPDATE meeting_requests 
SET request_number = 'MTG-' || TO_CHAR(created_at, 'YYYYMMDDHH24MISS') || '-' || LPAD(id::text, 3, '0')
WHERE request_number IS NULL;

-- Add foreign key constraints separately (so they don't fail if tables don't exist)
DO $$
BEGIN
  -- Add location_id foreign key if locations table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'locations') THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'meeting_requests_location_id_fkey' 
      AND table_name = 'meeting_requests'
    ) THEN
      ALTER TABLE meeting_requests 
      ADD CONSTRAINT meeting_requests_location_id_fkey 
      FOREIGN KEY (location_id) REFERENCES locations(id);
    END IF;
  END IF;

  -- Add meeting_type_id foreign key
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'meeting_requests_meeting_type_id_fkey' 
    AND table_name = 'meeting_requests'
  ) THEN
    ALTER TABLE meeting_requests 
    ADD CONSTRAINT meeting_requests_meeting_type_id_fkey 
    FOREIGN KEY (meeting_type_id) REFERENCES meeting_types(id);
  END IF;

  -- Add department_id foreign key if departments table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'departments') THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'meeting_requests_department_id_fkey' 
      AND table_name = 'meeting_requests'
    ) THEN
      ALTER TABLE meeting_requests 
      ADD CONSTRAINT meeting_requests_department_id_fkey 
      FOREIGN KEY (department_id) REFERENCES departments(id);
    END IF;
  END IF;

  -- Add rank_id foreign key if ranks table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ranks') THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'meeting_requests_rank_id_fkey' 
      AND table_name = 'meeting_requests'
    ) THEN
      ALTER TABLE meeting_requests 
      ADD CONSTRAINT meeting_requests_rank_id_fkey 
      FOREIGN KEY (rank_id) REFERENCES ranks(id);
    END IF;
  END IF;

  -- Add hod_id foreign key if user_profiles table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_profiles') THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'meeting_requests_hod_id_fkey' 
      AND table_name = 'meeting_requests'
    ) THEN
      ALTER TABLE meeting_requests 
      ADD CONSTRAINT meeting_requests_hod_id_fkey 
      FOREIGN KEY (hod_id) REFERENCES user_profiles(id);
    END IF;
  END IF;

  -- Add assigned_to foreign key if user_profiles table exists
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_profiles') THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'meeting_requests_assigned_to_fkey' 
      AND table_name = 'meeting_requests'
    ) THEN
      ALTER TABLE meeting_requests 
      ADD CONSTRAINT meeting_requests_assigned_to_fkey 
      FOREIGN KEY (assigned_to) REFERENCES user_profiles(id);
    END IF;
  END IF;
END $$;

-- Update meeting_date to be TIMESTAMPTZ if it's currently DATE or TIME
-- Note: This handles both date and time in a single field
DO $$ 
BEGIN
  -- Check if meeting_date column exists and its type
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'meeting_requests' 
    AND column_name = 'meeting_date'
    AND data_type != 'timestamp with time zone'
  ) THEN
    -- Alter the column type
    ALTER TABLE meeting_requests 
    ALTER COLUMN meeting_date TYPE TIMESTAMPTZ USING meeting_date::TIMESTAMPTZ;
  END IF;
END $$;

-- Remove meeting_time column if it exists (we'll use meeting_date for both date and time)
ALTER TABLE meeting_requests DROP COLUMN IF EXISTS meeting_time;

-- Ensure attendees column is TEXT[] (array) not TEXT
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'meeting_requests' 
    AND column_name = 'attendees'
    AND data_type != 'ARRAY'
  ) THEN
    -- Drop and recreate as array
    ALTER TABLE meeting_requests DROP COLUMN attendees;
    ALTER TABLE meeting_requests ADD COLUMN attendees TEXT[];
  ELSIF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'meeting_requests' 
    AND column_name = 'attendees'
  ) THEN
    -- Add if doesn't exist
    ALTER TABLE meeting_requests ADD COLUMN attendees TEXT[];
  END IF;
END $$;

-- Update location column to store just the name (keep for backward compatibility)
-- New records should use location_id or custom_location

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_meeting_requests_location_id ON meeting_requests(location_id);
CREATE INDEX IF NOT EXISTS idx_meeting_requests_meeting_type_id ON meeting_requests(meeting_type_id);
CREATE INDEX IF NOT EXISTS idx_meeting_requests_department_id ON meeting_requests(department_id);
CREATE INDEX IF NOT EXISTS idx_meeting_requests_hod_id ON meeting_requests(hod_id);
CREATE INDEX IF NOT EXISTS idx_meeting_requests_hod_approved ON meeting_requests(hod_approved) WHERE hod_approved IS NULL;
CREATE INDEX IF NOT EXISTS idx_meeting_requests_assigned_to ON meeting_requests(assigned_to);
CREATE INDEX IF NOT EXISTS idx_meeting_requests_meeting_date ON meeting_requests(meeting_date);

-- Verify the schema
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'meeting_requests'
ORDER BY ordinal_position;

-- Output success messages
DO $$
BEGIN
  RAISE NOTICE '✅ Meeting requests schema updated successfully';
  RAISE NOTICE 'Fields added: location_id, custom_location, meeting_type_id, custom_meeting_type, duration_hours';
  RAISE NOTICE 'Fields added: attendee_count, estimated_cost, agenda, special_requirements';
  RAISE NOTICE 'Fields added: department_id, hod_id, hod_approved, hod_approval_date, hod_comments';
  RAISE NOTICE 'Fields added: marketing_approved, marketing_approval_date, assigned_to';
  RAISE NOTICE 'meeting_date converted to TIMESTAMPTZ, attendees converted to TEXT[]';
END $$;
