-- =====================================================
-- FIX: Add Missing Columns to departments Table
-- =====================================================
-- The departments table is missing is_active and hod_id columns
-- that the API expects to query
-- =====================================================

DO $$ 
BEGIN
  -- Add is_active column
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='departments' AND column_name='is_active') THEN
    ALTER TABLE departments ADD COLUMN is_active BOOLEAN DEFAULT true NOT NULL;
    RAISE NOTICE '✓ Added is_active column to departments';
    
    -- Set all existing departments to active
    UPDATE departments SET is_active = true WHERE is_active IS NULL;
  ELSE
    RAISE NOTICE '  is_active column already exists in departments';
  END IF;
  
  -- Add hod_id column (Head of Department user reference)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='departments' AND column_name='hod_id') THEN
    ALTER TABLE departments ADD COLUMN hod_id UUID REFERENCES user_profiles(id);
    RAISE NOTICE '✓ Added hod_id column to departments';
  ELSE
    RAISE NOTICE '  hod_id column already exists in departments';
  END IF;

END $$;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_departments_is_active ON departments(is_active);
CREATE INDEX IF NOT EXISTS idx_departments_hod_id ON departments(hod_id);

-- Verify the columns exist
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'departments'
ORDER BY ordinal_position;

-- Show current departments
SELECT id, name, description, is_active, hod_id 
FROM departments 
ORDER BY name;
