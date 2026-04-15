-- Get pest request #22 details to find the client information
SELECT 
  id,
  request_number,
  client_id,
  requested_by,
  is_from_non_staff,
  service_type,
  facility_type,
  location_id,
  created_at,
  -- Check if there are any JSONB fields with client data
  status
FROM pest_requests
WHERE id = 22;

-- Also check if there's client info stored anywhere else
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'pest_requests' 
  AND column_name LIKE '%client%'
ORDER BY ordinal_position;
