-- =====================================================
-- ADD_CORE_ROLES.sql
-- Ensures every environment has the canonical marketing & accounts roles
-- Run this after deploying role-based UI changes so the lookup table matches the app
-- =====================================================

WITH upserts AS (
  INSERT INTO roles (name, display_name, description)
  VALUES
    ('admin', 'Administrator', 'System administrator with full access'),
    ('director', 'Director', 'Executive director with approval authority'),
    ('hod', 'Head of Department', 'Department head with approval authority'),
    ('regional-manager', 'Regional Manager', 'Regional department head / branch HOD'),
    ('marketing-head', 'Head Office Marketing Head', 'Head office marketing lead with approval authority'),
    ('marketing-head-office', 'Marketing Head Office', 'Legacy head office marketing role (kept for compatibility)'),
    ('marketing-staff-ho', 'Head Office Marketing Staff', 'Head office marketing staff requiring module head approval'),
    ('marketing-staff', 'Marketing Staff', 'General marketing staff member'),
    ('marketing-regional', 'Marketing Regional', 'Legacy regional marketing role name'),
    ('regional-marketing', 'Regional Marketing', 'Regional marketing staff with location scope'),
    ('accounts', 'Accounts', 'Accounts department staff'),
    ('accounts-head-office', 'Head Office Accounts', 'Head office finance controllers'),
    ('accounts-staff', 'Accounts Staff', 'Accounts support personnel'),
    ('regional-account', 'Regional Account', 'Legacy regional accounts role name'),
    ('regional-accounts', 'Regional Accounts', 'Regional accounts and finance team'),
    ('staff', 'Staff User', 'General staff member'),
    ('non-staff', 'Non-Staff User', 'External/non-staff requester'),
    ('client', 'Client', 'Legacy client role (use non-staff)')
  ON CONFLICT (name) DO UPDATE
    SET display_name = EXCLUDED.display_name,
        description = EXCLUDED.description
  RETURNING name
)
SELECT jsonb_build_object(
  'roles_inserted_or_updated', (SELECT jsonb_agg(name ORDER BY name) FROM upserts),
  'total_roles', (SELECT COUNT(*) FROM roles)
) AS summary;

-- Optional sanity check so admins can quickly see the lookup rows
SELECT id, name, display_name, description
FROM roles
WHERE name IN (
  'marketing-head', 'marketing-head-office', 'marketing-staff-ho', 'marketing-staff',
  'regional-marketing', 'marketing-regional', 'accounts-head-office', 'accounts-staff',
  'regional-accounts', 'regional-account'
)
ORDER BY name;
