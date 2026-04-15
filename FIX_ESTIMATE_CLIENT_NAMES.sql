-- Fix missing client names in estimates
-- This script links estimates to their proper clients via pest_requests

-- Step 1: Check current state
SELECT 
  e.id,
  e.estimate_number,
  e.jcr_number,
  e.client_id as estimate_client_id,
  e.pest_request_id,
  pr.id as pest_request_exists,
  pr.client_id as pest_request_client_id,
  pr.custom_client_name as pest_request_custom_client_name,
  c.id as client_exists,
  c.name as client_name,
  c.email as client_email
FROM estimates_table e
LEFT JOIN pest_requests pr ON e.pest_request_id = pr.id
LEFT JOIN clients c ON pr.client_id = c.id OR e.client_id = c.id
WHERE e.client_id IS NULL
ORDER BY e.created_at DESC;

-- Step 2: Link estimates to clients via pest_requests
-- This updates estimates that have a pest_request_id but no client_id
UPDATE estimates_table e
SET client_id = pr.client_id,
    updated_at = NOW()
FROM pest_requests pr
WHERE e.pest_request_id = pr.id
  AND e.client_id IS NULL
  AND pr.client_id IS NOT NULL;

-- Step 3: For pest requests with custom_client_name but no client_id, check what we have
SELECT 
  pr.id as pest_request_id,
  pr.custom_client_name,
  pr.requester_email,
  pr.location_id,
  pr.requested_by,
  pr.is_from_non_staff,
  e.id as estimate_id,
  e.estimate_number
FROM pest_requests pr
JOIN estimates_table e ON e.pest_request_id = pr.id
WHERE pr.client_id IS NULL
  AND pr.custom_client_name IS NOT NULL
  AND pr.custom_client_name != ''
  AND e.client_id IS NULL;

-- Step 4: Create client records from custom_client_name and link them
DO $$
DECLARE
  pest_req RECORD;
  new_client_id INTEGER;
BEGIN
  FOR pest_req IN
    SELECT 
      pr.id as pest_request_id,
      pr.custom_client_name,
      pr.requester_email,
      pr.location_id,
      pr.requested_by
    FROM pest_requests pr
    WHERE pr.client_id IS NULL
      AND pr.custom_client_name IS NOT NULL
      AND pr.custom_client_name != ''
  LOOP
    -- Create client (client_id is INTEGER, not UUID)
    INSERT INTO clients (
      name,
      email,
      location_id,
      created_at,
      updated_at
    )
    VALUES (
      pest_req.custom_client_name,
      pest_req.requester_email,  -- Use requester email as fallback
      pest_req.location_id,
      NOW(),
      NOW()
    )
    RETURNING id INTO new_client_id;

    -- Link pest request to new client
    UPDATE pest_requests
    SET client_id = new_client_id,
        updated_at = NOW()
    WHERE id = pest_req.pest_request_id;

    -- Link all estimates for this pest request to new client
    UPDATE estimates_table
    SET client_id = new_client_id,
        updated_at = NOW()
    WHERE pest_request_id = pest_req.pest_request_id
      AND client_id IS NULL;

    RAISE NOTICE 'Created client % (%s) and linked pest request % with estimates', new_client_id, pest_req.custom_client_name, pest_req.pest_request_id;
  END LOOP;
END $$;

-- Step 5: Verify the fix
SELECT 
  e.id,
  e.estimate_number,
  e.jcr_number,
  e.client_id,
  e.pest_request_id,
  c.name as client_name,
  c.email as client_email,
  pr.custom_client_name,
  CASE 
    WHEN e.client_id IS NULL THEN '❌ Still Missing'
    ELSE '✅ Fixed'
  END as status
FROM estimates_table e
LEFT JOIN pest_requests pr ON e.pest_request_id = pr.id
LEFT JOIN clients c ON e.client_id = c.id
ORDER BY e.created_at DESC
LIMIT 20;
