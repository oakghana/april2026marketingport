-- =====================================================
-- Restore foreign keys for service_certificates
-- These allow Supabase to resolve relationships in API queries
-- Run this in Supabase SQL editor
-- =====================================================

-- Restore prepared_by foreign key
ALTER TABLE service_certificates
  DROP CONSTRAINT IF EXISTS service_certificates_prepared_by_fkey;

ALTER TABLE service_certificates
  ADD CONSTRAINT service_certificates_prepared_by_fkey
    FOREIGN KEY (prepared_by) 
    REFERENCES user_profiles(id) 
    ON DELETE SET NULL;

-- Restore approved_by foreign key
ALTER TABLE service_certificates
  DROP CONSTRAINT IF EXISTS service_certificates_approved_by_fkey;

ALTER TABLE service_certificates
  ADD CONSTRAINT service_certificates_approved_by_fkey
    FOREIGN KEY (approved_by) 
    REFERENCES user_profiles(id) 
    ON DELETE SET NULL;

-- Restore estimate_id foreign key
ALTER TABLE service_certificates
  DROP CONSTRAINT IF EXISTS service_certificates_estimate_id_fkey;

ALTER TABLE service_certificates
  ADD CONSTRAINT service_certificates_estimate_id_fkey
    FOREIGN KEY (estimate_id) 
    REFERENCES estimates_table(id) 
    ON DELETE SET NULL;

-- Verify all foreign keys are in place
SELECT 
  conname AS constraint_name,
  conrelid::regclass AS table_name,
  a.attname AS column_name,
  confrelid::regclass AS referenced_table,
  af.attname AS referenced_column
FROM pg_constraint c
JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
JOIN pg_attribute af ON af.attnum = ANY(c.confkey) AND af.attrelid = c.confrelid
WHERE c.conrelid = 'service_certificates'::regclass
  AND c.contype = 'f'
ORDER BY conname;
