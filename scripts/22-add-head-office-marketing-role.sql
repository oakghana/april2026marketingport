-- =====================================================
-- QCC Marketing App - Add Head Office Marketing Role
-- Script 22: Add Head Office Marketing role for staff working under Marketing Head Office Head
-- =====================================================

-- Add the Head Office Marketing role
-- This role is for marketing staff at the head office who work under the Marketing Head Office Head
-- They can be assigned work by the Marketing Head Office Head
INSERT INTO roles (name, display_name, description) VALUES
  ('marketing-head-office', 'Head Office Marketing', 'Marketing staff at head office working under Marketing Head Office Head')
ON CONFLICT (name) DO NOTHING;

-- Verify the role was added
SELECT id, name, display_name, description 
FROM roles 
WHERE name = 'marketing-head-office';
