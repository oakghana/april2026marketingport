-- =====================================================
-- Fix Orphaned Auth Users
-- Creates user_profiles for auth users that don't have one
-- OR fixes UUID mismatch between auth.users and user_profiles
-- =====================================================

-- Step 1: Detect and fix orphaned/mismatched auth users
DO $$
DECLARE
  v_orphan_id uuid := '8b4f0d28-d3a5-404c-a0a1-feaef3d60b87';
  v_email text;
  v_existing_profile_id uuid;
  v_staff_role_id integer;
  v_admin_dept_id integer;
  v_head_office_id integer;
BEGIN
  -- Check if this user already has a profile with correct UUID
  IF EXISTS (SELECT 1 FROM public.user_profiles WHERE id = v_orphan_id) THEN
    RAISE NOTICE 'User profile already exists for UUID %', v_orphan_id;
    RETURN;
  END IF;

  -- Try to get email from auth.users
  BEGIN
    SELECT email INTO v_email FROM auth.users WHERE id = v_orphan_id;
    IF v_email IS NULL THEN
      RAISE EXCEPTION 'Auth user % not found in auth.users', v_orphan_id;
    END IF;
  EXCEPTION
    WHEN insufficient_privilege THEN
      RAISE NOTICE 'Cannot read auth.users - run this in Supabase SQL Editor with elevated permissions';
      RETURN;
  END;

  RAISE NOTICE 'Found auth user % with email %', v_orphan_id, v_email;

  -- Check if a profile exists with this email but different UUID
  SELECT id INTO v_existing_profile_id
  FROM public.user_profiles
  WHERE email = v_email
  LIMIT 1;

  IF v_existing_profile_id IS NOT NULL THEN
    -- UUID mismatch: update the existing profile to match auth user UUID
    RAISE NOTICE 'Found existing profile with UUID % for email %', v_existing_profile_id, v_email;
    RAISE NOTICE 'Updating profile UUID from % to % to match auth user', v_existing_profile_id, v_orphan_id;
    
    -- Update the profile UUID to match auth
    UPDATE public.user_profiles
    SET id = v_orphan_id
    WHERE id = v_existing_profile_id;
    
    RAISE NOTICE 'Profile UUID updated successfully. User can now log in.';
    RETURN;
  END IF;

  -- No existing profile found - create new one
  RAISE NOTICE 'No existing profile found for email %. Creating new profile.', v_email;

  -- Get default IDs for staff role, admin dept, head office
  SELECT id INTO v_staff_role_id FROM public.roles WHERE name = 'staff' LIMIT 1;
  SELECT id INTO v_admin_dept_id FROM public.departments WHERE name = 'Administration' LIMIT 1;
  SELECT id INTO v_head_office_id FROM public.locations WHERE type = 'head_office' LIMIT 1;

  -- Create the missing profile
  INSERT INTO public.user_profiles (
    id,
    email,
    full_name,
    role_id,
    department_id,
    location_id,
    user_type,
    is_active
  ) VALUES (
    v_orphan_id,
    v_email,
    split_part(v_email, '@', 1), -- Use email prefix as temp full_name
    v_staff_role_id,
    v_admin_dept_id,
    v_head_office_id,
    'staff',
    false -- Require admin activation
  );

  RAISE NOTICE 'Created profile for user % with email %', v_orphan_id, v_email;
  RAISE NOTICE 'Profile is INACTIVE - admin must activate and update role/location/department';
END $$;

-- Step 2: Verify the profile was created
SELECT
  id,
  email,
  full_name,
  role_id,
  department_id,
  location_id,
  is_active,
  created_at
FROM public.user_profiles
WHERE id = '8b4f0d28-d3a5-404c-a0a1-feaef3d60b87';
