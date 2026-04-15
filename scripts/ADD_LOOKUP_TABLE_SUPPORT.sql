-- =====================================================
-- Lookup Table Support Migration
-- Adds is_active columns, HOD mapping, and facility_types table
-- Run after deploying code that depends on these columns/tables
-- =====================================================

-- Ensure departments has is_active flag
ALTER TABLE departments
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

UPDATE departments
SET is_active = true
WHERE is_active IS NULL;

-- Ensure locations has is_active flag
ALTER TABLE locations
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

UPDATE locations
SET is_active = true
WHERE is_active IS NULL;

-- Ensure departments store hod_id for admin lookup editing
ALTER TABLE departments
  ADD COLUMN IF NOT EXISTS hod_id UUID;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_type = 'FOREIGN KEY'
      AND table_name = 'departments'
      AND constraint_name = 'departments_hod_id_fkey'
  ) THEN
    ALTER TABLE departments
      ADD CONSTRAINT departments_hod_id_fkey
      FOREIGN KEY (hod_id) REFERENCES user_profiles(id);
  END IF;
END $$;

-- Create facility_types lookup table if it is missing
CREATE TABLE IF NOT EXISTS facility_types (
  id SERIAL PRIMARY KEY,
  facility_name VARCHAR(150) UNIQUE NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ensure the unique constraint exists even if table pre-existed without it
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'facility_types_facility_name_key'
  ) THEN
    ALTER TABLE facility_types
      ADD CONSTRAINT facility_types_facility_name_key UNIQUE (facility_name);
  END IF;
END $$;
