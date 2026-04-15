-- =====================================================
-- PAYMENTS TABLE SCHEMA DIAGNOSTIC
-- Run this in Supabase SQL Editor to see EXACT schema
-- =====================================================

-- Step 1: Show ALL columns in payments table
SELECT 
  '📋 COMPLETE PAYMENTS TABLE SCHEMA' as section,
  column_name,
  data_type,
  character_maximum_length,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'payments'
ORDER BY ordinal_position;

-- Step 2: Check foreign key constraints and their names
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
AND tc.table_name = 'payments';

-- Step 3: Sample data to verify structure
SELECT 
  '📊 SAMPLE PAYMENTS DATA' as section,
  *
FROM payments
ORDER BY created_at DESC
LIMIT 3;

-- Step 4: Count total payments
SELECT 
  '📈 TOTAL PAYMENTS COUNT' as section,
  COUNT(*) as total_payments
FROM payments;
