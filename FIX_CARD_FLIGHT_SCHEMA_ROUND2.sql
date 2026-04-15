-- =====================================================
-- Fix card_requests and flight_requests schema issues
-- Run this in Supabase SQL editor
-- =====================================================

-- 1. Add missing 'department' column to card_requests
ALTER TABLE card_requests
  ADD COLUMN IF NOT EXISTS department VARCHAR(255),
  ADD COLUMN IF NOT EXISTS employee_name VARCHAR(255),
  ADD COLUMN IF NOT EXISTS job_title VARCHAR(255),
  ADD COLUMN IF NOT EXISTS quantity VARCHAR(100),
  ADD COLUMN IF NOT EXISTS phone VARCHAR(50),
  ADD COLUMN IF NOT EXISTS email VARCHAR(255),
  ADD COLUMN IF NOT EXISTS urgency VARCHAR(50),
  ADD COLUMN IF NOT EXISTS design_notes TEXT;

-- 2. Make passenger_name nullable in flight_requests
-- The form sends 'passenger_names' (plural) but schema has 'passenger_name' (singular) NOT NULL
-- Option A: Make it nullable so missing value doesn't cause error
ALTER TABLE flight_requests
  ALTER COLUMN passenger_name DROP NOT NULL;

-- Option B (recommended): Remove the old column since we have passenger_names now
-- Uncomment if you want to clean up the old column:
-- ALTER TABLE flight_requests DROP COLUMN IF EXISTS passenger_name;

-- 4. Verify all columns exist
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name IN ('card_requests', 'flight_requests')
  AND column_name IN (
    'department', 
    'employee_name', 
    'job_title',
    'quantity',
    'phone',
    'email',
    'urgency',
    'design_notes',
    'passenger_name',
    'passenger_name_legacy',
    'passenger_names'
  )
ORDER BY table_name, column_name;
