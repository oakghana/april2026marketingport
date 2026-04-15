-- =====================================================
-- ROLE PATCH: Ensure "Head Office Marketing Head" entry exists
-- Run this script in Supabase SQL to label the marketing head role correctly
-- =====================================================

INSERT INTO roles (name, display_name, description)
VALUES (
  'marketing-head',
  'Head Office Marketing Head',
  'Head office marketing module head responsible for approvals and assignments'
)
ON CONFLICT (name) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  description = EXCLUDED.description;

SELECT id, name, display_name, description
FROM roles
WHERE name = 'marketing-head';
