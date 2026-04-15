-- =====================================================
-- Fix Users Without Auth Accounts
-- Identifies user_profiles that exist but have no corresponding auth.users
-- Provides guidance on recreating them
-- =====================================================

-- Step 1: Find all profiles without auth users
SELECT 
    up.id as profile_uuid,
    up.email,
    up.full_name,
    up.user_type,
    up.is_active,
    up.created_at,
    CASE 
        WHEN au.id IS NULL THEN '❌ NO AUTH USER'
        ELSE '✅ Has Auth'
    END as auth_status
FROM public.user_profiles up
LEFT JOIN auth.users au ON up.id = au.id
WHERE au.id IS NULL
ORDER BY up.created_at DESC;

-- Step 2: Count the issue
SELECT 
    COUNT(*) as profiles_without_auth,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_profiles_affected,
    COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_profiles_affected
FROM public.user_profiles up
LEFT JOIN auth.users au ON up.id = au.id
WHERE au.id IS NULL;

-- =====================================================
-- IMPORTANT: These users need to be RECREATED via the application
-- =====================================================
-- Option A: Admin recreates them via /dashboard/admin/users/create
-- Option B: Users re-register via the registration page
-- Option C: Use the script below to create auth users programmatically

-- =====================================================
-- AUTOMATED FIX (Run with caution)
-- This creates auth users for all orphaned profiles
-- =====================================================
/*
DO $$
DECLARE
    profile_record RECORD;
    temp_password TEXT := 'ChangeMe123!'; -- Users will need to reset
    v_auth_user auth.users;
BEGIN
    FOR profile_record IN 
        SELECT up.id, up.email, up.full_name
        FROM public.user_profiles up
        LEFT JOIN auth.users au ON up.id = au.id
        WHERE au.id IS NULL
    LOOP
        RAISE NOTICE 'Creating auth user for profile: % (%)', profile_record.full_name, profile_record.email;
        
        -- This would need to be done via the admin API, not SQL
        -- SQL cannot directly insert into auth.users
        RAISE NOTICE 'MANUAL ACTION REQUIRED: Use Supabase Admin API to create user:';
        RAISE NOTICE '  Email: %', profile_record.email;
        RAISE NOTICE '  UUID: %', profile_record.id;
        RAISE NOTICE '  Temp Password: %', temp_password;
        RAISE NOTICE '';
    END LOOP;
END $$;
*/
