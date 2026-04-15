-- =====================================================
-- QCC Marketing App - Add Non-Staff Role
-- Script 23: Add non-staff role for external users
-- =====================================================

-- Add non-staff role for external users (clients, contractors, etc.)
INSERT INTO roles (name, display_name, description) VALUES
  ('non-staff', 'Non-Staff User', 'External user with limited access - can only submit pest control requests')
ON CONFLICT (name) DO NOTHING;

-- Verify the role was added
SELECT id, name, display_name, description FROM roles WHERE name = 'non-staff';
