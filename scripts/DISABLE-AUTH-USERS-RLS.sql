-- =====================================================
-- DISABLE RLS ON auth.users COMPLETELY
-- =====================================================
-- This removes all policies AND disables RLS enforcement
-- =====================================================

-- First, drop all policies (in case any were re-created)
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

-- Disable RLS on the auth.users table entirely
ALTER TABLE auth.users DISABLE ROW LEVEL SECURITY;

-- Verify RLS is disabled
SELECT 
    schemaname,
    tablename,
    rowsecurity as "RLS Enabled",
    CASE 
        WHEN rowsecurity = false THEN '✓ SUCCESS - RLS is DISABLED'
        ELSE '✗ FAILED - RLS still enabled'
    END as "Status"
FROM pg_tables 
WHERE schemaname = 'auth' AND tablename = 'users';

-- Also verify no policies remain
SELECT 
    COUNT(*) as "Policies Remaining",
    CASE 
        WHEN COUNT(*) = 0 THEN '✓ No policies'
        ELSE '✗ Policies still exist'
    END as "Policy Status"
FROM pg_policies 
WHERE schemaname = 'auth' AND tablename = 'users';

-- =====================================================
-- DONE!
-- =====================================================
-- RLS should now be completely disabled on auth.users
-- Try registration again
-- =====================================================
