-- Check the other functions that reference roles
SELECT 
  n.nspname as schema_name,
  p.proname as function_name,
  pg_get_functiondef(p.oid) as definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE (p.proname = 'get_user_role_permissions' OR p.proname = 'handle_new_user')
AND n.nspname = 'public';
