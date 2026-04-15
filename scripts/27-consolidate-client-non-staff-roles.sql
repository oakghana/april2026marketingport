-- =====================================================
-- QCC Marketing App - Consolidate Client and Non-Staff Roles
-- Script 27: Merge 'client' and 'non-staff' roles into single 'non-staff' role
-- =====================================================

BEGIN;

-- Use INTEGER type instead of UUID to match the roles table schema
DO $$
DECLARE
  v_client_role_id INTEGER;
  v_non_staff_role_id INTEGER;
BEGIN
  SELECT id INTO v_client_role_id FROM roles WHERE name = 'client' LIMIT 1;
  SELECT id INTO v_non_staff_role_id FROM roles WHERE name = 'non-staff' LIMIT 1;

  IF v_client_role_id IS NOT NULL AND v_non_staff_role_id IS NOT NULL THEN
    -- Step 2: Update all user profiles with 'client' role to use 'non-staff' role
    UPDATE user_profiles 
    SET role_id = v_non_staff_role_id 
    WHERE role_id = v_client_role_id;

    RAISE NOTICE 'Updated user profiles from client role to non-staff role';

    -- Step 3: Delete the 'client' role (if no foreign key constraints prevent it)
    DELETE FROM roles WHERE name = 'client';
    RAISE NOTICE 'Deleted client role - consolidation complete';

  ELSIF v_client_role_id IS NOT NULL THEN
    RAISE NOTICE 'Client role exists but non-staff role not found. Update non-staff role first.';
  ELSIF v_non_staff_role_id IS NOT NULL THEN
    RAISE NOTICE 'Non-staff role already exists. Client role does not exist.';
  ELSE
    RAISE NOTICE 'Neither client nor non-staff role found. Please check your database.';
  END IF;

END $$;

-- Verify the result
SELECT id, name, display_name, description FROM roles WHERE name IN ('client', 'non-staff') ORDER BY name;

COMMIT;
