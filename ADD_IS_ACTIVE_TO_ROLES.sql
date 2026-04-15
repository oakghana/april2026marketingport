-- =====================================================
-- ADD is_active COLUMN TO roles TABLE
-- Run this in Supabase SQL to enable role activation toggling
-- =====================================================

DO $$
BEGIN
  -- Add is_active column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'roles' 
      AND column_name = 'is_active'
  ) THEN
    ALTER TABLE roles
      ADD COLUMN is_active BOOLEAN DEFAULT TRUE;
    RAISE NOTICE 'Added is_active column to roles table';
  ELSE
    RAISE NOTICE 'Column is_active already exists in roles table';
  END IF;
END $$;

-- Set all existing roles to active by default
UPDATE roles SET is_active = TRUE WHERE is_active IS NULL;

-- Verify the column was added
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'roles' 
  AND column_name = 'is_active';

SELECT '✅ is_active column added to roles table' AS status;
