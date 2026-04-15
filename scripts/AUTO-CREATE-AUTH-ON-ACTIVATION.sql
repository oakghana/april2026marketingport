-- =====================================================
-- Auto-create Auth User when Profile is Activated
-- =====================================================
-- ⚠️ NOTE: This SQL trigger is for REFERENCE ONLY
-- ⚠️ Auth user creation is implemented in application code, not SQL triggers
-- ⚠️ Supabase auth.users cannot be created via SQL - requires Admin API
-- =====================================================
-- ✅ IMPLEMENTED IN: app/api/users/[id]/route.ts (PATCH endpoint)
-- ✅ ALSO IN: app/actions/user-actions.ts (updateUserProfile function)
-- =====================================================

-- This function demonstrates the concept but CANNOT actually create auth users
CREATE OR REPLACE FUNCTION auto_create_auth_on_activation()
RETURNS TRIGGER AS $$
DECLARE
    v_auth_exists BOOLEAN;
BEGIN
    -- Only proceed if is_active is being changed from false to true
    IF OLD.is_active = false AND NEW.is_active = true THEN
        
        -- Check if auth user already exists
        SELECT EXISTS(
            SELECT 1 FROM auth.users WHERE id = NEW.id
        ) INTO v_auth_exists;
        
        IF NOT v_auth_exists THEN
            RAISE NOTICE 'Auth user does not exist for %. Auto-creation handled by application API.', NEW.email;
            -- Auth user creation is implemented in:
            -- 1. app/api/users/[id]/route.ts (PATCH endpoint)
            -- 2. app/actions/user-actions.ts (updateUserProfile function)
            -- 
            -- The application detects activation and:
            -- - Creates auth user via supabase.auth.admin.createUser()
            -- - Sends password reset email
            -- - Logs success/failure
        ELSE
            RAISE NOTICE 'Auth user already exists for %', NEW.email;
        END IF;
        
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on user_profiles update
DROP TRIGGER IF EXISTS trigger_auto_create_auth_on_activation ON public.user_profiles;

CREATE TRIGGER trigger_auto_create_auth_on_activation
    BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW
    WHEN (OLD.is_active IS DISTINCT FROM NEW.is_active)
    EXECUTE FUNCTION auto_create_auth_on_activation();

-- Verify trigger was created
SELECT 
    trigger_name,
    event_manipulation,
    event_object_table,
    action_statement
FROM information_schema.triggers
WHERE trigger_name = 'trigger_auto_create_auth_on_activation';
