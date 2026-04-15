-- Aggregated diagnostics for auth.users registration failures
-- Returns one JSON blob per section so run-sql can print everything

SELECT 'auth_triggers' AS section,
       COALESCE(json_agg(row_to_json(t)), '[]'::json) AS data
FROM (
  SELECT 
    trigger_name,
    event_manipulation,
    action_timing,
    action_statement,
    action_orientation
  FROM information_schema.triggers 
  WHERE event_object_schema = 'auth' 
    AND event_object_table = 'users'
  ORDER BY trigger_name
) AS t
UNION ALL
SELECT 'public_routines' AS section,
       COALESCE(json_agg(row_to_json(r)), '[]'::json) AS data
FROM (
  SELECT 
    routine_name,
    routine_type,
    routine_definition
  FROM information_schema.routines 
  WHERE routine_schema = 'public' 
    AND (
      routine_definition LIKE '%auth.users%'
      OR routine_definition LIKE '%profile%'
      OR routine_definition LIKE '%user%'
    )
  ORDER BY routine_name
) AS r
UNION ALL
SELECT 'function_sources' AS section,
       COALESCE(json_agg(row_to_json(p)), '[]'::json) AS data
FROM (
  SELECT 
    proname AS function_name,
    prosrc AS function_body
  FROM pg_proc 
  WHERE prosrc LIKE '%user_profiles%'
     OR prosrc LIKE '%profiles%'
     OR prosrc LIKE '%auth.users%'
  ORDER BY proname
) AS p
UNION ALL
SELECT 'user_profile_foreign_keys' AS section,
       COALESCE(json_agg(row_to_json(fk)), '[]'::json) AS data
FROM (
  SELECT 
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    tc.constraint_type
  FROM information_schema.table_constraints AS tc 
  JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
  JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
  WHERE tc.table_name = 'user_profiles' AND tc.constraint_type = 'FOREIGN KEY'
) AS fk
UNION ALL
SELECT 'rls_policies' AS section,
       COALESCE(json_agg(row_to_json(pol)), '[]'::json) AS data
FROM (
  SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
  FROM pg_policies 
  WHERE tablename = 'user_profiles' OR tablename = 'users'
) AS pol
UNION ALL
SELECT 'pg_trigger_details' AS section,
       COALESCE(json_agg(row_to_json(pgtrg)), '[]'::json) AS data
FROM (
  SELECT 
    tg.tgname AS trigger_name,
    tg.tgenabled AS enabled,
    pg_get_triggerdef(tg.oid) AS trigger_definition,
    ns.nspname AS trigger_schema,
    cls.relname AS table_name
  FROM pg_trigger tg
  JOIN pg_class cls ON tg.tgrelid = cls.oid
  JOIN pg_namespace ns ON cls.relnamespace = ns.oid
  WHERE ns.nspname = 'auth' AND cls.relname = 'users'
  ORDER BY tg.tgname
) AS pgtrg;
