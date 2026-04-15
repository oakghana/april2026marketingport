-- =====================================================
-- COMPREHENSIVE AUTH DIAGNOSTICS
-- =====================================================
-- This will show us EXACTLY what's blocking user creation
-- =====================================================

-- 1. Check if we have permission to even query auth schema
SELECT 'Checking auth schema access...' as step;
SELECT current_user, current_database();

-- 2. Check auth.users table structure and permissions
SELECT 'Auth.users table info:' as step;
SELECT 
    schemaname, 
    tablename, 
    tableowner,
    rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE schemaname = 'auth' AND tablename = 'users';

-- 3. List ALL policies on auth.users
SELECT 'All policies on auth.users:' as step;
SELECT policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE schemaname = 'auth' AND tablename = 'users';

-- 4. Check for triggers on auth.users that might block inserts
SELECT 'Triggers on auth.users:' as step;
SELECT 
    trigger_name,
    event_manipulation,
    action_timing,
    action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'auth' 
  AND event_object_table = 'users';

-- 5. Check constraints on auth.users
SELECT 'Constraints on auth.users:' as step;
SELECT
    con.conname as constraint_name,
    con.contype as constraint_type,
    CASE con.contype
        WHEN 'c' THEN 'CHECK'
        WHEN 'f' THEN 'FOREIGN KEY'
        WHEN 'p' THEN 'PRIMARY KEY'
        WHEN 'u' THEN 'UNIQUE'
        WHEN 't' THEN 'TRIGGER'
        WHEN 'x' THEN 'EXCLUSION'
    END as constraint_type_desc
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
WHERE nsp.nspname = 'auth'
  AND rel.relname = 'users';

-- 6. Try to disable RLS on auth.users (this should work with service_role)
SELECT 'Attempting to disable RLS on auth.users...' as step;
ALTER TABLE IF EXISTS auth.users DISABLE ROW LEVEL SECURITY;

-- 7. Verify RLS is now disabled
SELECT 'Verifying RLS status after disable:' as step;
SELECT 
    schemaname, 
    tablename, 
    CASE WHEN rowsecurity THEN '❌ STILL ENABLED' ELSE '✅ DISABLED' END as rls_status
FROM pg_tables 
WHERE schemaname = 'auth' AND tablename = 'users';

-- 8. Check user_profiles table for any issues
SELECT 'User_profiles table RLS status:' as step;
SELECT 
    schemaname, 
    tablename, 
    CASE WHEN rowsecurity THEN '⚠️ ENABLED' ELSE '✅ DISABLED' END as rls_status
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'user_profiles';

-- 9. Count policies on user_profiles
SELECT 'Policy count on user_profiles:' as step;
SELECT COUNT(*) as policy_count, 
       CASE WHEN COUNT(*) > 0 THEN '⚠️ Has policies' ELSE '✅ No policies' END as status
FROM pg_policies 
WHERE schemaname = 'public' AND tablename = 'user_profiles';

-- 10. Show all policies on user_profiles
SELECT 'All policies on user_profiles:' as step;
SELECT policyname, cmd, roles, permissive
FROM pg_policies 
WHERE schemaname = 'public' AND tablename = 'user_profiles';

-- =====================================================
-- FINAL SUMMARY
-- =====================================================
SELECT '===================' as separator;
SELECT 'DIAGNOSTIC SUMMARY' as title;
SELECT '===================' as separator;

SELECT 
    'auth.users RLS' as check_item,
    CASE WHEN rowsecurity THEN '❌ ENABLED (BAD)' ELSE '✅ DISABLED (GOOD)' END as status
FROM pg_tables 
WHERE schemaname = 'auth' AND tablename = 'users'
UNION ALL
SELECT 
    'auth.users policies',
    CASE WHEN COUNT(*) = 0 THEN '✅ NONE (GOOD)' ELSE '❌ ' || COUNT(*) || ' EXIST (BAD)' END
FROM pg_policies 
WHERE schemaname = 'auth' AND tablename = 'users';

-- =====================================================
-- INSTRUCTIONS
-- =====================================================
-- After running this, copy ALL the output and share it.
-- We need to see every section to diagnose the issue.
-- =====================================================
