-- =====================================================
-- QCC Marketing App - Pest Requests Enhancement
-- Script 34: Add missing columns and create services junction table
-- =====================================================

-- Add missing columns to pest_requests table if they don't exist
DO $$ 
BEGIN
  -- Add contact_person column
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='contact_person') THEN
    ALTER TABLE pest_requests ADD COLUMN contact_person VARCHAR(255);
    RAISE NOTICE 'Added contact_person column to pest_requests';
  END IF;

  -- Add department_id column
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='department_id') THEN
    ALTER TABLE pest_requests ADD COLUMN department_id INTEGER REFERENCES departments(id);
    RAISE NOTICE 'Added department_id column to pest_requests';
  END IF;

  -- Add custom_department_name column
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='custom_department_name') THEN
    ALTER TABLE pest_requests ADD COLUMN custom_department_name VARCHAR(255);
    RAISE NOTICE 'Added custom_department_name column to pest_requests';
  END IF;

  -- Add hod_name column
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='hod_name') THEN
    ALTER TABLE pest_requests ADD COLUMN hod_name VARCHAR(255);
    RAISE NOTICE 'Added hod_name column to pest_requests';
  END IF;

  -- Add rank_id column
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='rank_id') THEN
    ALTER TABLE pest_requests ADD COLUMN rank_id INTEGER REFERENCES ranks(id);
    RAISE NOTICE 'Added rank_id column to pest_requests';
  END IF;

  -- Add custom_rank_name column
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='custom_rank_name') THEN
    ALTER TABLE pest_requests ADD COLUMN custom_rank_name VARCHAR(255);
    RAISE NOTICE 'Added custom_rank_name column to pest_requests';
  END IF;

  -- Add custom_client_name column
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='custom_client_name') THEN
    ALTER TABLE pest_requests ADD COLUMN custom_client_name VARCHAR(255);
    RAISE NOTICE 'Added custom_client_name column to pest_requests';
  END IF;

  -- Add requested_service_date column
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='requested_service_date') THEN
    ALTER TABLE pest_requests ADD COLUMN requested_service_date DATE;
    RAISE NOTICE 'Added requested_service_date column to pest_requests';
  END IF;

  -- Add is_from_non_staff column
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='is_from_non_staff') THEN
    ALTER TABLE pest_requests ADD COLUMN is_from_non_staff BOOLEAN DEFAULT false;
    RAISE NOTICE 'Added is_from_non_staff column to pest_requests';
  END IF;

  -- Add requester_email column (for non-staff)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='requester_email') THEN
    ALTER TABLE pest_requests ADD COLUMN requester_email VARCHAR(255);
    RAISE NOTICE 'Added requester_email column to pest_requests';
  END IF;

  -- Add facility_type column (for non-staff)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='facility_type') THEN
    ALTER TABLE pest_requests ADD COLUMN facility_type VARCHAR(100);
    RAISE NOTICE 'Added facility_type column to pest_requests';
  END IF;

  -- Add number_of_rooms column (for non-staff)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='number_of_rooms') THEN
    ALTER TABLE pest_requests ADD COLUMN number_of_rooms INTEGER;
    RAISE NOTICE 'Added number_of_rooms column to pest_requests';
  END IF;

  -- Add custom_location_name column (for non-staff)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='custom_location_name') THEN
    ALTER TABLE pest_requests ADD COLUMN custom_location_name VARCHAR(255);
    RAISE NOTICE 'Added custom_location_name column to pest_requests';
  END IF;

  -- Add gps_latitude column (for non-staff)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='gps_latitude') THEN
    ALTER TABLE pest_requests ADD COLUMN gps_latitude DECIMAL(10, 8);
    RAISE NOTICE 'Added gps_latitude column to pest_requests';
  END IF;

  -- Add gps_longitude column (for non-staff)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='gps_longitude') THEN
    ALTER TABLE pest_requests ADD COLUMN gps_longitude DECIMAL(11, 8);
    RAISE NOTICE 'Added gps_longitude column to pest_requests';
  END IF;

  -- Add assigned_location_id column (for non-staff assigned location)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='assigned_location_id') THEN
    ALTER TABLE pest_requests ADD COLUMN assigned_location_id INTEGER REFERENCES locations(id);
    RAISE NOTICE 'Added assigned_location_id column to pest_requests';
  END IF;

  -- Add assigned_to column if not exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='pest_requests' AND column_name='assigned_to') THEN
    ALTER TABLE pest_requests ADD COLUMN assigned_to INTEGER REFERENCES user_profiles(id);
    RAISE NOTICE 'Added assigned_to column to pest_requests';
  END IF;

