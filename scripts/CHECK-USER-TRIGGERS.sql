-- Comprehensive check of all auth.users triggers and their status
SELECT 
    t.tgname as trigger_name,
    p.proname as function_name,
    t.tgenabled as enabled_status,
    n.nspname as function_schema,
    CASE 
        WHEN t.tgenabled = 'O' THEN 'ENABLED'
        WHEN t.tgenabled = 'D' THEN 'DISABLED'
        WHEN t.tgenabled = 'R' THEN 'REPLICA ONLY'
        WHEN t.tgenabled = 'A' THEN 'ALWAYS'
        ELSE 'UNKNOWN'
    END as status_description
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_namespace ns ON c.relnamespace = ns.oid
JOIN pg_proc p ON t.tgfoid = p.oid
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE ns.nspname = 'auth' 
AND c.relname = 'users'
AND t.tgname NOT LIKE 'RI_ConstraintTrigger%'  -- Exclude FK constraint triggers
ORDER BY t.tgname;
