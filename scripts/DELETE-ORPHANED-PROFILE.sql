-- =====================================================
-- Delete Orphaned Profile (Profile exists but Auth User doesn't)
-- This allows the user to re-register properly
-- =====================================================

DO $$
DECLARE
    v_profile_uuid uuid := '4213bcf7-3853-47b0-909e-24dabb79c90c';
    v_email text;
    v_has_auth boolean := false;
BEGIN
    -- Check if profile exists
    SELECT email INTO v_email
    FROM public.user_profiles
    WHERE id = v_profile_uuid;

    IF v_email IS NULL THEN
        RAISE NOTICE 'No profile found with UUID %', v_profile_uuid;
        RETURN;
    END IF;

    RAISE NOTICE 'Found profile: % (UUID: %)', v_email, v_profile_uuid;

    -- Check if auth user exists
    BEGIN
        PERFORM 1 FROM auth.users WHERE id = v_profile_uuid;
        v_has_auth := FOUND;
    EXCEPTION
        WHEN insufficient_privilege THEN
            RAISE NOTICE 'Cannot check auth.users - run in Supabase SQL Editor';
            RETURN;
    END;

    IF v_has_auth THEN
        RAISE NOTICE '✅ Auth user exists for this profile - NO ACTION NEEDED';
        RETURN;
    END IF;

    -- Delete the orphaned profile
    RAISE NOTICE '🗑️  Deleting orphaned profile for: %', v_email;
    
    DELETE FROM public.user_profiles
    WHERE id = v_profile_uuid;

    RAISE NOTICE '✅ Orphaned profile deleted. User can now re-register with email: %', v_email;
END $$;
