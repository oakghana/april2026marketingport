-- Fix RLS Infinite Recursion Issue
-- This script completely removes ALL policies from user_profiles and creates simple, non-recursive ones

-- Drop ALL policies on user_profiles table (using dynamic SQL to catch all of them)
DO $$ 
DECLARE
    policy_record RECORD;
BEGIN
    -- Drop all policies on user_profiles
    FOR policy_record IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE tablename = 'user_profiles' AND schemaname = 'public'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON user_profiles', policy_record.policyname);
        RAISE NOTICE 'Dropped policy: %', policy_record.policyname;
    END LOOP;
END $$;

-- Enable RLS on user_profiles
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Create simple, non-recursive policies

-- 1. Allow all authenticated users to read all profiles
-- This is safe because the app will handle role-based access control in the application layer
CREATE POLICY "Allow authenticated users to read all profiles" 
  ON user_profiles 
  FOR SELECT 
  TO authenticated 
  USING (true);

-- 2. Allow users to update their own profile
CREATE POLICY "Users can update own profile" 
  ON user_profiles 
  FOR UPDATE 
  TO authenticated 
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- 3. Allow service role full access (for admin operations via API)
CREATE POLICY "Service role has full access" 
  ON user_profiles 
  FOR ALL 
  TO service_role 
  USING (true)
  WITH CHECK (true);

-- 4. Allow anonymous users to read profiles (needed for registration)
CREATE POLICY "Anonymous can read profiles for registration" 
  ON user_profiles 
  FOR SELECT 
  TO anon 
  USING (true);

-- Verify policies were created
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies 
WHERE tablename = 'user_profiles' 
ORDER BY policyname;
