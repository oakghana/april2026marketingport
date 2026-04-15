-- =====================================================
-- DIAGNOSTIC: Check RLS Status on Auth Tables
-- =====================================================
-- Run this in Supabase SQL Editor to diagnose registration issues
-- =====================================================

-- Check if RLS is enabled on auth.users table
SELECT 
  schemaname,
  tablename,
  rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE schemaname = 'auth' 
AND tablename = 'users';

-- If RLS Enabled = true, this is blocking registration!
-- Solution: Disable RLS on auth.users (it's managed by Supabase Auth)

-- Check RLS policies on auth.users (if any exist, they need to be removed)
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE schemaname = 'auth' 
AND tablename = 'users';

-- =====================================================
-- FIX: Disable RLS on auth.users (if enabled)
-- =====================================================
-- ONLY RUN THIS IF THE ABOVE QUERY SHOWS RLS Enabled = true

-- ALTER TABLE auth.users DISABLE ROW LEVEL SECURITY;

-- DROP any policies that were created on auth.users
-- (Uncomment and run if policies exist)
-- DO $$
-- DECLARE
--   pol RECORD;
-- BEGIN
--   FOR pol IN 
--     SELECT policyname 
--     FROM pg_policies 
--     WHERE schemaname = 'auth' 
--     AND tablename = 'users'
--   LOOP
--     EXECUTE format('DROP POLICY IF EXISTS %I ON auth.users', pol.policyname);
--   END LOOP;
-- END $$;

-- =====================================================
-- VERIFICATION
-- =====================================================
-- Run this to confirm RLS is disabled
SELECT 
  schemaname,
  tablename,
  rowsecurity as "RLS Should Be FALSE"
FROM pg_tables 
WHERE schemaname = 'auth' 
AND tablename = 'users';
