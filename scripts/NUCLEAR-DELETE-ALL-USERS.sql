-- =====================================================
-- NUCLEAR CLEANUP: Delete ALL auth users except specified ones
-- This will delete both auth.users AND their corresponding profiles
-- =====================================================

-- IMPORTANT: Run this in Supabase SQL Editor with admin privileges
-- This will permanently delete users and their data

-- List of emails to KEEP (protected users)
DO $$
DECLARE
    protected_emails TEXT[] := ARRAY[
        'headmarketing@qccgh.com',
        'ohemengappiah@qccgh.com',
        'ohemengappiah@gmail.com',
        'homarketing@qccgh.com',
        'itstaff@qccgh.com',
        'staff.accounts@qcc.com',
        'staff@qccgh.com',
        'client@gmail.com'
    ];
    deleted_count INTEGER := 0;
    user_record RECORD;
BEGIN
    RAISE NOTICE '🔥 NUCLEAR CLEANUP STARTING...';
    RAISE NOTICE '🛡️  Protected emails: %', array_to_string(protected_emails, ', ');
    RAISE NOTICE '';
    
    -- First, delete profiles for non-protected users
    RAISE NOTICE '🗑️  Step 1: Deleting user_profiles...';
    FOR user_record IN 
        SELECT id, email 
        FROM public.user_profiles 
        WHERE email != ALL(protected_emails)
    LOOP
        deleted_count := deleted_count + 1;
        RAISE NOTICE '   Deleting profile: % (%)', user_record.email, user_record.id;
        
        DELETE FROM public.user_profiles WHERE id = user_record.id;
    END LOOP;
    
    RAISE NOTICE '   ✅ Deleted % profile(s)', deleted_count;
    RAISE NOTICE '';
    
    -- Now delete auth users (this requires service_role access)
    RAISE NOTICE '🗑️  Step 2: Deleting auth.users...';
    RAISE NOTICE '   ⚠️  Note: auth.users deletion requires Supabase Admin API';
    RAISE NOTICE '   Run the Node.js script to complete this step';
    RAISE NOTICE '';
    
    -- Show remaining users
    RAISE NOTICE '📊 Remaining users:';
    FOR user_record IN 
        SELECT id, email, created_at 
        FROM public.user_profiles 
        ORDER BY created_at
    LOOP
        RAISE NOTICE '   ✅ % (%)', user_record.email, user_record.id;
    END LOOP;
    
    RAISE NOTICE '';
    RAISE NOTICE '✅ Profile cleanup complete!';
END $$;

-- Verify remaining profiles
SELECT 
    email,
    full_name,
    user_type,
    is_active,
    created_at
FROM public.user_profiles
ORDER BY created_at;
