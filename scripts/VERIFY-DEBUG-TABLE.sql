-- Check if auth_user_debug_log table exists
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'auth_user_debug_log'
) AS table_exists;

-- If it exists, count rows
SELECT COUNT(*) as row_count
FROM public.auth_user_debug_log;