END $$;

-- Create pest_request_services junction table for multiple services
CREATE TABLE IF NOT EXISTS pest_request_services (
  id SERIAL PRIMARY KEY,
  pest_request_id INTEGER NOT NULL REFERENCES pest_requests(id) ON DELETE CASCADE,
  service_id INTEGER REFERENCES pest_services(id),
  custom_service_name VARCHAR(255),
  quantity INTEGER DEFAULT 1,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure either service_id or custom_service_name is provided
  CONSTRAINT service_or_custom_name CHECK (
    service_id IS NOT NULL OR custom_service_name IS NOT NULL
  )
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_pest_request_services_request_id 
ON pest_request_services(pest_request_id);

CREATE INDEX IF NOT EXISTS idx_pest_request_services_service_id 
ON pest_request_services(service_id);

-- Add RLS policies for pest_request_services
ALTER TABLE pest_request_services ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow authenticated users to read pest request services" ON pest_request_services;
DROP POLICY IF EXISTS "Allow users to insert services for their requests" ON pest_request_services;
DROP POLICY IF EXISTS "Allow staff to insert services" ON pest_request_services;
DROP POLICY IF EXISTS "Allow users to update services for their requests" ON pest_request_services;
DROP POLICY IF EXISTS "Allow staff to update services" ON pest_request_services;

-- Policy: Allow authenticated users to read all services
CREATE POLICY "Allow authenticated users to read pest request services"
ON pest_request_services FOR SELECT
TO authenticated
USING (true);

-- Policy: Allow users to insert services for their own requests
CREATE POLICY "Allow users to insert services for their requests"
ON pest_request_services FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM pest_requests
    WHERE pest_requests.id = pest_request_services.pest_request_id
    AND pest_requests.requested_by = auth.uid()
  )
);

-- Policy: Allow staff to insert services for any request
CREATE POLICY "Allow staff to insert services"
ON pest_request_services FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles up
    JOIN roles r ON up.role_id = r.id
    WHERE up.id = auth.uid()
    AND r.name IN ('admin', 'director', 'hod', 'marketing-head', 'marketing-regional', 'marketing-head-office')
  )
);

-- Policy: Allow users to update services for their own requests
CREATE POLICY "Allow users to update services for their requests"
ON pest_request_services FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM pest_requests
    WHERE pest_requests.id = pest_request_services.pest_request_id
    AND pest_requests.requested_by = auth.uid()
  )
);

-- Policy: Allow staff to update any services
CREATE POLICY "Allow staff to update services"
ON pest_request_services FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_profiles up
    JOIN roles r ON up.role_id = r.id
    WHERE up.id = auth.uid()
    AND r.name IN ('admin', 'director', 'hod', 'marketing-head', 'marketing-regional', 'marketing-head-office')
  )
);

-- Display success message
DO $$
DECLARE
  column_count INTEGER;
  service_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO column_count 
  FROM information_schema.columns 
  WHERE table_name='pest_requests';
  
  SELECT COUNT(*) INTO service_count 
  FROM pest_request_services;
  
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'Pest Requests Enhancement Complete!';
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'pest_requests table now has % columns', column_count;
  RAISE NOTICE 'pest_request_services table created';
  RAISE NOTICE 'Current services entries: %', service_count;
  RAISE NOTICE '';
  RAISE NOTICE 'New Features:';
  RAISE NOTICE '  ✓ Multiple services per request (up to 20)';
  RAISE NOTICE '  ✓ Service quantity tracking';
  RAISE NOTICE '  ✓ Custom service names support';
  RAISE NOTICE '  ✓ Contact person field';
  RAISE NOTICE '  ✓ Department and rank tracking';
  RAISE NOTICE '  ✓ Non-staff user support';
  RAISE NOTICE '  ✓ GPS location tracking';
  RAISE NOTICE '';
  RAISE NOTICE 'Next Steps:';
  RAISE NOTICE '1. Update pest control form to handle multiple services';
  RAISE NOTICE '2. Update API to insert/read pest_request_services';
  RAISE NOTICE '3. Test form with 20 service entries';
  RAISE NOTICE '==============================================';
END $$;
