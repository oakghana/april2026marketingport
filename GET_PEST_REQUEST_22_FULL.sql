-- Get pest request #22 with correct columns (no request_number column exists)
SELECT 
  id,
  client_id,
  custom_client_name,
  custom_client_email,
  custom_client_phone,
  custom_client_address,
  requested_by,
  is_from_non_staff,
  service_type,
  facility_type,
  location_id,
  created_at
FROM pest_requests
WHERE id = 22;

-- Also check if there's a client record linked
SELECT 
  c.id,
  c.name,
  c.email,
  c.phone,
  c.address
FROM clients c
WHERE EXISTS (
  SELECT 1 FROM pest_requests pr 
  WHERE pr.id = 22 AND pr.client_id = c.id
);

-- Check the requester (staff member who created the request)
SELECT 
  up.id,
  up.full_name,
  up.email,
  up.phone
FROM user_profiles up
WHERE EXISTS (
  SELECT 1 FROM pest_requests pr
  WHERE pr.id = 22 AND pr.requested_by = up.id
);
