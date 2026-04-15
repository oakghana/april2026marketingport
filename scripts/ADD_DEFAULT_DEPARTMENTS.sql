-- =====================================================
-- Add Default Departments to the System
-- =====================================================
-- This script adds common departments for a typical organization
-- Run this in Supabase SQL Editor if departments table is empty
-- =====================================================

-- First, check if departments table exists and has the right columns
DO $$ 
BEGIN
  -- Ensure is_active column exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'departments' 
    AND column_name = 'is_active'
  ) THEN
    ALTER TABLE departments ADD COLUMN is_active BOOLEAN DEFAULT true;
    RAISE NOTICE '✓ Added is_active column to departments';
  ELSE
    RAISE NOTICE '  is_active column already exists in departments';
  END IF;

  -- Ensure description column exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'departments' 
    AND column_name = 'description'
  ) THEN
    ALTER TABLE departments ADD COLUMN description TEXT;
    RAISE NOTICE '✓ Added description column to departments';
  ELSE
    RAISE NOTICE '  description column already exists in departments';
  END IF;

  -- Ensure hod_id column exists (for Head of Department assignment)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'departments' 
    AND column_name = 'hod_id'
  ) THEN
    ALTER TABLE departments ADD COLUMN hod_id UUID REFERENCES user_profiles(id);
    RAISE NOTICE '✓ Added hod_id column to departments';
  ELSE
    RAISE NOTICE '  hod_id column already exists in departments';
  END IF;
END $$;

-- Insert default departments (only if they don't exist)
INSERT INTO departments (name, description, is_active)
SELECT 'Marketing', 'Marketing and communications department', true
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE LOWER(name) = 'marketing');

INSERT INTO departments (name, description, is_active)
SELECT 'Sales', 'Sales and business development department', true
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE LOWER(name) = 'sales');

INSERT INTO departments (name, description, is_active)
SELECT 'Operations', 'Operations and service delivery department', true
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE LOWER(name) = 'operations');

INSERT INTO departments (name, description, is_active)
SELECT 'Finance', 'Finance and accounting department', true
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE LOWER(name) = 'finance');

INSERT INTO departments (name, description, is_active)
SELECT 'Human Resources', 'Human resources and administration department', true
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE LOWER(name) = 'human resources');

INSERT INTO departments (name, description, is_active)
SELECT 'Information Technology', 'IT and systems support department', true
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE LOWER(name) = 'information technology');

INSERT INTO departments (name, description, is_active)
SELECT 'Quality Control', 'Quality assurance and control department', true
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE LOWER(name) = 'quality control');

INSERT INTO departments (name, description, is_active)
SELECT 'Customer Service', 'Customer service and support department', true
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE LOWER(name) = 'customer service');

INSERT INTO departments (name, description, is_active)
SELECT 'Procurement', 'Procurement and supply chain department', true
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE LOWER(name) = 'procurement');

INSERT INTO departments (name, description, is_active)
SELECT 'Legal', 'Legal and compliance department', true
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE LOWER(name) = 'legal');

-- Display results
DO $$
DECLARE
  total_count INTEGER;
  active_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO total_count FROM departments;
  SELECT COUNT(*) INTO active_count FROM departments WHERE is_active = true;
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'DEPARTMENTS SETUP COMPLETE';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Total departments: %', total_count;
  RAISE NOTICE 'Active departments: %', active_count;
  RAISE NOTICE '';
END $$;

-- Show all departments
SELECT 
  id,
  name,
  description,
  is_active,
  hod_id,
  created_at
FROM departments 
ORDER BY name;
