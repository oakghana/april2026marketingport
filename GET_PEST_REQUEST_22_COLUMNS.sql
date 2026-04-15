-- Get pest request #22 with correct column names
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
  location_id
FROM pest_requests
WHERE id = 22;
