-- =====================================================
-- FIX CARD_REQUEST_ID COLUMN TYPE
-- Fixes: "invalid input syntax for type integer" error
-- This updates card_request_id from INTEGER to UUID
-- Run this in Supabase SQL editor
-- =====================================================

-- STEP 1: Check current column type
SELECT 
  column_name, 
  data_type, 
  udt_name 
FROM information_schema.columns 
WHERE table_name = 'marketing_team_assignments' 
  AND column_name = 'card_request_id';

-- STEP 2: Drop existing foreign key constraint
ALTER TABLE marketing_team_assignments
  DROP CONSTRAINT IF EXISTS marketing_team_assignments_card_request_id_fkey CASCADE;

-- STEP 3: Change column type from INTEGER to UUID
ALTER TABLE marketing_team_assignments 
  ALTER COLUMN card_request_id TYPE UUID USING card_request_id::TEXT::UUID;

-- STEP 4: Re-add foreign key constraint
ALTER TABLE marketing_team_assignments
  ADD CONSTRAINT marketing_team_assignments_card_request_id_fkey
    FOREIGN KEY (card_request_id)
    REFERENCES card_requests(id)
    ON DELETE CASCADE;

-- STEP 5: Verify the change
SELECT 
  column_name, 
  data_type, 
  udt_name 
FROM information_schema.columns 
WHERE table_name = 'marketing_team_assignments' 
  AND column_name = 'card_request_id';

SELECT '✅ card_request_id column updated to UUID type!' as status;
