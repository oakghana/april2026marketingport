-- =====================================================
-- URGENT FIX: Run this in Supabase SQL Editor
-- Copy and paste this entire file into Supabase Dashboard > SQL Editor > New Query
-- =====================================================

-- Issue: pest_request_services.pest_request_id is INTEGER but pest_requests.id is UUID
-- This prevents services from being linked to pest requests

-- Step 1: Drop foreign key constraints
ALTER TABLE pest_request_services 
DROP CONSTRAINT IF EXISTS pest_request_services_pest_request_id_fkey;

ALTER TABLE pest_request_services 
DROP CONSTRAINT IF EXISTS pest_request_services_service_id_fkey;

-- Step 2: Change pest_request_id from INTEGER to UUID
ALTER TABLE pest_request_services
ALTER COLUMN pest_request_id TYPE UUID USING pest_request_id::text::uuid;

-- Step 3: Re-add foreign key constraints with correct references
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

-- Step 4: Verify the fix
SELECT 
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'pest_request_services' 
  AND column_name IN ('id', 'pest_request_id', 'service_id')
ORDER BY ordinal_position;

-- Expected output:
-- id               | integer
-- pest_request_id  | uuid      ← Should be UUID now (was integer)
-- service_id       | integer
