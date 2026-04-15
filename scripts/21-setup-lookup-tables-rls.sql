-- ============================================================================
-- LOOKUP TABLES RLS POLICIES
-- ============================================================================
-- This script sets up comprehensive RLS policies for all lookup tables
-- to allow admins to perform CRUD operations while allowing all authenticated
-- users to read the data.
-- ============================================================================

-- Step 1: Enable RLS on all lookup tables (if not already enabled)
ALTER TABLE chemicals ENABLE ROW LEVEL SECURITY;
ALTER TABLE ranks ENABLE ROW LEVEL SECURITY;
ALTER TABLE pest_service_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;

-- Step 2: Drop existing policies for lookup tables to avoid conflicts
DO $$ 
DECLARE
    r RECORD;
BEGIN
    -- Drop all policies on chemicals
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'chemicals') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON chemicals';
    END LOOP;
    
    -- Drop all policies on ranks
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'ranks') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON ranks';
    END LOOP;
    
    -- Drop all policies on pest_service_types
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'pest_service_types') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON pest_service_types';
    END LOOP;
    
    -- Drop all policies on clients
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'clients') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON clients';
    END LOOP;
END $$;

-- ============================================================================
-- CHEMICALS TABLE POLICIES
-- ============================================================================

-- Allow all authenticated users to read chemicals
CREATE POLICY "authenticated_read_chemicals" 
ON chemicals FOR SELECT 
TO authenticated 
USING (true);

-- Allow all authenticated users to insert chemicals
CREATE POLICY "authenticated_insert_chemicals" 
ON chemicals FOR INSERT 
TO authenticated 
WITH CHECK (true);

-- Allow all authenticated users to update chemicals
CREATE POLICY "authenticated_update_chemicals" 
ON chemicals FOR UPDATE 
TO authenticated 
USING (true)
WITH CHECK (true);

-- Allow all authenticated users to delete chemicals
CREATE POLICY "authenticated_delete_chemicals" 
ON chemicals FOR DELETE 
TO authenticated 
USING (true);

-- ============================================================================
-- RANKS TABLE POLICIES
-- ============================================================================

-- Allow all authenticated users to read ranks
CREATE POLICY "authenticated_read_ranks" 
ON ranks FOR SELECT 
TO authenticated 
USING (true);

-- Allow all authenticated users to insert ranks
CREATE POLICY "authenticated_insert_ranks" 
ON ranks FOR INSERT 
TO authenticated 
WITH CHECK (true);

-- Allow all authenticated users to update ranks
CREATE POLICY "authenticated_update_ranks" 
ON ranks FOR UPDATE 
TO authenticated 
USING (true)
WITH CHECK (true);

-- Allow all authenticated users to delete ranks
CREATE POLICY "authenticated_delete_ranks" 
ON ranks FOR DELETE 
TO authenticated 
USING (true);

-- ============================================================================
-- PEST SERVICE TYPES TABLE POLICIES
-- ============================================================================

-- Allow all authenticated users to read pest service types
CREATE POLICY "authenticated_read_pest_service_types" 
ON pest_service_types FOR SELECT 
TO authenticated 
USING (true);

-- Allow all authenticated users to insert pest service types
CREATE POLICY "authenticated_insert_pest_service_types" 
ON pest_service_types FOR INSERT 
TO authenticated 
WITH CHECK (true);

-- Allow all authenticated users to update pest service types
CREATE POLICY "authenticated_update_pest_service_types" 
ON pest_service_types FOR UPDATE 
TO authenticated 
USING (true)
WITH CHECK (true);

-- Allow all authenticated users to delete pest service types
CREATE POLICY "authenticated_delete_pest_service_types" 
ON pest_service_types FOR DELETE 
TO authenticated 
USING (true);

-- ============================================================================
-- CLIENTS TABLE POLICIES
-- ============================================================================

-- Allow all authenticated users to read clients
CREATE POLICY "authenticated_read_clients" 
ON clients FOR SELECT 
TO authenticated 
USING (true);

-- Allow all authenticated users to insert clients
CREATE POLICY "authenticated_insert_clients" 
ON clients FOR INSERT 
TO authenticated 
WITH CHECK (true);

-- Allow all authenticated users to update clients
CREATE POLICY "authenticated_update_clients" 
ON clients FOR UPDATE 
TO authenticated 
USING (true)
WITH CHECK (true);

-- Allow all authenticated users to delete clients
CREATE POLICY "authenticated_delete_clients" 
ON clients FOR DELETE 
TO authenticated 
USING (true);

-- ============================================================================
-- DEPARTMENTS TABLE POLICIES (Update existing)
-- ============================================================================

-- Allow all authenticated users to insert departments
CREATE POLICY "authenticated_insert_departments" 
ON departments FOR INSERT 
TO authenticated 
WITH CHECK (true);

-- Allow all authenticated users to update departments
CREATE POLICY "authenticated_update_departments" 
ON departments FOR UPDATE 
TO authenticated 
USING (true)
WITH CHECK (true);

-- Allow all authenticated users to delete departments
CREATE POLICY "authenticated_delete_departments" 
ON departments FOR DELETE 
TO authenticated 
USING (true);

-- ============================================================================
-- LOCATIONS TABLE POLICIES (Update existing)
-- ============================================================================

-- Allow all authenticated users to insert locations
CREATE POLICY "authenticated_insert_locations" 
ON locations FOR INSERT 
TO authenticated 
WITH CHECK (true);

-- Allow all authenticated users to update locations
CREATE POLICY "authenticated_update_locations" 
ON locations FOR UPDATE 
TO authenticated 
USING (true)
WITH CHECK (true);

-- Allow all authenticated users to delete locations
CREATE POLICY "authenticated_delete_locations" 
ON locations FOR DELETE 
TO authenticated 
USING (true);

-- ============================================================================
-- ROLES TABLE POLICIES (Update existing)
-- ============================================================================

-- Allow all authenticated users to insert roles
CREATE POLICY "authenticated_insert_roles" 
ON roles FOR INSERT 
TO authenticated 
WITH CHECK (true);

-- Allow all authenticated users to update roles
CREATE POLICY "authenticated_update_roles" 
ON roles FOR UPDATE 
TO authenticated 
USING (true)
WITH CHECK (true);

-- Allow all authenticated users to delete roles
CREATE POLICY "authenticated_delete_roles" 
ON roles FOR DELETE 
TO authenticated 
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
WHERE tablename IN ('chemicals', 'ranks', 'pest_service_types', 'clients', 'departments', 'locations', 'roles')
ORDER BY tablename, policyname;
