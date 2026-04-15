-- =====================================================
-- CHECK AUTH.USERS TRIGGERS AND FUNCTIONS
-- =====================================================
-- This will show us what's blocking user creation
-- =====================================================

-- Check all triggers on auth.users
SELECT 
    trigger_name,
    event_manipulation,
    action_statement,
    action_timing,
    action_orientation
FROM information_schema.triggers
WHERE event_object_schema = 'auth' 
AND event_object_table = 'users'
ORDER BY trigger_name;

-- Check trigger functions
SELECT 
    n.nspname as schema_name,
    p.proname as function_name,
    pg_get_functiondef(p.oid) as function_definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'auth'
AND p.proname LIKE '%trigger%'
ORDER BY p.proname;

-- Check if RLS is enabled
SELECT 
    schemaname,
    tablename,
    rowsecurity as "RLS Enabled"
FROM pg_tables
WHERE schemaname = 'auth' 
AND tablename = 'users';

-- Check all constraints on auth.users
SELECT
    con.conname AS constraint_name,
    con.contype AS constraint_type,
    CASE 
        WHEN con.contype = 'c' THEN pg_get_constraintdef(con.oid)
        ELSE ''
    END AS constraint_definition
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
WHERE nsp.nspname = 'auth'
AND rel.relname = 'users'
ORDER BY con.conname;
