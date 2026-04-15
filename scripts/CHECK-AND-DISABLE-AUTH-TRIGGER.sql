-- Find and disable the auth trigger that auto-creates profiles
-- This trigger is causing duplicate profile creations

-- Step 1: List all triggers on auth.users
SELECT 
    t.tgname AS trigger_name,
    CASE t.tgenabled
        WHEN 'O' THEN 'ENABLED'
        WHEN 'D' THEN 'DISABLED'
        ELSE 'UNKNOWN'
    END AS status,
    p.proname AS function_name
FROM pg_trigger t
JOIN pg_proc p ON t.tgfoid = p.oid
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_namespace n ON c.relnamespace = n.oid
WHERE n.nspname = 'auth' 
  AND c.relname = 'users';

-- Step 2: Disable the trigger (run this if you see a trigger above)
-- ALTER TABLE auth.users DISABLE TRIGGER on_auth_user_created;

-- Step 3: Verify it's disabled
SELECT 
    t.tgname,
    CASE t.tgenabled
        WHEN 'O' THEN '❌ STILL ENABLED - Run ALTER TABLE command'
        WHEN 'D' THEN '✅ DISABLED'
    END AS status
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_namespace n ON c.relnamespace = n.oid
WHERE n.nspname = 'auth' 
  AND c.relname = 'users';
