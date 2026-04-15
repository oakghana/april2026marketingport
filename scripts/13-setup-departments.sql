-- Setup correct departments for QCC
-- This script ensures only the specified departments exist

-- First, disable any existing departments
UPDATE departments SET is_active = false WHERE is_active = true;

-- Insert or update the correct departments
INSERT INTO departments (name, description, is_active, created_at, updated_at)
VALUES 
  ('IT', 'Information Technology Department', true, NOW(), NOW()),
  ('HR', 'Human Resources Department', true, NOW(), NOW()),
  ('AUDIT', 'Audit Department', true, NOW(), NOW()),
  ('ACCOUNTS', 'Accounts Department', true, NOW(), NOW()),
  ('RESEARCH', 'Research Department', true, NOW(), NOW()),
  ('TRANSPORT', 'Transport Department', true, NOW(), NOW()),
  ('MARKETING', 'Marketing Department', true, NOW(), NOW()),
  ('SECURITY', 'Security Department', true, NOW(), NOW()),
  ('OPERATIONS', 'Operations Department', true, NOW(), NOW()),
  ('PROCUREMENT', 'Procurement Department', true, NOW(), NOW())
ON CONFLICT (name) 
DO UPDATE SET 
  is_active = true,
  updated_at = NOW();

-- Clean up any departments not in the approved list
DELETE FROM departments 
WHERE name NOT IN ('IT', 'HR', 'AUDIT', 'ACCOUNTS', 'RESEARCH', 'TRANSPORT', 'MARKETING', 'SECURITY', 'OPERATIONS', 'PROCUREMENT');
