-- =====================================================
-- Add Services to Existing Pest Request for Testing
-- Run this in Supabase SQL Editor to add services to the pest request
-- =====================================================

-- The pest request ID from the logs
-- Replace with actual pest request ID if different
DO $$
DECLARE
  request_uuid UUID := '3b3a943b-653f-4b95-9822-e03618ca65fd';
BEGIN
  -- Check if request exists
  IF EXISTS (SELECT 1 FROM pest_requests WHERE id = request_uuid) THEN
    RAISE NOTICE 'Found pest request: %', request_uuid;
    
    -- Insert some common pest control services
    INSERT INTO pest_request_services (pest_request_id, service_id, quantity, notes)
    VALUES 
      (request_uuid, 5, 1, 'Cockroach Control - Main building'),
      (request_uuid, 13, 1, 'Crawling Insects - Perimeter treatment'),
      (request_uuid, 18, 1, 'Compound Spraying - Outdoor areas')
    ON CONFLICT DO NOTHING;
    
    RAISE NOTICE 'Services added successfully!';
  ELSE
    RAISE NOTICE 'Pest request % not found', request_uuid;
  END IF;
END $$;

-- Verify the services were added
SELECT 
  pr.id as request_id,
  pr.request_number,
  prs.id as service_entry_id,
  pst.service_name,
  prs.quantity,
  prs.notes
FROM pest_requests pr
JOIN pest_request_services prs ON pr.id = prs.pest_request_id
JOIN pest_service_types pst ON prs.service_id = pst.id
WHERE pr.id = '3b3a943b-653f-4b95-9822-e03618ca65fd'
ORDER BY prs.created_at;

-- Expected output:
-- Should show 3 services: Cockroach Control, Crawling Insects, Compound Spraying
