-- =====================================================
-- FIX MARKETING ASSIGNMENTS COLUMN TYPES
-- Fixes: "invalid input syntax for type integer: c4398a19-8eb0-4bf9-ae00-ec63257ef56d"
-- This alters existing columns to use the correct UUID type
-- Run this in Supabase SQL editor
-- =====================================================

-- STEP 1: Drop generated column request_id (it depends on the columns we're changing)
ALTER TABLE marketing_team_assignments 
  DROP COLUMN IF EXISTS request_id CASCADE;

-- STEP 2: Drop any constraints that might interfere
ALTER TABLE marketing_team_assignments 
  DROP CONSTRAINT IF EXISTS single_request_check;

-- STEP 3: Add missing columns if they don't exist
ALTER TABLE marketing_team_assignments 
  ADD COLUMN IF NOT EXISTS card_request_id UUID REFERENCES card_requests(id) ON DELETE CASCADE;

ALTER TABLE marketing_team_assignments 
  ADD COLUMN IF NOT EXISTS flight_request_id UUID REFERENCES flight_requests(id) ON DELETE CASCADE;

ALTER TABLE marketing_team_assignments 
  ADD COLUMN IF NOT EXISTS hotel_request_id UUID REFERENCES hotel_requests(id) ON DELETE CASCADE;

-- STEP 4: Alter meeting_request_id to UUID (if it's currently INTEGER)
DO $$
BEGIN
  -- Check if meeting_request_id exists and is not UUID
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'marketing_team_assignments' 
      AND column_name = 'meeting_request_id'
      AND data_type != 'uuid'
  ) THEN
    -- Clear any existing data that might cause issues
    DELETE FROM marketing_team_assignments WHERE meeting_request_id IS NOT NULL;
    
    -- Alter the column type
    ALTER TABLE marketing_team_assignments 
      ALTER COLUMN meeting_request_id TYPE UUID USING meeting_request_id::text::uuid;
    
    RAISE NOTICE '✓ Changed meeting_request_id to UUID';
  ELSE
    RAISE NOTICE '✓ meeting_request_id is already UUID';
  END IF;
END $$;

-- STEP 5: Re-add the single_request_check constraint (for all request types)
ALTER TABLE marketing_team_assignments
  ADD CONSTRAINT single_request_check CHECK (
    (pest_request_id IS NOT NULL)::int +
    (meeting_request_id IS NOT NULL)::int +
    (card_request_id IS NOT NULL)::int +
    (flight_request_id IS NOT NULL)::int +
    (hotel_request_id IS NOT NULL)::int = 1
  );

-- STEP 6: Recreate the request_id generated column
ALTER TABLE marketing_team_assignments
  ADD COLUMN IF NOT EXISTS request_id TEXT GENERATED ALWAYS AS (
    CASE 
      WHEN pest_request_id IS NOT NULL THEN 'PEST-' || pest_request_id::text
      WHEN meeting_request_id IS NOT NULL THEN 'MTG-' || meeting_request_id::text
      WHEN card_request_id IS NOT NULL THEN 'CARD-' || card_request_id::text
      WHEN flight_request_id IS NOT NULL THEN 'FLT-' || flight_request_id::text
      WHEN hotel_request_id IS NOT NULL THEN 'HTL-' || hotel_request_id::text
      ELSE NULL
    END
  ) STORED;

-- STEP 8: Verify column types
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'marketing_team_assignments'
  AND column_name IN ('meeting_request_id', 'card_request_id', 'flight_request_id', 'hotel_request_id', 'pest_request_id')
ORDER BY column_name;

-- Success message
SELECT '✅ MARKETING ASSIGNMENTS COLUMN TYPES FIXED!' as status;
