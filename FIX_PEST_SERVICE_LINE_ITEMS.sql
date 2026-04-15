-- =====================================================
-- Fix Pest Request Services Foreign Key Reference
-- Issue: pest_request_services references pest_services but table is pest_service_types
-- =====================================================

-- Step 1: Check current state
DO $$
BEGIN
  RAISE NOTICE '=== Checking pest_request_services table ===';
END $$;

-- Check if table exists and its structure
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'pest_request_services'
ORDER BY ordinal_position;

-- Check foreign key constraints
SELECT
  tc.constraint_name,
  tc.table_name,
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

-- Check what service tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND (table_name LIKE '%pest%service%' OR table_name LIKE '%service%pest%')
ORDER BY table_name;

-- Step 2: Drop incorrect foreign key if it exists
ALTER TABLE pest_request_services 
DROP CONSTRAINT IF EXISTS pest_request_services_service_id_fkey;

-- Step 3: Add correct foreign key to pest_service_types
ALTER TABLE pest_request_services
ADD CONSTRAINT pest_request_services_service_id_fkey 
FOREIGN KEY (service_id) 
REFERENCES pest_service_types(id)
ON DELETE SET NULL;

-- Step 4: Verify the fix
DO $$
BEGIN
  RAISE NOTICE '=== Verification ===';
  RAISE NOTICE 'Foreign key constraint updated to reference pest_service_types table';
  RAISE NOTICE 'Existing data should now work correctly with service lookups';
END $$;

-- Step 5: Check for any orphaned service_id values
SELECT 
  prs.id,
  prs.pest_request_id,
  prs.service_id,
  prs.custom_service_name,
  pst.service_name
FROM pest_request_services prs
LEFT JOIN pest_service_types pst ON prs.service_id = pst.id
WHERE prs.service_id IS NOT NULL
ORDER BY prs.created_at DESC
LIMIT 10;

-- Step 6: Show sample of pest_service_types for reference
SELECT 
  id,
  service_name,
  description
FROM pest_service_types
ORDER BY service_name
LIMIT 10;

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ COMPLETE: pest_request_services now correctly references pest_service_types';
  RAISE NOTICE '';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. Verify pest requests have services in pest_request_services table';
  RAISE NOTICE '2. Test estimate generation to see if line items auto-populate';
  RAISE NOTICE '3. If no services exist, add them when creating/editing pest requests';
END $$;
