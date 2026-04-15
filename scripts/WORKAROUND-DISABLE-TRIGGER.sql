-- Temporary workaround: disable the broken trigger and use manual profile creation
-- This bypasses the Supabase infrastructure issue until they fix the XX000 errors

BEGIN;

-- Step 1: Create a bypass function that skips the trigger logic
CREATE OR REPLACE FUNCTION public.bypass_auth_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  -- Simply return NEW without doing anything
  -- This effectively disables the trigger without dropping it
  RETURN NEW;
END;
$function$;

-- Step 2: Temporarily replace the trigger function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.bypass_auth_trigger();

-- Step 3: Enhanced manual profile creation function with better error handling
CREATE OR REPLACE FUNCTION public.create_user_with_profile(
  p_email text,
  p_password text,
  p_full_name text DEFAULT NULL,
  p_role_name text DEFAULT 'staff',
  p_department_name text DEFAULT NULL,
  p_location_name text DEFAULT NULL,
  p_user_type text DEFAULT 'staff'
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  v_user_id uuid;
  v_role_id integer;
  v_dept_id integer;
  v_location_id integer;
  v_result json;
BEGIN
  -- Get role ID
  SELECT id INTO v_role_id 
  FROM public.roles 
  WHERE name = p_role_name 
  LIMIT 1;
  
  IF v_role_id IS NULL THEN
    SELECT id INTO v_role_id 
    FROM public.roles 
    WHERE name = 'staff' 
    LIMIT 1;
  END IF;
  
  -- Get department ID
  IF p_department_name IS NOT NULL THEN
    SELECT id INTO v_dept_id 
    FROM public.departments 
    WHERE name ILIKE p_department_name 
    LIMIT 1;
  END IF;
  
  IF v_dept_id IS NULL THEN
    SELECT id INTO v_dept_id 
    FROM public.departments 
    ORDER BY name 
    LIMIT 1;
  END IF;
  
  -- Get location ID
  IF p_location_name IS NOT NULL THEN
    SELECT id INTO v_location_id 
    FROM public.locations 
    WHERE name ILIKE p_location_name 
    LIMIT 1;
  END IF;
  
  IF v_location_id IS NULL THEN
    SELECT id INTO v_location_id 
    FROM public.locations 
    ORDER BY name 
    LIMIT 1;
  END IF;
  
  -- Generate a UUID for the user (since we can't create auth user via SQL)
  v_user_id := gen_random_uuid();
  
  -- Create user profile directly
  INSERT INTO public.user_profiles (
    id,
    email,
    full_name,
    role_id,
    department_id,
    location_id,
    user_type,
    is_active,
    created_at,
    updated_at
  ) VALUES (
    v_user_id,
    p_email,
    COALESCE(p_full_name, split_part(p_email, '@', 1)),
    v_role_id,
    v_dept_id,
    v_location_id,
    p_user_type,
    false, -- Require admin activation
    NOW(),
    NOW()
  );
  
  -- Return success with user details
  SELECT json_build_object(
    'success', true,
    'user_id', v_user_id,
    'email', p_email,
    'full_name', COALESCE(p_full_name, split_part(p_email, '@', 1)),
    'role_id', v_role_id,
    'department_id', v_dept_id,
    'location_id', v_location_id,
    'message', 'User profile created. Admin must activate account and sync with auth system.'
  ) INTO v_result;
  
  RETURN v_result;
  
EXCEPTION
  WHEN OTHERS THEN
    -- Return detailed error information
    SELECT json_build_object(
      'success', false,
      'error', SQLERRM,
      'error_code', SQLSTATE,
      'email', p_email,
      'role_id', v_role_id,
      'department_id', v_dept_id,
      'location_id', v_location_id
    ) INTO v_result;
    
    RETURN v_result;
END;
$function$;

COMMIT;
