-- FIX ESTIMATE CLIENT DATA
-- This script fixes the "Unknown Client" issue by creating a client record and linking it to the estimate

-- Step 1: Check current state
SELECT 
  e.id as estimate_id,
  e.estimate_number,
  e.jcr_number,
  e.client_id as estimate_client_id,
  pr.id as pest_request_id,
  pr.client_id as pr_client_id,
  pr.custom_client_name,
  pr.custom_client_email,
  pr.custom_client_phone,
  pr.requested_by,
  pr.is_from_non_staff,
  up.full_name as requester_name
FROM estimates_table e
LEFT JOIN pest_requests pr ON e.pest_request_id = pr.id
LEFT JOIN user_profiles up ON pr.requested_by = up.id
WHERE e.jcr_number = 'QCC-23/25-1';

-- Step 2: Create a client record from pest request custom fields (if custom_client_name exists)
-- Replace 'LOCATION_ID_HERE' with the actual location_id from the pest request
-- Replace 'CREATED_BY_USER_ID' with the user who created the estimate

INSERT INTO clients (name, email, phone, address, location_id, created_by, created_at, updated_at)
SELECT 
  COALESCE(pr.custom_client_name, up.full_name, 'Unknown Client'),
  COALESCE(pr.custom_client_email, up.email, ''),
  COALESCE(pr.custom_client_phone, up.phone, ''),
  COALESCE(pr.custom_client_address, ''),
  pr.location_id,
  pr.requested_by,
  NOW(),
  NOW()
FROM pest_requests pr
LEFT JOIN user_profiles up ON pr.requested_by = up.id
WHERE pr.id = 22
  AND NOT EXISTS (
    -- Only insert if we have a valid name and the client doesn't already exist
    SELECT 1 FROM clients c 
    WHERE c.email = COALESCE(pr.custom_client_email, up.email)
    OR c.name = COALESCE(pr.custom_client_name, up.full_name)
  )
  AND (pr.custom_client_name IS NOT NULL OR up.full_name IS NOT NULL)
RETURNING id, name, email;

-- Step 3: Link the newly created client to the estimate
UPDATE estimates_table e
SET client_id = (
  SELECT c.id 
  FROM clients c
  JOIN pest_requests pr ON pr.id = 22
  LEFT JOIN user_profiles up ON pr.requested_by = up.id
  WHERE c.email = COALESCE(pr.custom_client_email, up.email)
     OR c.name = COALESCE(pr.custom_client_name, up.full_name)
  ORDER BY c.created_at DESC
  LIMIT 1
)
WHERE e.jcr_number = 'QCC-23/25-1'
  AND e.client_id IS NULL;

-- Step 4: Also update the pest request to link to the client
UPDATE pest_requests pr
SET client_id = (
  SELECT c.id 
  FROM clients c
  LEFT JOIN user_profiles up ON pr.requested_by = up.id
  WHERE c.email = COALESCE(pr.custom_client_email, up.email)
     OR c.name = COALESCE(pr.custom_client_name, up.full_name)
  ORDER BY c.created_at DESC
  LIMIT 1
)
WHERE pr.id = 22
  AND pr.client_id IS NULL;

-- Step 5: Verify the fix
SELECT 
  e.id as estimate_id,
  e.estimate_number,
  e.jcr_number,
  e.client_id as estimate_client_id,
  c.name as client_name,
  c.email as client_email,
  c.phone as client_phone
FROM estimates_table e
LEFT JOIN clients c ON e.client_id = c.id
WHERE e.jcr_number = 'QCC-23/25-1';
