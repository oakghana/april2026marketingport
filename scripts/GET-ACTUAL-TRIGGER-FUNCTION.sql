-- Get the actual function being called by the trigger
SELECT pg_get_functiondef(oid) as function_def
FROM pg_proc 
WHERE proname = 'create_profile_for_user' 
AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public');
