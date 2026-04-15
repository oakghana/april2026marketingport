-- Check the auth user debug log for latest registration attempts
SELECT 
  id,
  created_at,
  stage,
  user_id,
  email,
  details
FROM public.auth_user_debug_log
ORDER BY created_at DESC
LIMIT 20;
