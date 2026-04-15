-- =====================================================
-- Quick Fix: Add rank_id column and relationship
-- This fixes the edit form and view errors
-- =====================================================

-- Step 1: Add rank_id column if it doesn't exist
ALTER TABLE meeting_requests
ADD COLUMN IF NOT EXISTS rank_id INTEGER;

-- Step 2: Add the protocol fields if they don't exist
ALTER TABLE meeting_requests
ADD COLUMN IF NOT EXISTS require_water BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS require_snack BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS require_chocolate BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS require_lunch BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS department_id INTEGER,
ADD COLUMN IF NOT EXISTS rank_id INTEGER,
ADD COLUMN IF NOT EXISTS custom_department VARCHAR(255),
ADD COLUMN IF NOT EXISTS custom_rank VARCHAR(255),
ADD COLUMN IF NOT EXISTS duration_hours DECIMAL(4,2),
ADD COLUMN IF NOT EXISTS attendee_count INTEGER,
ADD COLUMN IF NOT EXISTS agenda TEXT;

-- Step 3: Add the foreign key relationship for rank_id
DO $$
BEGIN
  -- Check if ranks table exists and add foreign key
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ranks') THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'meeting_requests_rank_id_fkey' 
      AND table_name = 'meeting_requests'
    ) THEN
      ALTER TABLE meeting_requests 
      ADD CONSTRAINT meeting_requests_rank_id_fkey 
      FOREIGN KEY (rank_id) REFERENCES ranks(id);
      RAISE NOTICE '✅ Added rank_id foreign key relationship';
    ELSE
      RAISE NOTICE 'ℹ️ rank_id foreign key already exists';
    END IF;
  ELSE
    RAISE NOTICE '⚠️ ranks table does not exist';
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
      RAISE NOTICE '✅ Added department_id foreign key relationship';
    ELSE
      RAISE NOTICE 'ℹ️ department_id foreign key already exists';
    END IF;
  END IF;
END $$;

-- Step 4: Verify the changes
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'meeting_requests'
  AND column_name IN ('rank_id', 'department_id', 'require_water', 'require_snack', 'require_chocolate', 'require_lunch', 'duration_hours', 'attendee_count', 'agenda')
ORDER BY column_name;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ Meeting requests schema fix completed!';
  RAISE NOTICE 'The edit form should now work correctly.';
  RAISE NOTICE 'Please refresh your browser after running this script.';
END $$;
