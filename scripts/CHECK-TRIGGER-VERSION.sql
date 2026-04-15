-- Check if the trigger function includes the new logging calls
SELECT 
  proname as function_name,
  CASE 
    WHEN prosrc LIKE '%log_auth_user_debug%' THEN 'instrumented'
    WHEN prosrc LIKE '%public.roles%' THEN 'schema_qualified'
    ELSE 'old_version'
  END as version_type,
  LENGTH(prosrc) as body_length
FROM pg_proc 
WHERE proname = 'create_profile_for_user'
  AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public');
