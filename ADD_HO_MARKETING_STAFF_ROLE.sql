-- =====================================================
-- ADD HEAD OFFICE MARKETING STAFF ROLE
-- For non-module-head marketing users at head office
-- =====================================================

INSERT INTO roles (name, display_name, description, is_active)
VALUES (
  'marketing-staff-ho',
  'Head Office Marketing Staff',
  'Marketing staff at head office location (requires module head approval for estimates)',
  true
)
ON CONFLICT (name) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active;

-- Verify the role was added
SELECT id, name, display_name, description, is_active
FROM roles
WHERE name IN ('marketing-head', 'marketing-staff-ho')
ORDER BY name;
