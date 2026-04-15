-- =====================================================
-- Script 29: Enhance Staff Pest Requests
-- =====================================================
-- Purpose: Add additional fields to pest_requests table
--          to support enhanced staff pest request form
-- Date: January 2025
-- Dependencies: Must run after pest_requests table exists
-- =====================================================

-- Add new columns for enhanced staff pest request form
-- These fields match the old PHP production system requirements

-- Client association
ALTER TABLE pest_requests 
ADD COLUMN IF NOT EXISTS client_id INTEGER REFERENCES clients(id);

-- Department information
ALTER TABLE pest_requests 
ADD COLUMN IF NOT EXISTS department_id INTEGER REFERENCES departments(id);

-- Head of Department name (free text as it may not always be in system)
ALTER TABLE pest_requests 
ADD COLUMN IF NOT EXISTS hod_name VARCHAR(255);

-- Contact person for this specific request
ALTER TABLE pest_requests 
ADD COLUMN IF NOT EXISTS contact_person VARCHAR(255);

-- Rank/designation of requester
ALTER TABLE pest_requests 
ADD COLUMN IF NOT EXISTS rank_id INTEGER REFERENCES ranks(id);

-- Requested date for service (not necessarily request creation date)
ALTER TABLE pest_requests 
ADD COLUMN IF NOT EXISTS requested_service_date DATE;

-- Add indexes for foreign keys to improve query performance
CREATE INDEX IF NOT EXISTS idx_pest_requests_client_id 
ON pest_requests(client_id);

CREATE INDEX IF NOT EXISTS idx_pest_requests_department_id 
ON pest_requests(department_id);

CREATE INDEX IF NOT EXISTS idx_pest_requests_rank_id 
ON pest_requests(rank_id);

CREATE INDEX IF NOT EXISTS idx_pest_requests_service_date 
ON pest_requests(requested_service_date);

-- Add comment to document the purpose of new fields
COMMENT ON COLUMN pest_requests.client_id IS 
'Reference to the client/company requesting the pest control service (staff requests)';

COMMENT ON COLUMN pest_requests.department_id IS 
'Department of the staff member making the request';

COMMENT ON COLUMN pest_requests.hod_name IS 
'Name of the Head of Department for the requesting department';

COMMENT ON COLUMN pest_requests.contact_person IS 
'Primary contact person for this pest control request';

COMMENT ON COLUMN pest_requests.rank_id IS 
'Rank/designation of the staff member making the request';

COMMENT ON COLUMN pest_requests.requested_service_date IS 
'Date when the client would like the pest control service to be performed';

-- Update RLS policies if needed (pest_requests should already have RLS from previous scripts)
-- Staff can see their own requests
-- HOD can see requests from their department
-- Admin/Accounts can see all requests

