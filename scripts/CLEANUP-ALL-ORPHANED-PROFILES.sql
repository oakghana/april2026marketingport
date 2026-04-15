-- =====================================================
-- Find and Delete ALL Orphaned Profiles
-- Profiles that exist but have no auth.users entry
-- =====================================================

-- Step 1: List all orphaned profiles
DO $$
DECLARE
    orphan_record RECORD;
    orphan_count INTEGER := 0;
BEGIN
    RAISE NOTICE '🔍 Searching for orphaned profiles...';
    RAISE NOTICE '';
    
    FOR orphan_record IN 
        SELECT 
            up.id,
            up.email,
            up.full_name,
            up.is_active,
            up.created_at
        FROM public.user_profiles up
        LEFT JOIN auth.users au ON up.id = au.id
        WHERE au.id IS NULL
        ORDER BY up.created_at DESC
    LOOP
        orphan_count := orphan_count + 1;
        RAISE NOTICE '❌ Orphaned Profile #%', orphan_count;
        RAISE NOTICE '   Email: %', orphan_record.email;
        RAISE NOTICE '   Name: %', orphan_record.full_name;
        RAISE NOTICE '   UUID: %', orphan_record.id;
        RAISE NOTICE '   Active: %', orphan_record.is_active;
        RAISE NOTICE '   Created: %', orphan_record.created_at;
        RAISE NOTICE '';
        
        -- Delete the orphaned profile
        DELETE FROM public.user_profiles WHERE id = orphan_record.id;
        RAISE NOTICE '   ✅ Deleted orphaned profile for: %', orphan_record.email;
        RAISE NOTICE '';
    END LOOP;
    
    IF orphan_count = 0 THEN
        RAISE NOTICE '✅ No orphaned profiles found!';
    ELSE
        RAISE NOTICE '📊 Summary: Deleted % orphaned profile(s)', orphan_count;
        RAISE NOTICE '👤 These users can now re-register successfully';
    END IF;
END $$;

-- Step 2: Verify cleanup
SELECT 
    COUNT(*) as total_profiles,
    COUNT(CASE WHEN au.id IS NULL THEN 1 END) as orphaned_profiles
FROM public.user_profiles up
LEFT JOIN auth.users au ON up.id = au.id;
