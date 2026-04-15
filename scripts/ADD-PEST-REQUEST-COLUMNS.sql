-- =====================================================
-- ADD MISSING COLUMNS TO PEST_REQUESTS
-- =====================================================
-- Adds is_from_non_staff column to track request source
-- =====================================================

BEGIN;

-- Add is_from_non_staff column (if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pest_requests' AND column_name = 'is_from_non_staff'
    ) THEN
        ALTER TABLE pest_requests ADD COLUMN is_from_non_staff BOOLEAN DEFAULT false NOT NULL;
        
        RAISE NOTICE 'Added is_from_non_staff column to pest_requests';
    END IF;
END $$;

-- Verify addition
SELECT 'Added is_from_non_staff column ✅' as status;

SELECT 
    column_name,
    data_type,
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'pest_requests'
  AND column_name = 'is_from_non_staff';

COMMIT;
