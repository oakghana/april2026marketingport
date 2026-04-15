-- Check for auth trigger that auto-creates profiles
SELECT 
    t.tgname AS trigger_name,
    t.tgenabled AS is_enabled,
    p.proname AS function_name
FROM pg_trigger t
JOIN pg_proc p ON t.tgfoid = p.oid
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_namespace n ON c.relnamespace = n.oid
WHERE n.nspname = 'auth' 
  AND c.relname = 'users'
ORDER BY t.tgname;

-- Check the function definition
SELECT 
    proname AS function_name,
    prosrc AS function_code
FROM pg_proc
WHERE proname LIKE '%profile%'
  AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
LIMIT 5;
