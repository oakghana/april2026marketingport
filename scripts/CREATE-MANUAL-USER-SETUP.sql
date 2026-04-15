-- Option B: Disable the problematic trigger and create a manual user creation flow
-- This approach bypasses the failing trigger and handles profile creation manually

-- Step 1: Disable the failing trigger temporarily
-- Note: We can't disable it directly, but we can create a workaround

-- Step 2: Create a manual profile creation function for your app to call
CREATE OR REPLACE FUNCTION public.manual_create_user_profile(
  p_user_id uuid,
  p_email text,
  p_full_name text DEFAULT NULL,
  p_role_id integer DEFAULT NULL,
  p_department_id integer DEFAULT NULL,
  p_location_id integer DEFAULT NULL,
  p_user_type text DEFAULT 'staff'
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  default_role_id INTEGER;
  default_dept_id INTEGER;
  default_location_id INTEGER;
  result json;
BEGIN
  -- Get defaults if not provided
  IF p_role_id IS NULL THEN
    SELECT id INTO default_role_id FROM public.roles WHERE name = 'staff' LIMIT 1;
    p_role_id := default_role_id;
  END IF;
  
  IF p_department_id IS NULL THEN
    SELECT id INTO default_dept_id FROM public.departments ORDER BY name LIMIT 1;
    p_department_id := default_dept_id;
  END IF;
  
  IF p_location_id IS NULL THEN
    SELECT id INTO default_location_id FROM public.locations ORDER BY name LIMIT 1;
    p_location_id := default_location_id;
  END IF;
  
  -- Insert user profile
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
    p_user_id,
    p_email,
    COALESCE(p_full_name, split_part(p_email, '@', 1)),
    p_role_id,
    p_department_id,
    p_location_id,
    p_user_type,
    false -- Require admin activation
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, user_profiles.full_name),
    role_id = COALESCE(EXCLUDED.role_id, user_profiles.role_id),
    department_id = COALESCE(EXCLUDED.department_id, user_profiles.department_id),
    location_id = COALESCE(EXCLUDED.location_id, user_profiles.location_id),
    user_type = EXCLUDED.user_type;
  
  -- Return success result
  SELECT json_build_object(
    'success', true,
    'user_id', p_user_id,
    'email', p_email,
    'profile_created', true
  ) INTO result;
  
  RETURN result;
EXCEPTION
  WHEN OTHERS THEN
    -- Return error details
    SELECT json_build_object(
      'success', false,
      'error', SQLERRM,
      'error_code', SQLSTATE
    ) INTO result;
    
    RETURN result;
END;
$function$;
