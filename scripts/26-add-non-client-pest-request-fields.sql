-- =====================================================
-- QCC Marketing App - Add Non-Client Pest Request Fields
-- Script 26: Add additional fields for non-client pest requests and assignment system
-- =====================================================

-- Add new fields to pest_requests table for non-client users
-- Note: Check your locations table - if locations.id is INTEGER, change assigned_location_id to INTEGER
-- If locations.id is UUID, keep as UUID. This script assumes INTEGER based on error feedback.
ALTER TABLE pest_requests
ADD COLUMN IF NOT EXISTS requester_email VARCHAR(255),
ADD COLUMN IF NOT EXISTS facility_type VARCHAR(100),
ADD COLUMN IF NOT EXISTS number_of_rooms INTEGER,
ADD COLUMN IF NOT EXISTS custom_location_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS gps_latitude DECIMAL(10, 8),
ADD COLUMN IF NOT EXISTS gps_longitude DECIMAL(11, 8),
ADD COLUMN IF NOT EXISTS assigned_location_id INTEGER REFERENCES locations(id),
ADD COLUMN IF NOT EXISTS claimed_by UUID REFERENCES user_profiles(id),
ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS is_from_non_staff BOOLEAN DEFAULT FALSE;

-- Add comments to document the new fields
COMMENT ON COLUMN pest_requests.requester_email IS 'Email address for non-client/non-staff users who submit pest requests';
COMMENT ON COLUMN pest_requests.facility_type IS 'Type of facility: residential, commercial, industrial, agricultural, etc.';
COMMENT ON COLUMN pest_requests.number_of_rooms IS 'Number of rooms in the facility (for residential/commercial properties)';
COMMENT ON COLUMN pest_requests.custom_location_name IS 'Custom location name for non-client users (since they are not tied to existing locations)';
COMMENT ON COLUMN pest_requests.gps_latitude IS 'GPS latitude coordinate of the facility location';
COMMENT ON COLUMN pest_requests.gps_longitude IS 'GPS longitude coordinate of the facility location';
COMMENT ON COLUMN pest_requests.assigned_location_id IS 'The regional/location marketing unit assigned to handle this non-staff request';
COMMENT ON COLUMN pest_requests.claimed_by IS 'Marketing user who claimed this request for processing. Once claimed, only they and head office can access.';
COMMENT ON COLUMN pest_requests.claimed_at IS 'Timestamp when the request was claimed by a marketing user';
COMMENT ON COLUMN pest_requests.is_from_non_staff IS 'Flag to identify requests submitted by non-staff users for routing to regional marketing';

-- Create index for email lookups
CREATE INDEX IF NOT EXISTS idx_pest_requests_requester_email ON pest_requests(requester_email);

-- Create index for facility type filtering
CREATE INDEX IF NOT EXISTS idx_pest_requests_facility_type ON pest_requests(facility_type);

-- Create index for assigned location (for routing non-staff requests)
CREATE INDEX IF NOT EXISTS idx_pest_requests_assigned_location ON pest_requests(assigned_location_id);

-- Create index for claimed requests
CREATE INDEX IF NOT EXISTS idx_pest_requests_claimed_by ON pest_requests(claimed_by);

-- Create index for non-staff request filtering
CREATE INDEX IF NOT EXISTS idx_pest_requests_is_from_non_staff ON pest_requests(is_from_non_staff);

COMMENT ON TABLE pest_requests IS 'Pest control service requests from both staff and non-client users. Staff users link to location_id, non-clients provide custom_location_name and GPS coordinates. Non-staff requests are assigned to regional marketing units and can be claimed for processing.';

-- Display success message
DO $$
BEGIN
  RAISE NOTICE 'Successfully added non-client pest request fields:';
  RAISE NOTICE '  - requester_email (VARCHAR)';
  RAISE NOTICE '  - facility_type (VARCHAR)';
  RAISE NOTICE '  - number_of_rooms (INTEGER)';
  RAISE NOTICE '  - custom_location_name (VARCHAR)';
  RAISE NOTICE '  - gps_latitude (DECIMAL)';
  RAISE NOTICE '  - gps_longitude (DECIMAL)';
  RAISE NOTICE '  - assigned_location_id (INTEGER FK to locations)';
  RAISE NOTICE '  - claimed_by (UUID FK to user_profiles)';
  RAISE NOTICE '  - claimed_at (TIMESTAMP)';
  RAISE NOTICE '  - is_from_non_staff (BOOLEAN)';
  RAISE NOTICE 'Indexes created for email, facility_type, assignment, and claiming';
END $$;
