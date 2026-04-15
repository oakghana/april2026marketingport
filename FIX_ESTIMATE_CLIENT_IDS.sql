-- Fix existing estimates by backfilling client_id from pest_requests
-- This will link estimates to clients table where the pest request has a client_id

UPDATE estimates_table e
SET client_id = pr.client_id
FROM pest_requests pr
WHERE e.pest_request_id = pr.id
  AND e.client_id IS NULL
  AND pr.client_id IS NOT NULL;

-- Verify the update
SELECT 
    e.id,
    e.estimate_number,
    e.pest_request_id,
    e.client_id as estimate_client_id,
    pr.client_id as request_client_id,
    c.name as client_name,
    pr.requested_by,
    up.full_name as requester_name
FROM estimates_table e
INNER JOIN pest_requests pr ON e.pest_request_id = pr.id
LEFT JOIN clients c ON e.client_id = c.id
LEFT JOIN user_profiles up ON pr.requested_by = up.id
ORDER BY e.created_at DESC
LIMIT 10;
