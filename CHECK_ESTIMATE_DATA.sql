-- Check the estimate data to see what client information is stored
SELECT 
  e.id,
  e.estimate_number,
  e.jcr_number,
  e.client_id,
  c.name as client_name_from_clients_table,
  c.email as client_email_from_clients_table,
  c.phone as client_phone_from_clients_table,
  e.pest_request_id,
  pr.client_id as pest_request_client_id,
  pr.requested_by,
  pr.is_from_non_staff,
  up.full_name as requester_name,
  l.name as location_name
FROM estimates_table e
LEFT JOIN clients c ON e.client_id = c.id
LEFT JOIN pest_requests pr ON e.pest_request_id = pr.id
LEFT JOIN user_profiles up ON pr.requested_by = up.id
LEFT JOIN locations l ON e.location_id = l.id
WHERE e.jcr_number = 'QCC-23/25-1'
ORDER BY e.created_at DESC
LIMIT 1;
