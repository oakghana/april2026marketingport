-- =====================================================
-- CLEAN DEPARTMENTS - KEEP ONLY CORE DEPARTMENTS
-- =====================================================
-- This script removes all departments except the 13 core ones
-- IMPORTANT: Unassigns users from departments being deleted
-- =====================================================

BEGIN;

-- Step 1: Get IDs of departments to keep
CREATE TEMP TABLE departments_to_keep AS
SELECT id FROM departments
WHERE name IN (
    'IT',
    'AUDIT', 
    'HR',
    'ACCOUNTS',
    'OPERATIONS',
    'RESEARCH',
    'ESTATE',
    'PROCUREMENT',
    'TRANSPORT',
    'CMC',
    'COCOBOD',
    'CHED',
    'SPD'
);

-- Step 2: Unassign users from departments that will be deleted
UPDATE user_profiles
SET department_id = NULL
WHERE department_id IS NOT NULL
  AND department_id NOT IN (SELECT id FROM departments_to_keep);

-- Step 3: Delete departments not in the core list
DELETE FROM departments 
WHERE name NOT IN (
    'IT',
    'AUDIT', 
    'HR',
    'ACCOUNTS',
    'OPERATIONS',
    'RESEARCH',
    'ESTATE',
    'PROCUREMENT',
    'TRANSPORT',
    'CMC',
    'COCOBOD',
    'CHED',
    'SPD'
);

-- Step 4: Ensure the core departments exist (insert if missing)
INSERT INTO departments (name, description)
VALUES 
    ('IT', 'Information Technology'),
    ('AUDIT', 'Internal Audit'),
    ('HR', 'Human Resources'),
    ('ACCOUNTS', 'Accounts Department'),
    ('OPERATIONS', 'Operations Department'),
    ('RESEARCH', 'Research Department'),
    ('ESTATE', 'Estate Management'),
    ('PROCUREMENT', 'Procurement Department'),
    ('TRANSPORT', 'Transport Department'),
    ('CMC', 'CMC Department'),
    ('COCOBOD', 'COCOBOD Department'),
    ('CHED', 'CHED Department'),
    ('SPD', 'SPD Department')
ON CONFLICT (name) DO UPDATE 
SET description = EXCLUDED.description;

-- Step 5: Show affected users (now without department assignment)
SELECT 'Users unassigned from deleted departments:' as info;
SELECT id, full_name, email 
FROM user_profiles 
WHERE department_id IS NULL;

-- Step 6: Show final department list
SELECT 'Departments cleaned ✅' as status;
SELECT id, name, description 
FROM departments 
ORDER BY name;

COMMIT;
