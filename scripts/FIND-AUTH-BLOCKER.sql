-- =====================================================
-- CHECK FOR DATABASE BLOCKERS ON AUTH.USERS
-- =====================================================
-- This will find what's actually blocking user creation
-- =====================================================

-- 1. Check for triggers that might be blocking inserts
SELECT 'TRIGGERS ON AUTH.USERS:' as info;
SELECT 
    tgname as trigger_name,
    tgtype as trigger_type,
    tgenabled as enabled,
    CASE 
        WHEN tgenabled = 'O' THEN '✅ ENABLED'
        WHEN tgenabled = 'D' THEN '❌ DISABLED'
        ELSE concat('⚠️ ', tgenabled)
    END as status
FROM pg_trigger
WHERE tgrelid = 'auth.users'::regclass
  AND tgisinternal = false;

-- 2. Check for check constraints
SELECT 'CHECK CONSTRAINTS:' as info;
SELECT 
    conname as constraint_name,
    pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conrelid = 'auth.users'::regclass
  AND contype = 'c';

-- 3. Check current user's permissions
SELECT 'YOUR PERMISSIONS:' as info;
SELECT current_user as user_name,
       has_table_privilege('auth.users', 'INSERT') as can_insert,
       has_table_privilege('auth.users', 'SELECT') as can_select;

-- 4. Check if there are any blocking locks
SELECT 'CURRENT LOCKS ON AUTH.USERS:' as info;
SELECT 
    locktype,
    mode,
    granted,
    pid
FROM pg_locks
WHERE relation = 'auth.users'::regclass;

-- 5. Try to check auth.users RLS status (read-only check)
SELECT 'RLS STATUS (READ-ONLY):' as info;
SELECT 
    schemaname,
    tablename,
    CASE 
        WHEN rowsecurity THEN '⚠️ RLS IS ENABLED - This blocks inserts!'
        ELSE '✅ RLS is disabled'
    END as status
FROM pg_tables
WHERE schemaname = 'auth' AND tablename = 'users';

-- 6. List all functions/procedures that might be affecting auth.users
SELECT 'FUNCTIONS RELATED TO AUTH.USERS:' as info;
SELECT 
    p.proname as function_name,
    pg_get_functiondef(p.oid) as definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'auth'
  AND p.proname LIKE '%user%'
LIMIT 5;

-- =====================================================
-- CRITICAL FINDING
-- =====================================================
SELECT '===========================================' as separator;
SELECT 'If RLS is ENABLED above, that is the problem!' as finding;
SELECT 'You need to contact Supabase Support to disable it.' as solution;
SELECT '===========================================' as separator;

-- =====================================================
-- WORKAROUND: Try creating user directly in SQL
-- =====================================================
SELECT 'Attempting direct SQL insert test...' as test;

-- This will fail if RLS is blocking, but will show us the exact error
DO $$
BEGIN
    -- Try to insert a test user (will rollback, just testing)
    BEGIN
        INSERT INTO auth.users (
            instance_id,
            id,
            aud,
            role,
            email,
            encrypted_password,
            email_confirmed_at,
            created_at,
            updated_at
        ) VALUES (
            '00000000-0000-0000-0000-000000000000',
            gen_random_uuid(),
            'authenticated',
            'authenticated',
            'test@example.com',
            crypt('test123', gen_salt('bf')),
            now(),
            now(),
            now()
        );
        
        RAISE EXCEPTION 'Test insert succeeded - rolling back';
    EXCEPTION 
        WHEN others THEN
            RAISE NOTICE 'Insert failed with error: %', SQLERRM;
            RAISE NOTICE 'Error code: %', SQLSTATE;
    END;
END $$;