-- Create a helper function to validate staff pest requests
CREATE OR REPLACE FUNCTION validate_staff_pest_request()
RETURNS TRIGGER AS $$
BEGIN
  -- For staff users (non-staff users don't need these validations)
  IF NEW.is_from_non_staff = false OR NEW.is_from_non_staff IS NULL THEN
    -- Ensure required fields for staff requests are present
    IF NEW.location_id IS NULL THEN
      RAISE EXCEPTION 'location_id is required for staff pest requests';
    END IF;
    
    -- Client is now required for staff requests
    IF NEW.client_id IS NULL THEN
      RAISE EXCEPTION 'client_id is required for staff pest requests';
    END IF;
    
    -- Department is required
    IF NEW.department_id IS NULL THEN
      RAISE EXCEPTION 'department_id is required for staff pest requests';
    END IF;
    
    -- HOD name is required
    IF NEW.hod_name IS NULL OR NEW.hod_name = '' THEN
      RAISE EXCEPTION 'hod_name is required for staff pest requests';
    END IF;
    
    -- Contact person is required
    IF NEW.contact_person IS NULL OR NEW.contact_person = '' THEN
      RAISE EXCEPTION 'contact_person is required for staff pest requests';
    END IF;
    
    -- Rank is required
    IF NEW.rank_id IS NULL THEN
      RAISE EXCEPTION 'rank_id is required for staff pest requests';
    END IF;
    
    -- Requested service date is required and should be in the future or today
    IF NEW.requested_service_date IS NULL THEN
      RAISE EXCEPTION 'requested_service_date is required for staff pest requests';
    END IF;
    
    IF NEW.requested_service_date < CURRENT_DATE THEN
      RAISE EXCEPTION 'requested_service_date cannot be in the past';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to validate on insert and update
DROP TRIGGER IF EXISTS trg_validate_staff_pest_request ON pest_requests;
CREATE TRIGGER trg_validate_staff_pest_request
  BEFORE INSERT OR UPDATE ON pest_requests
  FOR EACH ROW
  EXECUTE FUNCTION validate_staff_pest_request();

-- Create a view for comprehensive pest request details with all joins
CREATE OR REPLACE VIEW vw_pest_requests_detailed AS
SELECT 
  pr.id,
  pr.request_number,
  pr.requested_by,
  up.full_name as requested_by_name,
  up.staff_number,
  up.email as requester_email,
  pr.service_type,
  pr.description,
  pr.priority,
  pr.status,
  pr.location_id,
  l.name as location_name,
  l.region as location_region,
  -- New staff-specific fields
  pr.client_id,
  c.name as client_name,
  c.contact_person as client_contact,
  c.phone as client_phone,
  pr.department_id,
  d.department_name,
  pr.hod_name,
  pr.contact_person,
  pr.rank_id,
  r.rank_name,
  pr.requested_service_date,
  -- Non-staff specific fields
  pr.is_from_non_staff,
  pr.requester_email as non_staff_email,
  pr.facility_type,
  pr.number_of_rooms,
  pr.custom_location_name,
  pr.gps_latitude,
  pr.gps_longitude,
  pr.assigned_location_id,
  al.name as assigned_location_name,
  -- Timestamps
  pr.created_at,
  pr.updated_at
FROM pest_requests pr
LEFT JOIN user_profiles up ON pr.requested_by = up.id
LEFT JOIN locations l ON pr.location_id = l.id
LEFT JOIN clients c ON pr.client_id = c.id
LEFT JOIN departments d ON pr.department_id = d.id
LEFT JOIN ranks r ON pr.rank_id = r.id
LEFT JOIN locations al ON pr.assigned_location_id = al.id;

-- Grant access to the view
GRANT SELECT ON vw_pest_requests_detailed TO authenticated;

-- Create function to get pest requests for HOD with new fields
CREATE OR REPLACE FUNCTION get_hod_pest_requests(hod_user_id UUID)
RETURNS TABLE (
  id INTEGER,
  request_number VARCHAR,
  requested_by_name VARCHAR,
  staff_number VARCHAR,
  client_name VARCHAR,
  department_name VARCHAR,
  service_type VARCHAR,
  priority VARCHAR,
  status VARCHAR,
  location_name VARCHAR,
  hod_name VARCHAR,
  contact_person VARCHAR,
  rank_name VARCHAR,
  requested_service_date DATE,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    vpr.id,
    vpr.request_number,
    vpr.requested_by_name,
    vpr.staff_number,
    vpr.client_name,
    vpr.department_name,
    vpr.service_type,
    vpr.priority,
    vpr.status,
    vpr.location_name,
    vpr.hod_name,
    vpr.contact_person,
    vpr.rank_name,
    vpr.requested_service_date,
    vpr.created_at
  FROM vw_pest_requests_detailed vpr
  INNER JOIN user_profiles up ON vpr.requested_by = up.id
  INNER JOIN user_profiles hod ON hod.id = hod_user_id
  WHERE vpr.department_id = up.department_id
    AND hod.department_id = up.department_id
    AND hod.role_name = 'hod'
  ORDER BY vpr.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_hod_pest_requests(UUID) TO authenticated;

-- Sample data update for testing (optional)
-- Update existing test pest requests to include new fields
-- This is optional and only for development/testing

/*
COMMENT 'Sample data for testing enhanced pest requests';
UPDATE pest_requests 
SET 
  client_id = (SELECT id FROM clients LIMIT 1),
  department_id = (SELECT id FROM departments WHERE department_name = 'Marketing' LIMIT 1),
  hod_name = 'John Mensah',
  contact_person = 'Sarah Osei',
  rank_id = (SELECT id FROM ranks WHERE rank_name = 'Senior Officer' LIMIT 1),
  requested_service_date = CURRENT_DATE + INTERVAL '7 days'
WHERE id IN (
  SELECT id FROM pest_requests 
  WHERE is_from_non_staff = false 
  LIMIT 5
);
*/

-- =====================================================
-- Script Completion
-- =====================================================
DO $$
BEGIN
  RAISE NOTICE 'Script 29: Staff pest requests enhancement completed successfully';
  RAISE NOTICE 'New columns added: client_id, department_id, hod_name, contact_person, rank_id, requested_service_date';
  RAISE NOTICE 'Validation trigger created: trg_validate_staff_pest_request';
  RAISE NOTICE 'Detailed view created: vw_pest_requests_detailed';
  RAISE NOTICE 'HOD function created: get_hod_pest_requests(hod_user_id)';
  RAISE NOTICE '';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. Update API endpoint /api/pest-requests to accept new fields';
  RAISE NOTICE '2. Update API endpoint /api/lookup/departments (verify exists)';
  RAISE NOTICE '3. Update API endpoint /api/lookup/ranks (verify exists)';
  RAISE NOTICE '4. Test staff pest request form end-to-end';
  RAISE NOTICE '5. Update existing test data if needed (commented SQL above)';
END $$;
