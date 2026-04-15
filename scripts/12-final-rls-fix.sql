-- ============================================================================
-- FINAL RLS FIX - Completely resolve infinite recursion
-- ============================================================================
-- This script completely removes all RLS policies and creates simple,
-- non-recursive policies that will work without infinite recursion issues.
-- ============================================================================

-- Step 1: Disable RLS temporarily to allow cleanup
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE roles DISABLE ROW LEVEL SECURITY;
ALTER TABLE departments DISABLE ROW LEVEL SECURITY;
ALTER TABLE locations DISABLE ROW LEVEL SECURITY;

-- Step 2: Drop ALL existing policies (this will not error if they don't exist)
DO $$ 
DECLARE
    r RECORD;
BEGIN
    -- Drop all policies on user_profiles
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'user_profiles') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON user_profiles';
    END LOOP;
    
    -- Drop all policies on roles
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'roles') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON roles';
    END LOOP;
    
    -- Drop all policies on departments
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'departments') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON departments';
    END LOOP;
    
    -- Drop all policies on locations
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'locations') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON locations';
    END LOOP;
END $$;

-- Step 3: Re-enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;

-- Step 4: Create simple, non-recursive policies

-- ============================================================================
-- USER_PROFILES POLICIES (NO RECURSION)
-- ============================================================================

-- Allow all authenticated users to read all profiles
-- This is simple and doesn't cause recursion
CREATE POLICY "authenticated_users_read_all_profiles" 
ON user_profiles FOR SELECT 
TO authenticated 
USING (true);

-- Allow users to update their own profile
CREATE POLICY "users_update_own_profile" 
ON user_profiles FOR UPDATE 
TO authenticated 
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Allow service_role to do everything (for admin operations via API)
CREATE POLICY "service_role_all_access" 
ON user_profiles FOR ALL 
TO service_role 
USING (true)
WITH CHECK (true);

-- ============================================================================
-- ROLES POLICIES
-- ============================================================================

-- Allow all authenticated users to read roles
CREATE POLICY "authenticated_read_roles" 
ON roles FOR SELECT 
TO authenticated 
USING (true);

-- Allow anonymous users to read roles (for registration)
CREATE POLICY "anon_read_roles" 
ON roles FOR SELECT 
TO anon 
USING (true);

-- ============================================================================
-- DEPARTMENTS POLICIES
-- ============================================================================

-- Allow all authenticated users to read departments
CREATE POLICY "authenticated_read_departments" 
ON departments FOR SELECT 
TO authenticated 
USING (true);

-- Allow anonymous users to read departments (for registration)
CREATE POLICY "anon_read_departments" 
ON departments FOR SELECT 
TO anon 
USING (true);

-- ============================================================================
-- LOCATIONS POLICIES
-- ============================================================================

-- Allow all authenticated users to read locations
CREATE POLICY "authenticated_read_locations" 
ON locations FOR SELECT 
TO authenticated 
USING (true);

-- Allow anonymous users to read locations (for registration)
CREATE POLICY "anon_read_locations" 
ON locations FOR SELECT 
TO anon 
USING (true);

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Verify policies were created
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies 
WHERE tablename IN ('user_profiles', 'roles', 'departments', 'locations')
ORDER BY tablename, policyname;
