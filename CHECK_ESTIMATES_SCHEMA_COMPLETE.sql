-- =====================================================
-- COMPLETE ESTIMATES TABLE SCHEMA DIAGNOSTIC
-- Run this in Supabase SQL Editor to see EXACT schema
-- =====================================================

-- Step 1: Show ALL columns in estimates_table with their exact types
SELECT 
  '📋 COMPLETE ESTIMATES_TABLE SCHEMA' as section,
  column_name,
  data_type,
  character_maximum_length,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'estimates_table'
ORDER BY ordinal_position;

-- Step 2: Check which columns actually exist vs what code expects
SELECT 
  '🔍 COLUMN EXISTENCE CHECK' as section,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'estimate_number') THEN '✅' ELSE '❌' END as estimate_number,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'jcr_number') THEN '✅' ELSE '❌' END as jcr_number,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'pest_request_id') THEN '✅' ELSE '❌' END as pest_request_id,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'location_id') THEN '✅' ELSE '❌' END as location_id,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'discount_percentage') THEN '✅' ELSE '❌' END as discount_percentage,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'commission_percentage') THEN '✅' ELSE '❌' END as commission_percentage,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'total_amount') THEN '✅' ELSE '❌' END as total_amount,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'subtotal') THEN '✅' ELSE '❌' END as subtotal,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'discount_amount') THEN '✅' ELSE '❌' END as discount_amount,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'commission_amount') THEN '✅' ELSE '❌' END as commission_amount,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'chemicals_used') THEN '✅' ELSE '❌' END as chemicals_used,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'invoice_generated') THEN '✅' ELSE '❌' END as invoice_generated,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'status') THEN '✅' ELSE '❌' END as status,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'approval_required_by') THEN '✅' ELSE '❌' END as approval_required_by,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'prepared_by') THEN '✅' ELSE '❌' END as prepared_by,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'is_self_assigned') THEN '✅' ELSE '❌' END as is_self_assigned,
  CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'target_accounts_type') THEN '✅' ELSE '❌' END as target_accounts_type;

-- Step 3: Check data types that might cause issues
SELECT 
  '⚠️ DATA TYPE VERIFICATION' as section,
  column_name,
  data_type,
  udt_name,
  character_maximum_length,
  numeric_precision,
  numeric_scale
FROM information_schema.columns
WHERE table_name = 'estimates_table'
AND column_name IN (
  'pest_request_id', 'location_id', 'estimate_number', 
  'jcr_number', 'status', 'approval_required_by', 'target_accounts_type'
)
ORDER BY column_name;

-- Step 4: Check foreign key constraints
SELECT 
  '🔗 FOREIGN KEY CONSTRAINTS' as section,
  tc.constraint_name,
  tc.table_name,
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

-- Step 5: Sample existing data to see what's actually stored
SELECT 
  '📊 SAMPLE EXISTING ESTIMATES (STRUCTURE CHECK)' as section,
  id,
  estimate_number,
  LENGTH(estimate_number) as est_num_length,
  jcr_number,
  LENGTH(jcr_number) as jcr_length,
  pest_request_id,
  pg_typeof(pest_request_id) as pest_request_id_type,
  location_id,
  pg_typeof(location_id) as location_id_type,
  status,
  LENGTH(status) as status_length,
  prepared_by,
  pg_typeof(prepared_by) as prepared_by_type,
  created_at
FROM estimates_table
ORDER BY created_at DESC
LIMIT 5;

-- Step 6: Check if columns are nullable or have defaults
SELECT 
  '🎯 NULLABLE & DEFAULT VALUES' as section,
  column_name,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'estimates_table'
AND column_name IN (
  'estimate_number', 'jcr_number', 'pest_request_id', 'location_id',
  'discount_percentage', 'commission_percentage', 'total_amount', 'subtotal',
  'chemicals_used', 'invoice_generated', 'status', 'prepared_by',
  'approval_required_by', 'is_self_assigned', 'target_accounts_type'
)
ORDER BY column_name;

-- Step 7: Verify pest_requests table ID type (UUID vs INTEGER)
SELECT 
  '🔍 PEST_REQUESTS TABLE ID TYPE' as section,
  column_name,
  data_type,
  udt_name
FROM information_schema.columns
WHERE table_name = 'pest_requests'
AND column_name = 'id';

-- Step 8: Verify locations table ID type
SELECT 
  '🔍 LOCATIONS TABLE ID TYPE' as section,
  column_name,
  data_type,
  udt_name
FROM information_schema.columns
WHERE table_name = 'locations'
AND column_name = 'id';

-- =====================================================
-- SUMMARY AND RECOMMENDATIONS
-- =====================================================
SELECT 
  '✅ DIAGNOSTIC COMPLETE' as result,
  'Check all sections above to verify schema matches code expectations' as instruction,
  'Look for mismatches between UUID and INTEGER types' as warning_1,
  'Verify VARCHAR length limits for estimate_number and status' as warning_2;
