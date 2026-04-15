-- Fix the actual trigger function to use user_profiles table
CREATE OR REPLACE FUNCTION public.create_profile_for_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  default_role_id INTEGER;
  default_dept_id INTEGER;
  default_location_id INTEGER;
BEGIN
  -- Get default role (staff) - schema-qualified
  SELECT id INTO default_role_id FROM public.roles WHERE name = 'staff' LIMIT 1;
  
  -- Get default department (first available) - schema-qualified
  SELECT id INTO default_dept_id FROM public.departments ORDER BY name LIMIT 1;
  
  -- Get default location (first available) - schema-qualified
  SELECT id INTO default_location_id FROM public.locations ORDER BY name LIMIT 1;
  
  -- Insert into user_profiles (not profiles) - schema-qualified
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
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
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
