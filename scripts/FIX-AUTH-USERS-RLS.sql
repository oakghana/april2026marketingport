-- =====================================================
-- FIX: Check and Remove RLS Policies on auth.users
-- =====================================================
-- This script fixes the registration error:
-- "Database configuration error. Please contact administrator 
--  to check RLS policies on auth.users table."
--
-- PROBLEM: RLS policies on auth.users are blocking user creation
-- SOLUTION: View and drop the problematic policies
-- =====================================================

-- Step 1: Check if RLS is enabled on auth.users
-- (This is just informational - we can't disable it directly)
SELECT 
  schemaname,
  tablename,
  rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE schemaname = 'auth' 
AND tablename = 'users';

-- Step 2: List all policies on auth.users (these are the problem!)
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd as "Command (SELECT/INSERT/UPDATE/DELETE)"
FROM pg_policies 
WHERE schemaname = 'auth' 
AND tablename = 'users'
ORDER BY policyname;

-- =====================================================
-- STEP 3: DROP THE POLICIES (run after reviewing above)
-- =====================================================
-- Copy the policy names from above and drop them individually
-- Example:
-- DROP POLICY IF EXISTS "policy_name_here" ON auth.users;

-- Common policy names that might exist:
DROP POLICY IF EXISTS "Allow profile creation during registration" ON auth.users;
DROP POLICY IF EXISTS "Users can view own data" ON auth.users;
DROP POLICY IF EXISTS "Users can update own data" ON auth.users;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON auth.users;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON auth.users;

-- Step 4: Verify all policies are removed
SELECT 
  COUNT(*) as "Remaining Policies (should be 0)"
FROM pg_policies 
WHERE schemaname = 'auth' 
AND tablename = 'users';

-- =====================================================
-- IMPORTANT NOTES:
-- =====================================================
-- 1. auth.users is managed by Supabase - DO NOT add RLS policies
-- 2. We can drop policies but cannot disable RLS itself
-- 3. After dropping all policies, registration should work
-- 4. Supabase Auth handles security internally
-- =====================================================
