-- DEBUG: Check pest request and estimate data (FIXED VERSION)

-- 1. First, check what columns exist in pest_requests
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'pest_requests'
ORDER BY ordinal_position;

-- 2. Check the pest request status (without current_workflow_stage)
SELECT 
  id,
  status,
  location_id,
  created_at
FROM pest_requests
WHERE id = '843fbd90-c0fc-4def-b8c0-faa9b90b66b4';

-- 3. Check if there are any estimates for this pest request
SELECT 
  id,
  estimate_number,
  status,
  pest_request_id,
  created_at,
  prepared_by
FROM estimates_table
WHERE pest_request_id = '843fbd90-c0fc-4def-b8c0-faa9b90b66b4';

-- 4. Check ALL estimates in the system
SELECT 
  id,
  estimate_number,
  status,
  pest_request_id,
  created_at
FROM estimates_table
ORDER BY created_at DESC
LIMIT 20;

-- 5. Check all pest requests for location_id = 2
SELECT 
  pr.id,
  pr.status,
  pr.location_id,
  l.name as location_name
FROM pest_requests pr
LEFT JOIN locations l ON l.id = pr.location_id
WHERE pr.location_id = 2;

-- 6. Check all estimates linked to location_id = 2 via pest_requests
SELECT 
  e.id,
  e.estimate_number,
  e.status,
  e.pest_request_id,
  pr.location_id,
  l.name as location_name
FROM estimates_table e
LEFT JOIN pest_requests pr ON pr.id = e.pest_request_id
LEFT JOIN locations l ON l.id = pr.location_id
WHERE pr.location_id = 2;

-- 7. Check estimates_table columns
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'estimates_table'
ORDER BY ordinal_position;
