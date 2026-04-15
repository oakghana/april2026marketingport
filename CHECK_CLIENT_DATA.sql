-- Check pest requests and their client associations
SELECT 
    pr.id as request_id,
    pr.client_id,
    pr.requested_by,
    pr.is_from_non_staff,
    c.name as client_name,
    c.email as client_email,
    up.full_name as requester_name
FROM pest_requests pr
LEFT JOIN clients c ON pr.client_id = c.id
LEFT JOIN user_profiles up ON pr.requested_by = up.id
WHERE pr.id IN (15, 19)
ORDER BY pr.id;

-- Check estimates and their client associations  
SELECT 
    e.id as estimate_id,
    e.estimate_number,
    e.jcr_number,
    e.client_id,
    e.pest_request_id,
    e.status,
    c.name as client_name,
    c.email as client_email,
    pr.client_id as request_client_id
FROM estimates_table e
LEFT JOIN clients c ON e.client_id = c.id
LEFT JOIN pest_requests pr ON e.pest_request_id = pr.id
WHERE e.pest_request_id IN (15, 19)
ORDER BY e.created_at DESC;
