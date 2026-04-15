-- =====================================================
-- DISABLE RLS ON public.roles
-- =====================================================
-- Drops every policy on public.roles and disables RLS.
-- =====================================================

-- Drop all known policy names lazily with DO block.
DO $$
DECLARE
    policy RECORD;
BEGIN
    FOR policy IN (
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'roles'
    ) LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.roles CASCADE', policy.policyname);
        RAISE NOTICE 'Dropped policy: %', policy.policyname;
    END LOOP;
END$$;

-- Disable RLS enforcement on the table.
ALTER TABLE public.roles DISABLE ROW LEVEL SECURITY;

-- Confirm status.
SELECT
        n.nspname AS schema_name,
        c.relname AS table_name,
        c.relrowsecurity AS rls_enabled,
        c.relforcerowsecurity AS force_rls
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
    AND c.relname = 'roles';
