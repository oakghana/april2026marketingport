-- =====================================================
-- MASTER FIX: Add ALL Missing Columns to pest_requests Table
-- =====================================================
-- This script consolidates all missing columns that the application code expects
-- Run this in Supabase SQL Editor to fix all schema cache errors
-- =====================================================

DO $$ 
BEGIN
  -- Core columns used by the API
  
  -- Add location_id column (core reference to locations table for staff users)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='location_id') THEN
    ALTER TABLE pest_requests ADD COLUMN location_id INTEGER REFERENCES locations(id);
    RAISE NOTICE '✓ Added location_id column';
  ELSE
    RAISE NOTICE '  location_id column already exists';
  END IF;
  
  -- Add description column (API expects 'description', not 'service_description')
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='description') THEN
    ALTER TABLE pest_requests ADD COLUMN description TEXT;
    RAISE NOTICE '✓ Added description column';
  ELSE
    RAISE NOTICE '  description column already exists';
  END IF;

  -- Staff user fields
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='contact_person') THEN
    ALTER TABLE pest_requests ADD COLUMN contact_person VARCHAR(255);
    RAISE NOTICE '✓ Added contact_person column';
  ELSE
    RAISE NOTICE '  contact_person column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='custom_department_name') THEN
    ALTER TABLE pest_requests ADD COLUMN custom_department_name VARCHAR(255);
    RAISE NOTICE '✓ Added custom_department_name column';
  ELSE
    RAISE NOTICE '  custom_department_name column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='head_of_department_id') THEN
    ALTER TABLE pest_requests ADD COLUMN head_of_department_id UUID REFERENCES user_profiles(id);
    RAISE NOTICE '✓ Added head_of_department_id column';
  ELSE
    RAISE NOTICE '  head_of_department_id column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='hod_name') THEN
    ALTER TABLE pest_requests ADD COLUMN hod_name VARCHAR(255);
    RAISE NOTICE '✓ Added hod_name column';
  ELSE
    RAISE NOTICE '  hod_name column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='rank_id') THEN
    ALTER TABLE pest_requests ADD COLUMN rank_id INTEGER REFERENCES ranks(id);
    RAISE NOTICE '✓ Added rank_id column';
  ELSE
    RAISE NOTICE '  rank_id column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='custom_rank_name') THEN
    ALTER TABLE pest_requests ADD COLUMN custom_rank_name VARCHAR(255);
    RAISE NOTICE '✓ Added custom_rank_name column';
  ELSE
    RAISE NOTICE '  custom_rank_name column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='custom_client_name') THEN
    ALTER TABLE pest_requests ADD COLUMN custom_client_name VARCHAR(255);
    RAISE NOTICE '✓ Added custom_client_name column';
  ELSE
    RAISE NOTICE '  custom_client_name column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='requested_service_date') THEN
    ALTER TABLE pest_requests ADD COLUMN requested_service_date DATE;
    RAISE NOTICE '✓ Added requested_service_date column';
  ELSE
    RAISE NOTICE '  requested_service_date column already exists';
  END IF;

  -- Non-staff/Client user fields
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='is_from_non_staff') THEN
    ALTER TABLE pest_requests ADD COLUMN is_from_non_staff BOOLEAN DEFAULT false;
    RAISE NOTICE '✓ Added is_from_non_staff column';
  ELSE
    RAISE NOTICE '  is_from_non_staff column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='requester_email') THEN
    ALTER TABLE pest_requests ADD COLUMN requester_email VARCHAR(255);
    RAISE NOTICE '✓ Added requester_email column';
  ELSE
    RAISE NOTICE '  requester_email column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='facility_type') THEN
    ALTER TABLE pest_requests ADD COLUMN facility_type VARCHAR(100);
    RAISE NOTICE '✓ Added facility_type column';
  ELSE
    RAISE NOTICE '  facility_type column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='number_of_rooms') THEN
    ALTER TABLE pest_requests ADD COLUMN number_of_rooms INTEGER;
    RAISE NOTICE '✓ Added number_of_rooms column';
  ELSE
    RAISE NOTICE '  number_of_rooms column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='custom_location_name') THEN
    ALTER TABLE pest_requests ADD COLUMN custom_location_name VARCHAR(255);
    RAISE NOTICE '✓ Added custom_location_name column';
  ELSE
    RAISE NOTICE '  custom_location_name column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='gps_latitude') THEN
    ALTER TABLE pest_requests ADD COLUMN gps_latitude DECIMAL(10, 8);
    RAISE NOTICE '✓ Added gps_latitude column';
  ELSE
    RAISE NOTICE '  gps_latitude column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='gps_longitude') THEN
    ALTER TABLE pest_requests ADD COLUMN gps_longitude DECIMAL(11, 8);
    RAISE NOTICE '✓ Added gps_longitude column';
  ELSE
    RAISE NOTICE '  gps_longitude column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='assigned_location_id') THEN
    ALTER TABLE pest_requests ADD COLUMN assigned_location_id INTEGER REFERENCES locations(id);
    RAISE NOTICE '✓ Added assigned_location_id column';
  ELSE
    RAISE NOTICE '  assigned_location_id column already exists';
  END IF;

  -- Assignment/Workflow fields
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='claimed_by') THEN
    ALTER TABLE pest_requests ADD COLUMN claimed_by UUID REFERENCES user_profiles(id);
    RAISE NOTICE '✓ Added claimed_by column';
  ELSE
    RAISE NOTICE '  claimed_by column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='claimed_at') THEN
    ALTER TABLE pest_requests ADD COLUMN claimed_at TIMESTAMP WITH TIME ZONE;
    RAISE NOTICE '✓ Added claimed_at column';
  ELSE
    RAISE NOTICE '  claimed_at column already exists';
  END IF;

  -- HOD approval fields
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='hod_approved') THEN
    ALTER TABLE pest_requests ADD COLUMN hod_approved BOOLEAN DEFAULT false;
    RAISE NOTICE '✓ Added hod_approved column';
  ELSE
    RAISE NOTICE '  hod_approved column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='hod_approval_date') THEN
    ALTER TABLE pest_requests ADD COLUMN hod_approval_date TIMESTAMP WITH TIME ZONE;
    RAISE NOTICE '✓ Added hod_approval_date column';
  ELSE
    RAISE NOTICE '  hod_approval_date column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='hod_id') THEN
    ALTER TABLE pest_requests ADD COLUMN hod_id UUID REFERENCES user_profiles(id);
    RAISE NOTICE '✓ Added hod_id column';
  ELSE
    RAISE NOTICE '  hod_id column already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='hod_comments') THEN
    ALTER TABLE pest_requests ADD COLUMN hod_comments TEXT;
    RAISE NOTICE '✓ Added hod_comments column';
  ELSE
    RAISE NOTICE '  hod_comments column already exists';
  END IF;

