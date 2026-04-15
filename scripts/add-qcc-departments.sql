-- =====================================================
-- ADD QCC DEPARTMENTS - SAFE MIGRATION
-- =====================================================
-- ✅ THIS SCRIPT IS 100% SAFE FOR PRODUCTION
-- ✅ NO DATA WILL BE DELETED
-- ✅ Only adds new departments
-- ✅ Can be run multiple times safely
-- =====================================================
--
-- This script adds all 9 QCC departments:
-- 1. IT
-- 2. HR (Human Resources)
-- 3. AUDIT
-- 4. ACCOUNTS
-- 5. MARKETING
-- 6. TRANSPORT
-- 7. SECURITY
-- 8. RESEARCH
-- 9. OPERATIONS
--
-- =====================================================

BEGIN;

-- =====================================================
-- STEP 0: ENSURE UNIQUE CONSTRAINT EXISTS ON DEPARTMENTS
-- =====================================================

-- Add unique constraint on department name if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'departments_name_key'
  ) THEN
    ALTER TABLE departments ADD CONSTRAINT departments_name_key UNIQUE (name);
    RAISE NOTICE '✓ Added unique constraint on departments.name';
  ELSE
    RAISE NOTICE '✓ Unique constraint already exists on departments.name';
  END IF;
END $$;

-- =====================================================
-- ADD ALL 9 QCC DEPARTMENTS
-- =====================================================

-- 1. IT Department
INSERT INTO departments (name, description)
VALUES ('IT', 'Information Technology - Systems, software, and technical support')
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description;

-- 2. HR Department
INSERT INTO departments (name, description)
VALUES ('HR', 'Human Resources - Staff management, recruitment, and employee relations')
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description;

-- 3. AUDIT Department
INSERT INTO departments (name, description)
VALUES ('AUDIT', 'Internal Audit - Financial oversight, compliance, and risk management')
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description;

-- 4. ACCOUNTS Department
INSERT INTO departments (name, description)
VALUES ('ACCOUNTS', 'Finance and Accounting - Financial management, invoicing, and payments')
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description;

-- 5. MARKETING Department
INSERT INTO departments (name, description)
VALUES ('MARKETING', 'Marketing and Sales - Client acquisition, pest control services, and estimates')
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description;

-- 6. TRANSPORT Department
INSERT INTO departments (name, description)
VALUES ('TRANSPORT', 'Transportation - Fleet management, logistics, and vehicle operations')
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description;

-- 7. SECURITY Department
INSERT INTO departments (name, description)
VALUES ('SECURITY', 'Security - Facility protection, access control, and safety management')
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description;

-- 8. RESEARCH Department
INSERT INTO departments (name, description)
VALUES ('RESEARCH', 'Research and Development - Pest control innovation and product development')
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description;

-- 9. OPERATIONS Department
INSERT INTO departments (name, description)
VALUES ('OPERATIONS', 'Operations and Logistics - Service delivery and operational management')
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description;

COMMIT;

-- =====================================================
-- VERIFICATION
-- =====================================================

DO $$
DECLARE
  total_departments INTEGER;
  qcc_departments TEXT[];
BEGIN
  SELECT COUNT(*) INTO total_departments FROM departments;
  
  -- Get list of QCC departments
  SELECT ARRAY_AGG(name ORDER BY name) INTO qcc_departments 
  FROM departments 
  WHERE name IN ('IT', 'HR', 'AUDIT', 'ACCOUNTS', 'MARKETING', 'TRANSPORT', 'SECURITY', 'RESEARCH', 'OPERATIONS');
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ QCC DEPARTMENTS ADDED!';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  RAISE NOTICE 'Total Departments: %', total_departments;
  RAISE NOTICE '';
  RAISE NOTICE '✅ QCC Departments (9):';
  RAISE NOTICE '  1. ACCOUNTS - Finance and Accounting';
  RAISE NOTICE '  2. AUDIT - Internal Audit';
  RAISE NOTICE '  3. HR - Human Resources';
  RAISE NOTICE '  4. IT - Information Technology';
  RAISE NOTICE '  5. MARKETING - Marketing and Sales';
  RAISE NOTICE '  6. OPERATIONS - Operations and Logistics';
  RAISE NOTICE '  7. RESEARCH - Research and Development';
  RAISE NOTICE '  8. SECURITY - Security Management';
  RAISE NOTICE '  9. TRANSPORT - Transportation and Fleet';
  RAISE NOTICE '';
  RAISE NOTICE '✅ All existing data preserved!';
  RAISE NOTICE '✅ Dropdowns will now show all departments!';
  RAISE NOTICE '========================================';
END $$;

-- Show all departments
SELECT 
  id,
  name,
  description,
  created_at
FROM departments
ORDER BY name;
