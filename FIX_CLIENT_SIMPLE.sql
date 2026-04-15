-- SIMPLE FIX: Create client and link to estimate
-- This fixes the "Unknown Client" issue for estimate with JCR QCC-23/25-1

-- Step 1: Check current state
SELECT 
  e.id as estimate_id,
  e.estimate_number,
  e.jcr_number,
  e.client_id as estimate_client_id,
  pr.id as pest_request_id,
  pr.client_id as pr_client_id,
  pr.requested_by,
  pr.is_from_non_staff,
  up.full_name as requester_name,
  up.email as requester_email,
  pr.location_id
FROM estimates_table e
LEFT JOIN pest_requests pr ON e.pest_request_id = pr.id
LEFT JOIN user_profiles up ON pr.requested_by = up.id
WHERE e.jcr_number = 'QCC-23/25-1';

-- Step 2: Create a client record using the requester's information
-- (since there's no custom client data, we'll use the staff member who requested it)
WITH new_client AS (
  INSERT INTO clients (name, email, phone, location_id, created_at, updated_at)
  SELECT 
    COALESCE(pr.custom_client_name, up.full_name || ' (Client)'),
    COALESCE(pr.requester_email, up.email, 'no-email@qcc.com'),
    COALESCE(up.phone, ''),
    pr.location_id,
    NOW(),
    NOW()
  FROM pest_requests pr
  JOIN user_profiles up ON pr.requested_by = up.id
  WHERE pr.id = 22
  RETURNING id, name, email
)
SELECT * FROM new_client;

-- Step 3: Link the client to the estimate
UPDATE estimates_table e
SET client_id = (
  SELECT c.id 
  FROM clients c
  JOIN pest_requests pr ON pr.id = 22
  JOIN user_profiles up ON pr.requested_by = up.id
  WHERE c.name = COALESCE(pr.custom_client_name, up.full_name || ' (Client)')
  ORDER BY c.created_at DESC
  LIMIT 1
),
updated_at = NOW()
WHERE e.jcr_number = 'QCC-23/25-1'
  AND e.client_id IS NULL;

-- Step 4: Link the client to the pest request
UPDATE pest_requests pr
SET client_id = (
  SELECT c.id 
  FROM clients c
  JOIN user_profiles up ON pr.requested_by = up.id
  WHERE c.name = COALESCE(pr.custom_client_name, up.full_name || ' (Client)')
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
  e.client_id,
  c.name as client_name,
  c.email as client_email,
  c.phone as client_phone,
  pr.client_id as pest_request_client_id
FROM estimates_table e
LEFT JOIN clients c ON e.client_id = c.id
LEFT JOIN pest_requests pr ON e.pest_request_id = pr.id
WHERE e.jcr_number = 'QCC-23/25-1';
