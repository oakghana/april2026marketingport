-- =====================================================
-- QUICK FIX: Add assigned_location_id column to pest_requests table
-- =====================================================
-- NOTE: The complete migration script exists at:
-- scripts/26-add-non-client-pest-request-fields.sql
-- This quick fix adds ONLY the assigned_location_id column.
-- For complete non-staff request support, run the full migration script instead.
-- =====================================================

-- Add the column if it doesn't exist
ALTER TABLE pest_requests 
ADD COLUMN IF NOT EXISTS assigned_location_id INTEGER REFERENCES locations(id);

-- Create index on assigned_location_id for better query performance
CREATE INDEX IF NOT EXISTS idx_pest_requests_assigned_location 
ON pest_requests(assigned_location_id);

-- Add comment to document the field
COMMENT ON COLUMN pest_requests.assigned_location_id IS 'The regional/location marketing unit assigned to handle this non-staff request';

-- Verify the column was added
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'pest_requests' 
AND column_name = 'assigned_location_id';

-- Show count of requests with and without assigned locations
SELECT 
    COUNT(*) as total_requests,
    COUNT(assigned_location_id) as requests_with_assigned_location,
    COUNT(*) - COUNT(assigned_location_id) as requests_without_assigned_location
FROM pest_requests;
