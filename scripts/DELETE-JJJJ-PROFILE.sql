-- =====================================================
-- EMERGENCY FIX: Delete specific orphaned profile for jjjj@gmail.com
-- Run this in Supabase SQL Editor
-- =====================================================

-- First, check what we're about to delete
SELECT 
    id,
    email,
    full_name,
    is_active,
    created_at,
    'This profile will be deleted' as action
FROM public.user_profiles
WHERE email = 'jjjj@gmail.com';

-- Delete the orphaned profile
DELETE FROM public.user_profiles
WHERE email = 'jjjj@gmail.com';

-- Confirm deletion
SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '✅ Profile deleted successfully. User can now register.'
        ELSE '❌ Profile still exists. Check for constraints.'
    END as status
FROM public.user_profiles
WHERE email = 'jjjj@gmail.com';
