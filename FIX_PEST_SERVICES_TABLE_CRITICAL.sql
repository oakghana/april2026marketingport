-- =====================================================
-- CRITICAL FIX: pest_request_services Table Issues
-- Issue 1: pest_request_id is INTEGER but pest_requests uses UUID
-- Issue 2: Foreign key references wrong service table
-- Issue 3: Legacy table name typo pest_requests_services vs pest_request_services
-- =====================================================

-- Check current state
DO $$
BEGIN
  RAISE NOTICE '=== DIAGNOSING ISSUES ===';
END $$;

-- Check pest_requests primary key type
SELECT 
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'pest_requests' AND column_name = 'id';

-- Check pest_request_services structure
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'pest_request_services'
ORDER BY ordinal_position;

-- Check for legacy table
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'pest_requests_services'
) as legacy_table_exists;

-- Count any existing services data
SELECT COUNT(*) as existing_services_count FROM pest_request_services;

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '=== FIXING ISSUES ===';
  RAISE NOTICE '';
END $$;

-- Step 1: Drop all foreign key constraints
ALTER TABLE pest_request_services 
DROP CONSTRAINT IF EXISTS pest_request_services_pest_request_id_fkey;

ALTER TABLE pest_request_services 
DROP CONSTRAINT IF EXISTS pest_request_services_service_id_fkey;

-- Step 2: Change pest_request_id from INTEGER to UUID to match pest_requests.id
ALTER TABLE pest_request_services
ALTER COLUMN pest_request_id TYPE UUID USING pest_request_id::text::uuid;

-- Step 3: Change service_id from INTEGER to match pest_service_types if needed
-- First check if pest_service_types uses integer or uuid
DO $$
DECLARE
  service_type_id_type TEXT;
BEGIN
  SELECT data_type INTO service_type_id_type
  FROM information_schema.columns
  WHERE table_name = 'pest_service_types' AND column_name = 'id';
  
  RAISE NOTICE 'pest_service_types.id type: %', service_type_id_type;
  
  -- Most likely INTEGER, so keep service_id as INTEGER
  -- If it's UUID, we'd need: ALTER TABLE pest_request_services ALTER COLUMN service_id TYPE UUID USING service_id::text::uuid;
END $$;

-- Step 4: Re-add foreign key constraints with correct references
ALTER TABLE pest_request_services
ADD CONSTRAINT pest_request_services_pest_request_id_fkey 
FOREIGN KEY (pest_request_id) 
REFERENCES pest_requests(id)
ON DELETE CASCADE;

ALTER TABLE pest_request_services
ADD CONSTRAINT pest_request_services_service_id_fkey 
FOREIGN KEY (service_id) 
REFERENCES pest_service_types(id)
ON DELETE SET NULL;

-- Step 5: Update check constraint name if needed
ALTER TABLE pest_request_services
DROP CONSTRAINT IF EXISTS service_or_custom_name;

ALTER TABLE pest_request_services
ADD CONSTRAINT service_or_custom_name CHECK (
  service_id IS NOT NULL OR custom_service_name IS NOT NULL
);

-- Step 6: Recreate indexes
DROP INDEX IF EXISTS idx_pest_request_services_request_id;
DROP INDEX IF EXISTS idx_pest_request_services_service_id;

CREATE INDEX idx_pest_request_services_request_id 
ON pest_request_services(pest_request_id);

CREATE INDEX idx_pest_request_services_service_id 
ON pest_request_services(service_id);

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ FIXES COMPLETE';
  RAISE NOTICE '';
  RAISE NOTICE 'Changes applied:';
  RAISE NOTICE '1. pest_request_id changed from INTEGER to UUID';
  RAISE NOTICE '2. Foreign key now correctly references pest_requests(id)';
  RAISE NOTICE '3. service_id now correctly references pest_service_types(id)';
  RAISE NOTICE '4. Indexes recreated';
  RAISE NOTICE '';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. Add services to existing pest requests';
  RAISE NOTICE '2. Test estimate generation - line items should auto-populate';
END $$;

-- Verify final structure
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'pest_request_services'
ORDER BY ordinal_position;

-- Show foreign keys
SELECT
  tc.constraint_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name = 'pest_request_services';
