-- =====================================================
-- Script 30: Add Custom Input Fields for Pest Requests
-- =====================================================
-- Purpose: Add fields to support custom user inputs when
--          dropdown options don't match requirements
-- Date: October 2025
-- 
-- ⚠️ CRITICAL DEPENDENCIES - RUN THESE FIRST:
--    1. Script 26 (26-add-non-client-pest-request-fields.sql)
--       Adds: is_from_non_staff, assigned_location_id, etc.
--    2. Script 29 (29-enhance-staff-pest-requests.sql)  
--       Adds: department_id, rank_id, contact_person, hod_name, etc.
--
-- If you get errors about missing columns, you MUST run Scripts 26 and 29 first!
-- =====================================================

-- Add custom input fields for staff pest requests
-- These allow users to manually enter values when dropdown options are insufficient

ALTER TABLE pest_requests 
ADD COLUMN IF NOT EXISTS custom_client_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS custom_department_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS custom_rank_name VARCHAR(255);

-- Add comments to document the custom fields
COMMENT ON COLUMN pest_requests.custom_client_name IS 
'Custom client name when user enters their own instead of selecting from dropdown';

COMMENT ON COLUMN pest_requests.custom_department_name IS 
'Custom department name when user enters their own instead of selecting from dropdown';

COMMENT ON COLUMN pest_requests.custom_rank_name IS 
'Custom rank/designation when user enters their own instead of selecting from dropdown';

-- Create indexes for searching custom fields
CREATE INDEX IF NOT EXISTS idx_pest_requests_custom_client 
ON pest_requests(custom_client_name);

CREATE INDEX IF NOT EXISTS idx_pest_requests_custom_department 
ON pest_requests(custom_department_name);

CREATE INDEX IF NOT EXISTS idx_pest_requests_custom_rank 
ON pest_requests(custom_rank_name);

-- Update the validation trigger to handle custom fields
DROP TRIGGER IF EXISTS trg_validate_staff_pest_request ON pest_requests;

CREATE OR REPLACE FUNCTION validate_staff_pest_request()
RETURNS TRIGGER AS $$
BEGIN
  -- For staff users (non-staff users don't need these validations)
  IF NEW.is_from_non_staff = false OR NEW.is_from_non_staff IS NULL THEN
    -- Ensure required fields for staff requests are present
    IF NEW.location_id IS NULL THEN
      RAISE EXCEPTION 'location_id is required for staff pest requests';
    END IF;
    
    -- Client is required - either client_id OR custom_client_name
    IF NEW.client_id IS NULL AND (NEW.custom_client_name IS NULL OR NEW.custom_client_name = '') THEN
      RAISE EXCEPTION 'Either client_id or custom_client_name is required for staff pest requests';
    END IF;
    
    -- Department is required - either department_id OR custom_department_name
    IF NEW.department_id IS NULL AND (NEW.custom_department_name IS NULL OR NEW.custom_department_name = '') THEN
      RAISE EXCEPTION 'Either department_id or custom_department_name is required for staff pest requests';
    END IF;
    
    -- HOD name is required
    IF NEW.hod_name IS NULL OR NEW.hod_name = '' THEN
      RAISE EXCEPTION 'hod_name is required for staff pest requests';
    END IF;
    
    -- Contact person is required
    IF NEW.contact_person IS NULL OR NEW.contact_person = '' THEN
      RAISE EXCEPTION 'contact_person is required for staff pest requests';
    END IF;
    
    -- Rank is required - either rank_id OR custom_rank_name
    IF NEW.rank_id IS NULL AND (NEW.custom_rank_name IS NULL OR NEW.custom_rank_name = '') THEN
      RAISE EXCEPTION 'Either rank_id or custom_rank_name is required for staff pest requests';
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

-- Recreate trigger with updated validation
CREATE TRIGGER trg_validate_staff_pest_request
  BEFORE INSERT OR UPDATE ON pest_requests
  FOR EACH ROW
  EXECUTE FUNCTION validate_staff_pest_request();

-- Update the detailed view to include custom fields
-- This view assumes Scripts 26 and 29 have been run
DROP VIEW IF EXISTS vw_pest_requests_detailed;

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
  -- Client fields (regular and custom)
  pr.client_id,
  c.name as client_name,
  pr.custom_client_name,
  COALESCE(c.name, pr.custom_client_name) as display_client_name,
  c.contact_person as client_contact,
  c.phone as client_phone,
  -- Department fields (regular and custom) - Added by Script 29
  pr.department_id,
  d.name as department_name,
  pr.custom_department_name,
  COALESCE(d.name, pr.custom_department_name) as display_department_name,
  pr.hod_name,
  pr.contact_person,
  -- Rank fields (regular and custom) - Added by Script 29
  pr.rank_id,
  r.name as rank_name,
  pr.custom_rank_name,
  COALESCE(r.name, pr.custom_rank_name) as display_rank_name,
  pr.requested_service_date,
  -- Non-staff specific fields - Added by Script 26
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

-- Grant access to the updated view
GRANT SELECT ON vw_pest_requests_detailed TO authenticated;

-- Create helper function to get display names
CREATE OR REPLACE FUNCTION get_pest_request_display_info(request_id INTEGER)
RETURNS TABLE (
  client_display VARCHAR,
  department_display VARCHAR,
  rank_display VARCHAR
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(c.name, pr.custom_client_name, 'N/A') as client_display,
    COALESCE(d.name, pr.custom_department_name, 'N/A') as department_display,
    COALESCE(r.name, pr.custom_rank_name, 'N/A') as rank_display
  FROM pest_requests pr
  LEFT JOIN clients c ON pr.client_id = c.id
  LEFT JOIN departments d ON pr.department_id = d.id
  LEFT JOIN ranks r ON pr.rank_id = r.id
  WHERE pr.id = request_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_pest_request_display_info(INTEGER) TO authenticated;

-- =====================================================
-- Script Completion
-- =====================================================
DO $$
BEGIN
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'Script 30: Custom input fields added successfully';
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'New columns added:';
  RAISE NOTICE '  - custom_client_name (VARCHAR)';
  RAISE NOTICE '  - custom_department_name (VARCHAR)';
  RAISE NOTICE '  - custom_rank_name (VARCHAR)';
  RAISE NOTICE '';
  RAISE NOTICE 'Features enabled:';
  RAISE NOTICE '  ✓ Users can enter custom client names';
  RAISE NOTICE '  ✓ Users can enter custom department names';
  RAISE NOTICE '  ✓ Users can enter custom rank/designation';
  RAISE NOTICE '  ✓ Validation updated to accept either dropdown or custom';
  RAISE NOTICE '  ✓ View updated with display_* columns (prioritizes dropdown over custom)';
  RAISE NOTICE '  ✓ Helper function created: get_pest_request_display_info(request_id)';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  IMPORTANT: This script requires Scripts 26 & 29 to run first!';
  RAISE NOTICE '';
  RAISE NOTICE 'If you got errors about missing columns:';
  RAISE NOTICE '1. Run Script 26 first: 26-add-non-client-pest-request-fields.sql';
  RAISE NOTICE '2. Run Script 29 second: 29-enhance-staff-pest-requests.sql';
  RAISE NOTICE '3. Then run this script again: 30-add-custom-input-fields.sql';
  RAISE NOTICE '';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. UI now has "Enter custom" toggle for all dropdowns';
  RAISE NOTICE '2. Users can switch between dropdown and manual input';
  RAISE NOTICE '3. API accepts both ID fields and custom name fields';
  RAISE NOTICE '4. Reports will show custom names when dropdown not used';
  RAISE NOTICE '==============================================';
END $$;
