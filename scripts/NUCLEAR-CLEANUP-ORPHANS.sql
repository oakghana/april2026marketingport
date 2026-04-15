-- DELETE ALL ORPHANED PROFILES IN ONE GO
-- This removes profiles that don't have corresponding auth users

DELETE FROM public.user_profiles
WHERE id IN (
    SELECT up.id
    FROM public.user_profiles up
    LEFT JOIN auth.users au ON up.id = au.id
    WHERE au.id IS NULL
);

-- Show what was deleted
SELECT 
    COUNT(*) as remaining_profiles,
    'All orphaned profiles have been deleted' as status
FROM public.user_profiles;