END $$;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_pest_requests_location_id ON pest_requests(location_id);
CREATE INDEX IF NOT EXISTS idx_pest_requests_description ON pest_requests(description);
CREATE INDEX IF NOT EXISTS idx_pest_requests_requester_email ON pest_requests(requester_email);
CREATE INDEX IF NOT EXISTS idx_pest_requests_facility_type ON pest_requests(facility_type);
CREATE INDEX IF NOT EXISTS idx_pest_requests_assigned_location ON pest_requests(assigned_location_id);
CREATE INDEX IF NOT EXISTS idx_pest_requests_claimed_by ON pest_requests(claimed_by);
CREATE INDEX IF NOT EXISTS idx_pest_requests_is_from_non_staff ON pest_requests(is_from_non_staff);
CREATE INDEX IF NOT EXISTS idx_pest_requests_hod_approved ON pest_requests(hod_approved);
CREATE INDEX IF NOT EXISTS idx_pest_requests_head_of_department ON pest_requests(head_of_department_id);

-- Add comments to document the columns
COMMENT ON COLUMN pest_requests.location_id IS 'Reference to the location (office/branch) for staff user requests';
COMMENT ON COLUMN pest_requests.description IS 'Description of the pest control service needed';
COMMENT ON COLUMN pest_requests.requester_email IS 'Email address for non-client/non-staff users who submit pest requests';
COMMENT ON COLUMN pest_requests.facility_type IS 'Type of facility: residential, commercial, industrial, agricultural, etc.';
COMMENT ON COLUMN pest_requests.number_of_rooms IS 'Number of rooms in the facility (for residential/commercial properties)';
COMMENT ON COLUMN pest_requests.custom_location_name IS 'Custom location name for non-client users';
COMMENT ON COLUMN pest_requests.gps_latitude IS 'GPS latitude coordinate of the facility location';
COMMENT ON COLUMN pest_requests.gps_longitude IS 'GPS longitude coordinate of the facility location';
COMMENT ON COLUMN pest_requests.assigned_location_id IS 'The regional/location marketing unit assigned to handle this non-staff request';
COMMENT ON COLUMN pest_requests.claimed_by IS 'Marketing user who claimed this request for processing';
COMMENT ON COLUMN pest_requests.claimed_at IS 'Timestamp when the request was claimed';
COMMENT ON COLUMN pest_requests.is_from_non_staff IS 'Flag to identify requests submitted by non-staff users';
COMMENT ON COLUMN pest_requests.hod_approved IS 'Whether the request has been approved by HOD';
COMMENT ON COLUMN pest_requests.head_of_department_id IS 'Reference to the HOD who needs to approve this request';

-- Display final summary
DO $$
DECLARE
  column_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO column_count
  FROM information_schema.columns
  WHERE table_name = 'pest_requests';
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'MIGRATION COMPLETE';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'pest_requests table now has % columns', column_count;
  RAISE NOTICE 'All required columns for staff and non-staff requests have been added.';
  RAISE NOTICE 'All indexes created for optimal performance.';
  RAISE NOTICE '';
END $$;

-- Verify all critical columns exist
SELECT 
  'location_id' as column_check,
  CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns 
                    WHERE table_name='pest_requests' AND column_name='location_id')
       THEN '✓ EXISTS' ELSE '✗ MISSING' END as status
UNION ALL
SELECT 'description',
  CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns 
                    WHERE table_name='pest_requests' AND column_name='description')
       THEN '✓ EXISTS' ELSE '✗ MISSING' END
UNION ALL
SELECT 'custom_location_name',
  CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns 
                    WHERE table_name='pest_requests' AND column_name='custom_location_name')
       THEN '✓ EXISTS' ELSE '✗ MISSING' END
UNION ALL
SELECT 'assigned_location_id',
  CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns 
                    WHERE table_name='pest_requests' AND column_name='assigned_location_id')
       THEN '✓ EXISTS' ELSE '✗ MISSING' END
UNION ALL
SELECT 'requester_email',
  CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns 
                    WHERE table_name='pest_requests' AND column_name='requester_email')
       THEN '✓ EXISTS' ELSE '✗ MISSING' END
UNION ALL
SELECT 'is_from_non_staff',
  CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns 
                    WHERE table_name='pest_requests' AND column_name='is_from_non_staff')
       THEN '✓ EXISTS' ELSE '✗ MISSING' END;
