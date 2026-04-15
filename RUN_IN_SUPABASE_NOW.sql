-- =====================================================
-- EXECUTE THESE SQL COMMANDS IN ORDER
-- Copy and paste into Supabase SQL Editor
-- =====================================================

-- =====================================================
-- STEP 1: CHECK CURRENT SCHEMA
-- =====================================================
-- This shows what columns currently exist
SELECT 
  column_name,
  data_type,
  character_maximum_length,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'estimates_table'
ORDER BY ordinal_position;

-- =====================================================
-- STEP 2: CHECK FOR MISSING COLUMNS
-- =====================================================
SELECT 
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'chemicals_used') 
    THEN '✅ chemicals_used EXISTS' 
    ELSE '❌ chemicals_used MISSING - Run FIX_ESTIMATE_SCHEMA_ERRORS.sql' 
  END as chemicals_used_check,
  
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'ready_for_accounts') 
    THEN '✅ ready_for_accounts EXISTS' 
    ELSE '⚠️ ready_for_accounts MISSING (optional)' 
  END as ready_for_accounts_check,
  
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'approval_required_by') 
    THEN '⚠️ approval_required_by EXISTS (was removed from code)' 
    ELSE '✅ approval_required_by CORRECTLY ABSENT' 
  END as approval_required_by_check,
  
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'is_self_assigned') 
    THEN '⚠️ is_self_assigned EXISTS (was removed from code)' 
    ELSE '✅ is_self_assigned CORRECTLY ABSENT' 
  END as is_self_assigned_check,
  
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'target_accounts_type') 
    THEN '⚠️ target_accounts_type EXISTS (was removed from code)' 
    ELSE '✅ target_accounts_type CORRECTLY ABSENT' 
  END as target_accounts_type_check;

-- =====================================================
-- STEP 3: IF chemicals_used IS MISSING, ADD IT
-- =====================================================
-- Only run if Step 2 shows chemicals_used is MISSING

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'estimates_table' AND column_name = 'chemicals_used'
  ) THEN
    ALTER TABLE estimates_table ADD COLUMN chemicals_used JSONB DEFAULT '[]'::jsonb;
    RAISE NOTICE '✅ Added chemicals_used column (JSONB)';
  ELSE
    RAISE NOTICE '✅ chemicals_used already exists';
  END IF;
END $$;

-- =====================================================
-- STEP 4: OPTIONAL - ADD ready_for_accounts
-- =====================================================
-- Useful for tracking which estimates are ready for accounts

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'estimates_table' AND column_name = 'ready_for_accounts'
  ) THEN
    ALTER TABLE estimates_table ADD COLUMN ready_for_accounts BOOLEAN DEFAULT FALSE;
    RAISE NOTICE '✅ Added ready_for_accounts column';
  ELSE
    RAISE NOTICE '✅ ready_for_accounts already exists';
  END IF;
END $$;

-- =====================================================
-- STEP 5: VERIFY DATA TYPES MATCH CODE EXPECTATIONS
-- =====================================================
SELECT 
  column_name,
  data_type,
  udt_name,
  CASE 
    WHEN column_name = 'pest_request_id' AND data_type = 'uuid' THEN '✅ Correct (UUID)'
    WHEN column_name = 'pest_request_id' AND data_type != 'uuid' THEN '❌ Wrong type (should be UUID)'
    WHEN column_name = 'location_id' AND data_type IN ('uuid', 'integer') THEN '✅ Correct'
    WHEN column_name = 'estimate_number' AND character_maximum_length >= 20 THEN '✅ Sufficient length'
    WHEN column_name = 'estimate_number' AND character_maximum_length < 20 THEN '❌ Too short'
    WHEN column_name = 'status' AND character_maximum_length >= 20 THEN '✅ Sufficient length'
    WHEN column_name = 'chemicals_used' AND data_type = 'jsonb' THEN '✅ Correct (JSONB)'
    ELSE '✅ OK'
  END as validation_status
FROM information_schema.columns
WHERE table_name = 'estimates_table'
AND column_name IN (
  'pest_request_id', 'location_id', 'estimate_number', 
  'status', 'chemicals_used', 'prepared_by'
)
ORDER BY column_name;

-- =====================================================
-- STEP 6: CHECK FOREIGN KEY CONSTRAINTS
-- =====================================================
SELECT 
  tc.constraint_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.table_name = 'estimates_table';

-- =====================================================
-- STEP 7: RELOAD SCHEMA CACHE (CRITICAL!)
-- =====================================================
-- Must run this after ANY schema changes
NOTIFY pgrst, 'reload schema';

-- =====================================================
-- STEP 8: TEST QUERY - Try selecting estimates
-- =====================================================
SELECT 
  id,
  estimate_number,
  status,
  total_amount,
  created_at
FROM estimates_table
ORDER BY created_at DESC
LIMIT 5;

-- =====================================================
-- VERIFICATION COMPLETE
-- =====================================================
SELECT 
  '✅ VERIFICATION COMPLETE' as status,
  'If all checks pass, try creating an estimate in the app' as next_step,
  'Check browser console for any remaining errors' as debug_tip;
