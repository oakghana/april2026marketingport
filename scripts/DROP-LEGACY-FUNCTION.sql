-- Remove the legacy handle_new_user function that references profiles
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
