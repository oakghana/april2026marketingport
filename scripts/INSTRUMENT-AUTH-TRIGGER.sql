-- Instrument the auth.users trigger function with structured logging
-- 1. Create a lightweight debug log table
-- 2. Create helper function for inserting log entries
-- 3. Update create_profile_for_user() to record stages and errors

BEGIN;

CREATE TABLE IF NOT EXISTS public.auth_user_debug_log (
  id bigserial PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  stage text NOT NULL,
  user_id uuid,
  email text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE OR REPLACE FUNCTION public.log_auth_user_debug(
  p_stage text,
  p_user_id uuid,
  p_email text,
  p_details jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $log$
BEGIN
  INSERT INTO public.auth_user_debug_log (stage, user_id, email, details)
  VALUES (
    p_stage,
    p_user_id,
    p_email,
    COALESCE(p_details, '{}'::jsonb)
  );
END;
$log$;

CREATE OR REPLACE FUNCTION public.create_profile_for_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  default_role_id INTEGER;
  default_dept_id INTEGER;
  default_location_id INTEGER;
  default_details jsonb;
BEGIN
  PERFORM public.log_auth_user_debug(
    'trigger_start',
    NEW.id,
    NEW.email,
    jsonb_build_object('raw_meta', NEW.raw_user_meta_data)
  );

  SELECT id INTO default_role_id FROM public.roles WHERE name = 'staff' LIMIT 1;
  SELECT id INTO default_dept_id FROM public.departments ORDER BY name LIMIT 1;
  SELECT id INTO default_location_id FROM public.locations ORDER BY name LIMIT 1;

  default_details := jsonb_build_object(
    'default_role_id', default_role_id,
    'default_dept_id', default_dept_id,
    'default_location_id', default_location_id
  );

  PERFORM public.log_auth_user_debug('defaults_resolved', NEW.id, NEW.email, default_details);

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
    false
  )
  ON CONFLICT (id) DO NOTHING;

  PERFORM public.log_auth_user_debug('profile_inserted', NEW.id, NEW.email, jsonb_build_object('conflict', 'ignored_if_exists'));

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    PERFORM public.log_auth_user_debug(
      'trigger_error',
      NEW.id,
      NEW.email,
      jsonb_build_object(
        'error_message', SQLERRM,
        'error_state', SQLSTATE,
        'raw_meta', NEW.raw_user_meta_data,
        'defaults', default_details
      )
    );
    RAISE;
END;
$function$;

COMMIT;
