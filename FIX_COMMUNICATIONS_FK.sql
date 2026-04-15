-- =====================================================
-- Fix Communications Foreign Key Relationships
-- =====================================================
-- This script fixes the foreign key relationship errors preventing
-- the communications API from joining with user profiles

-- The issue: Supabase PostgREST cannot find the relationship between
-- communications.sent_by and auth.users because we need to create
-- a profiles view or use the correct schema reference

-- Solution 1: Create a view for user profiles in public schema
-- This allows PostgREST to traverse the relationship properly

-- Drop existing view if it exists
DROP VIEW IF EXISTS public.user_profiles CASCADE;

-- Create a view that exposes auth.users data in public schema
CREATE OR REPLACE VIEW public.user_profiles AS
SELECT 
  au.id,
  au.email,
  au.created_at,
  au.updated_at,
  p.first_name,
  p.last_name,
  p.full_name,
  p.phone,
  p.role_id,
  r.role_name,
  p.location_id
FROM auth.users au
LEFT JOIN public.profiles p ON p.id = au.id
LEFT JOIN public.roles r ON r.id = p.role_id;

-- Grant permissions
GRANT SELECT ON public.user_profiles TO authenticated;
GRANT SELECT ON public.user_profiles TO service_role;

-- Create indexes on foreign key columns for better performance
CREATE INDEX IF NOT EXISTS idx_communications_sent_by_fk ON public.communications(sent_by);
CREATE INDEX IF NOT EXISTS idx_campaigns_created_by_fk ON public.marketing_campaigns(created_by);

-- Note: The actual FK constraints already exist in the table definitions
-- (sent_by UUID REFERENCES auth.users(id) and created_by UUID REFERENCES auth.users(id))
-- We just need the view to help PostgREST understand the relationship

-- Verify the foreign key constraints exist
DO $$
BEGIN
  -- Check communications.sent_by FK
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'communications_sent_by_fkey'
  ) THEN
    ALTER TABLE public.communications 
    ADD CONSTRAINT communications_sent_by_fkey 
    FOREIGN KEY (sent_by) REFERENCES auth.users(id);
    RAISE NOTICE 'Added FK constraint: communications_sent_by_fkey';
  ELSE
    RAISE NOTICE 'FK constraint communications_sent_by_fkey already exists';
  END IF;

  -- Check marketing_campaigns.created_by FK
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'marketing_campaigns_created_by_fkey'
  ) THEN
    ALTER TABLE public.marketing_campaigns 
    ADD CONSTRAINT marketing_campaigns_created_by_fkey 
    FOREIGN KEY (created_by) REFERENCES auth.users(id);
    RAISE NOTICE 'Added FK constraint: marketing_campaigns_created_by_fkey';
  ELSE
    RAISE NOTICE 'FK constraint marketing_campaigns_created_by_fkey already exists';
  END IF;
END $$;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ Communications foreign key relationships fixed!';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Changes made:';
  RAISE NOTICE '   1. Created user_profiles view in public schema';
  RAISE NOTICE '   2. Verified FK constraints on communications.sent_by';
  RAISE NOTICE '   3. Verified FK constraints on marketing_campaigns.created_by';
  RAISE NOTICE '';
  RAISE NOTICE '🔧 Next: Update API to use user_profiles view instead of auth.users directly';
END $$;
