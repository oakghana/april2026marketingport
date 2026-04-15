-- =====================================================
-- FIX: Schema-qualify table references in create_profile_for_auth_user
-- =====================================================
-- This fixes the "relation does not exist" errors during user creation
-- =====================================================

CREATE OR REPLACE FUNCTION public.create_profile_for_auth_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  default_role_id INTEGER;
  default_dept_id INTEGER;
  default_location_id INTEGER;
BEGIN
  -- Get default role (staff) - FIXED: schema-qualified
  SELECT id INTO default_role_id FROM public.roles WHERE name = 'staff' LIMIT 1;
  
  -- Get default department (Administration or first available) - FIXED: schema-qualified
  SELECT id INTO default_dept_id FROM public.departments ORDER BY name LIMIT 1;
  
  -- Get default location (Head Office or first available) - FIXED: schema-qualified
  SELECT id INTO default_location_id FROM public.locations ORDER BY name LIMIT 1;
  
  -- Insert profile if it doesn't exist - FIXED: schema-qualified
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
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)), -- Extract name from email if not provided
    COALESCE((NEW.raw_user_meta_data->>'role_id')::INTEGER, default_role_id),
    COALESCE((NEW.raw_user_meta_data->>'department_id')::INTEGER, default_dept_id),
    COALESCE((NEW.raw_user_meta_data->>'location_id')::INTEGER, default_location_id),
    'staff',
    false -- Require admin activation
  )
  ON CONFLICT (id) DO NOTHING;
  
  RETURN NEW;
END;
$function$;
