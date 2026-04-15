-- Drop the conflicting legacy profiles table
-- This appears to be an old table that conflicts with user_profiles
DROP TABLE IF EXISTS public.profiles CASCADE;
