-- =====================================================
-- ADD IS_ACTIVE COLUMN TO LOOKUP TABLES
-- =====================================================
-- This adds is_active columns to all lookup tables
-- =====================================================

BEGIN;

-- Add is_active to departments (if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'departments' AND column_name = 'is_active'
    ) THEN
        ALTER TABLE departments ADD COLUMN is_active BOOLEAN DEFAULT true NOT NULL;
    END IF;
END $$;

-- Add is_active to locations (if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'locations' AND column_name = 'is_active'
    ) THEN
        ALTER TABLE locations ADD COLUMN is_active BOOLEAN DEFAULT true NOT NULL;
    END IF;
END $$;

-- Add is_active to ranks (if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ranks' AND column_name = 'is_active'
    ) THEN
        ALTER TABLE ranks ADD COLUMN is_active BOOLEAN DEFAULT true NOT NULL;
    END IF;
END $$;

-- Add is_active to clients (if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'clients' AND column_name = 'is_active'
    ) THEN
        ALTER TABLE clients ADD COLUMN is_active BOOLEAN DEFAULT true NOT NULL;
    END IF;
END $$;

-- Verify additions
SELECT 'Added is_active columns to lookup tables ✅' as status;

SELECT 
    table_name,
    column_name,
    data_type,
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_name IN ('departments', 'locations', 'ranks', 'clients')
  AND column_name = 'is_active'
ORDER BY table_name;

COMMIT;
