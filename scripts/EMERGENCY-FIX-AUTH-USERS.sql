-- =====================================================
-- EMERGENCY FIX: Remove ALL policies from auth.users
-- =====================================================
-- Run this immediately to fix registration
-- =====================================================

-- Drop all known policy patterns that might exist
DROP POLICY IF EXISTS "Allow profile creation during registration" ON auth.users CASCADE;
DROP POLICY IF EXISTS "Users can view own data" ON auth.users CASCADE;
DROP POLICY IF EXISTS "Users can update own data" ON auth.users CASCADE;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON auth.users CASCADE;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON auth.users CASCADE;
DROP POLICY IF EXISTS "Enable insert for service role" ON auth.users CASCADE;
DROP POLICY IF EXISTS "Enable insert for anon users only" ON auth.users CASCADE;
DROP POLICY IF EXISTS "Allow user registration" ON auth.users CASCADE;
DROP POLICY IF EXISTS "Allow authenticated users" ON auth.users CASCADE;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON auth.users CASCADE;
DROP POLICY IF EXISTS "Users can insert their own profile" ON auth.users CASCADE;
DROP POLICY IF EXISTS "Users can update own profile" ON auth.users CASCADE;

-- Try to drop any remaining policies dynamically
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE schemaname = 'auth' AND tablename = 'users') 
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON auth.users CASCADE';
        RAISE NOTICE 'Dropped policy: %', r.policyname;
    END LOOP;
END $$;

-- Verify no policies remain
SELECT 
    COUNT(*) as "Policies Remaining (MUST be 0)",
    CASE 
        WHEN COUNT(*) = 0 THEN '✓ SUCCESS - Registration should now work!'
        ELSE '✗ FAILED - Policies still exist, contact Supabase support'
    END as "Status"
FROM pg_policies 
WHERE schemaname = 'auth' AND tablename = 'users';

-- =====================================================
-- SUCCESS MESSAGE
-- =====================================================
-- If the above shows 0 policies, go test registration immediately!
-- The error "Database configuration error" should be gone.
-- =====================================================
