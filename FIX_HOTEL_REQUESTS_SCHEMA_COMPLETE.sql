-- =====================================================
-- COMPLETE FIX FOR HOTEL_REQUESTS SCHEMA
-- Ensures all columns needed by the frontend form exist
-- Run this in Supabase SQL editor
-- =====================================================

-- Step 1: Add all missing columns
ALTER TABLE hotel_requests
  ADD COLUMN IF NOT EXISTS number_of_rooms INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS number_of_guests INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS guest_names TEXT,
  ADD COLUMN IF NOT EXISTS purpose TEXT,
  ADD COLUMN IF NOT EXISTS special_requirements TEXT,
  ADD COLUMN IF NOT EXISTS location VARCHAR(255);

-- Step 2: Make guest_name nullable (since guest_names is the new field)
ALTER TABLE hotel_requests
  ALTER COLUMN guest_name DROP NOT NULL;

-- Step 3: If 'city' column exists and 'location' doesn't have data, copy city to location
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'hotel_requests' AND column_name = 'city'
  ) THEN
    -- Copy city data to location where location is null
    UPDATE hotel_requests 
    SET location = city 
    WHERE location IS NULL AND city IS NOT NULL;
    
    RAISE NOTICE '✓ Copied city data to location column';
  END IF;
END $$;

-- Step 4: Verify all columns exist
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'hotel_requests'
  AND column_name IN (
    'id',
    'request_number',
    'hotel_name',
    'location',
    'city',
    'guest_name',
    'guest_names',
    'check_in_date',
    'check_out_date',
    'room_type',
    'number_of_rooms',
    'number_of_guests',
    'purpose',
    'estimated_cost',
    'special_requirements',
    'requested_by',
    'status',
    'notes',
    'created_at',
    'updated_at'
  )
ORDER BY column_name;

-- Success message
SELECT '✅ HOTEL REQUESTS SCHEMA COMPLETE!' as status;
