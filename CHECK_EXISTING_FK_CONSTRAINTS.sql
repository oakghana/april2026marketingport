-- =====================================================
-- Check Existing Foreign Key Constraints (SAFE - READ ONLY)
-- =====================================================
-- Run this first to see what FK constraints already exist
-- This is 100% safe and won't modify anything

-- Check foreign key constraints on communications table
SELECT 
  conname AS constraint_name,
  conrelid::regclass AS table_name,
  confrelid::regclass AS foreign_table,
  a.attname AS column_name,
  af.attname AS foreign_column_name
FROM pg_constraint c
JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
JOIN pg_attribute af ON af.attnum = ANY(c.confkey) AND af.attrelid = c.confrelid
WHERE c.conrelid = 'public.communications'::regclass
  AND c.contype = 'f'
ORDER BY conname;

-- Check foreign key constraints on marketing_campaigns table
SELECT 
  conname AS constraint_name,
  conrelid::regclass AS table_name,
  confrelid::regclass AS foreign_table,
  a.attname AS column_name,
  af.attname AS foreign_column_name
FROM pg_constraint c
JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
JOIN pg_attribute af ON af.attnum = ANY(c.confkey) AND af.attrelid = c.confrelid
WHERE c.conrelid = 'public.marketing_campaigns'::regclass
  AND c.contype = 'f'
ORDER BY conname;

-- Also check if user_profiles view exists
SELECT 
  schemaname,
  viewname,
  viewowner
FROM pg_views 
WHERE schemaname = 'public' 
  AND viewname = 'user_profiles';

-- Check if profiles table has the columns we need
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'profiles'
  AND column_name IN ('first_name', 'last_name', 'full_name', 'role_id')
ORDER BY column_name;
