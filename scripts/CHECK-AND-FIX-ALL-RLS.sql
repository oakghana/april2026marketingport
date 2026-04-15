-- =====================================================
-- COMPREHENSIVE RLS CHECK AND FIX
-- =====================================================
-- This script will check and fix RLS policies that might be blocking user creation
-- =====================================================

-- Step 1: Check all policies on auth.users
SELECT 'AUTH.USERS POLICIES:' as info;
SELECT schemaname, tablename, policyname, permissive, roles, cmd 
FROM pg_policies 
WHERE schemaname = 'auth' AND tablename = 'users';

-- Step 2: Check if RLS is enabled on auth.users (it shouldn't be for service role)
SELECT 'AUTH.USERS RLS STATUS:' as info;
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'auth' AND tablename = 'users';

-- Step 3: Disable RLS on auth.users completely (this is safe - Supabase Auth manages this table)
ALTER TABLE auth.users DISABLE ROW LEVEL SECURITY;

-- Step 4: Drop ALL policies on auth.users again (in case some were recreated)
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE schemaname = 'auth' AND tablename = 'users') 
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON auth.users CASCADE';
        RAISE NOTICE 'Dropped policy: %', r.policyname;
    END LOOP;
END $$;

-- Step 5: Check user_profiles RLS policies that might block profile creation
SELECT 'USER_PROFILES POLICIES:' as info;
SELECT schemaname, tablename, policyname, permissive, roles, cmd 
FROM pg_policies 
WHERE schemaname = 'public' AND tablename = 'user_profiles';

-- Step 6: Ensure service role can always insert into user_profiles
DROP POLICY IF EXISTS "Service role can insert user_profiles" ON public.user_profiles;
CREATE POLICY "Service role can insert user_profiles"
ON public.user_profiles
FOR INSERT
TO service_role
WITH CHECK (true);

-- Step 7: Ensure service role can do everything on user_profiles
DROP POLICY IF EXISTS "Service role full access" ON public.user_profiles;
CREATE POLICY "Service role full access"
ON public.user_profiles
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Step 8: Final verification
SELECT 
    'FINAL CHECK - auth.users' as table_name,
    COUNT(*) as policies_count,
    CASE 
        WHEN COUNT(*) = 0 THEN '✓ GOOD - No policies blocking'
        ELSE '✗ WARNING - Policies still exist'
    END as status
FROM pg_policies 
WHERE schemaname = 'auth' AND tablename = 'users'
UNION ALL
SELECT 
    'RLS Status on auth.users',
    CASE WHEN rowsecurity THEN 1 ELSE 0 END,
    CASE 
        WHEN NOT rowsecurity THEN '✓ GOOD - RLS disabled'
        ELSE '✗ WARNING - RLS enabled (should be disabled)'
    END
FROM pg_tables 
WHERE schemaname = 'auth' AND tablename = 'users';

-- =====================================================
-- EXPECTED OUTPUT:
-- ✓ GOOD - No policies blocking on auth.users
-- ✓ GOOD - RLS disabled on auth.users  
-- Service role policies created on user_profiles
-- =====================================================
