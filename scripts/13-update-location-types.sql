-- =====================================================
-- Update Location Types Constraint
-- Add support for QCC-specific location types
-- =====================================================

-- Drop the existing check constraint
ALTER TABLE locations DROP CONSTRAINT IF EXISTS locations_type_check;

-- Add new check constraint with expanded location types
ALTER TABLE locations ADD CONSTRAINT locations_type_check 
  CHECK (type IN (
    'head_office',
    'regional',
    'branch',
    'port',
    'storage',
    'archive',
    'training_center',
    'cocoa_region'
  ));

-- Add address column if it doesn't exist (for backward compatibility)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'locations' AND column_name = 'address'
  ) THEN
    ALTER TABLE locations ADD COLUMN address TEXT;
  END IF;
END $$;

-- Verify the constraint was updated
SELECT conname, pg_get_constraintdef(oid) 
FROM pg_constraint 
WHERE conname = 'locations_type_check';
