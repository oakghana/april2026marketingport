WITH function_defs AS (
  SELECT
    n.nspname AS schema_name,
    p.proname AS function_name,
    pg_get_functiondef(p.oid) AS definition
  FROM pg_proc p
  JOIN pg_namespace n ON p.pronamespace = n.oid
  WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
    AND p.prokind = 'f'
)
SELECT
  schema_name,
  function_name
FROM function_defs
WHERE definition ILIKE '%roles%'
ORDER BY schema_name, function_name;
