-- Check if our fixed function is in place
SELECT pg_get_functiondef(oid) as function_def
FROM pg_proc 
WHERE proname = 'create_profile_for_auth_user' 
AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public');
