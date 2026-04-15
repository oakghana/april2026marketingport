-- =====================================================
-- FIX: Change pest_request_id from INTEGER to UUID
-- =====================================================
-- Problem: pest_requests.id is UUID but marketing_team_assignments.pest_request_id is INTEGER
-- Solution: Change pest_request_id to UUID type to match
-- =====================================================

-- Step 1: Drop the check constraint temporarily
ALTER TABLE marketing_team_assignments 
  DROP CONSTRAINT IF EXISTS marketing_team_assignments_single_request_check;

-- Step 2: Drop existing foreign key if any
ALTER TABLE marketing_team_assignments 
  DROP CONSTRAINT IF EXISTS marketing_team_assignments_pest_request_id_fkey;

-- Step 3: Drop the generated request_id column (depends on pest_request_id)
ALTER TABLE marketing_team_assignments 
  DROP COLUMN IF EXISTS request_id CASCADE;

-- Step 3.5: Clear any existing pest assignment data (integer IDs can't be converted to UUID)
-- This is necessary because pest_requests uses UUID but old assignments have integer IDs
DELETE FROM marketing_team_assignments WHERE pest_request_id IS NOT NULL;

-- Step 4: Change pest_request_id from INTEGER to UUID
ALTER TABLE marketing_team_assignments 
  ALTER COLUMN pest_request_id TYPE UUID USING NULL;

-- Step 5: Re-add the foreign key constraint
ALTER TABLE marketing_team_assignments 
  ADD CONSTRAINT marketing_team_assignments_pest_request_id_fkey 
  FOREIGN KEY (pest_request_id) 
  REFERENCES pest_requests(id) 
  ON DELETE CASCADE;

-- Step 6: Recreate the request_id generated column
ALTER TABLE marketing_team_assignments 
  ADD COLUMN request_id TEXT GENERATED ALWAYS AS (
    COALESCE(
      pest_request_id::text,
      meeting_request_id::text,
      card_request_id::text,
      ''
    )
  ) STORED;

-- Step 7: Recreate the single request check constraint
ALTER TABLE marketing_team_assignments 
  ADD CONSTRAINT marketing_team_assignments_single_request_check 
  CHECK (
    (pest_request_id IS NOT NULL AND meeting_request_id IS NULL AND card_request_id IS NULL) OR
    (pest_request_id IS NULL AND meeting_request_id IS NOT NULL AND card_request_id IS NULL) OR
    (pest_request_id IS NULL AND meeting_request_id IS NULL AND card_request_id IS NOT NULL)
  );

-- Verification
SELECT '✅ pest_request_id type changed to UUID!' as status;

-- Show the updated column type
SELECT 
    column_name,
    data_type,
    udt_name,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'marketing_team_assignments'
  AND column_name = 'pest_request_id';

-- Show foreign key constraint
SELECT 
    con.conname as constraint_name,
    pg_get_constraintdef(con.oid) as definition
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
WHERE rel.relname = 'marketing_team_assignments'
  AND con.conname LIKE '%pest_request%';
