-- =====================================================
-- Fix flight_requests and hotel_requests schema
-- Add missing columns expected by frontend forms
-- Run this in Supabase SQL editor
-- =====================================================

-- Add missing columns to flight_requests
ALTER TABLE flight_requests
  ADD COLUMN IF NOT EXISTS number_of_passengers INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS passenger_names TEXT,
  ADD COLUMN IF NOT EXISTS purpose TEXT,
  ADD COLUMN IF NOT EXISTS special_requirements TEXT;

-- Add missing columns to hotel_requests
ALTER TABLE hotel_requests
  ADD COLUMN IF NOT EXISTS number_of_rooms INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS number_of_guests INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS guest_names TEXT,
  ADD COLUMN IF NOT EXISTS purpose TEXT,
  ADD COLUMN IF NOT EXISTS special_requirements TEXT,
  ADD COLUMN IF NOT EXISTS location VARCHAR(255);

-- Rename city to location if city column exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'hotel_requests' AND column_name = 'city'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'hotel_requests' AND column_name = 'location'
  ) THEN
    ALTER TABLE hotel_requests RENAME COLUMN city TO location;
  END IF;
END $$;

-- Verify the changes
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name IN ('flight_requests', 'hotel_requests')
  AND column_name IN (
    'number_of_passengers', 
    'passenger_names', 
    'purpose', 
    'special_requirements',
    'number_of_rooms',
    'number_of_guests',
    'guest_names',
    'location'
  )
ORDER BY table_name, column_name;
