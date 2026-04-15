-- Check if required tables have data for the trigger function
SELECT 'roles' as table_name, COUNT(*) as row_count FROM public.roles
UNION ALL
SELECT 'departments', COUNT(*) FROM public.departments  
UNION ALL
SELECT 'locations', COUNT(*) FROM public.locations;
