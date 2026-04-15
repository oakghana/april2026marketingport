-- ============================================================================
-- FIX USER PROFILES RLS - Allow users to read their own profile
-- ============================================================================
-- This script ensures authenticated users can read their profile data
-- which is required for the auth context to work properly after login
-- ============================================================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "authenticated_users_read_all_profiles" ON user_profiles;
DROP POLICY IF EXISTS "users_read_own_profile" ON user_profiles;
DROP POLICY IF EXISTS "users_update_own_profile" ON user_profiles;
DROP POLICY IF EXISTS "service_role_all_access" ON user_profiles;

-- Enable RLS on user_profiles
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read their own profile
CREATE POLICY "users_read_own_profile" 
ON user_profiles FOR SELECT 
TO authenticated 
USING (id = auth.uid());

-- Allow authenticated users to update their own profile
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

-- Verify policies were created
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
WHERE tablename = 'user_profiles'
ORDER BY policyname;
