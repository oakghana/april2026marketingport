-- =====================================================
-- Verify HOD Approvals Database Structure
-- Run this in Supabase SQL Editor to check if everything is set up correctly
-- =====================================================

-- 1. Check if foreign keys exist for requested_by columns
SELECT
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    tc.constraint_name
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name IN ('pest_requests', 'meeting_requests', 'card_requests')
  AND kcu.column_name = 'requested_by';

-- 2. Check if user_profiles has department_id and location_id foreign keys
SELECT
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    tc.constraint_name
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name = 'user_profiles'
  AND kcu.column_name IN ('department_id', 'location_id');

-- 3. Verify sample data - Check if users have departments and locations
SELECT 
    up.id,
    up.full_name,
    up.email,
    r.name as role_name,
    d.name as department_name,
    l.name as location_name,
    l.region,
    l.type as location_type
FROM user_profiles up
LEFT JOIN roles r ON r.id = up.role_id
LEFT JOIN departments d ON d.id = up.department_id
LEFT JOIN locations l ON l.id = up.location_id
WHERE r.name IN ('staff', 'hod')
ORDER BY r.name, up.full_name
LIMIT 20;

-- 4. Check pending requests with their requesters' info
SELECT 
    'pest' as request_type,
    pr.id,
    pr.request_number,
    pr.status,
    pr.hod_approved,
    up.full_name as requester_name,
    d.name as requester_department,
    l.name as requester_location
FROM pest_requests pr
JOIN user_profiles up ON up.id = pr.requested_by
LEFT JOIN departments d ON d.id = up.department_id
LEFT JOIN locations l ON l.id = up.location_id
WHERE pr.status = 'pending' AND pr.hod_approved IS NULL

UNION ALL

SELECT 
    'meeting' as request_type,
    mr.id,
    mr.request_number,
    mr.status,
    mr.hod_approved,
    up.full_name as requester_name,
    d.name as requester_department,
    l.name as requester_location
FROM meeting_requests mr
JOIN user_profiles up ON up.id = mr.requested_by
LEFT JOIN departments d ON d.id = up.department_id
LEFT JOIN locations l ON l.id = up.location_id
WHERE mr.status = 'pending' AND mr.hod_approved IS NULL

UNION ALL

SELECT 
    'card' as request_type,
    cr.id,
    cr.request_number,
    cr.status,
    cr.hod_approved,
    up.full_name as requester_name,
    d.name as requester_department,
    l.name as requester_location
FROM card_requests cr
JOIN user_profiles up ON up.id = cr.requested_by
LEFT JOIN departments d ON d.id = up.department_id
LEFT JOIN locations l ON l.id = up.location_id
WHERE cr.status = 'pending' AND cr.hod_approved IS NULL

ORDER BY request_type, requester_department;

-- 5. Check if there are any users missing department or location
SELECT 
    COUNT(*) as users_missing_department
FROM user_profiles up
JOIN roles r ON r.id = up.role_id
WHERE r.name IN ('staff', 'hod') 
  AND up.department_id IS NULL;

SELECT 
    COUNT(*) as users_missing_location
FROM user_profiles up
JOIN roles r ON r.id = up.role_id
WHERE r.name IN ('staff', 'hod') 
  AND up.location_id IS NULL;

-- 6. List users missing department or location (if any)
SELECT 
    up.id,
    up.full_name,
    up.email,
    r.name as role_name,
    CASE WHEN up.department_id IS NULL THEN '❌ Missing' ELSE '✅ Has' END as department_status,
    CASE WHEN up.location_id IS NULL THEN '❌ Missing' ELSE '✅ Has' END as location_status
FROM user_profiles up
JOIN roles r ON r.id = up.role_id
WHERE r.name IN ('staff', 'hod')
  AND (up.department_id IS NULL OR up.location_id IS NULL)
ORDER BY r.name, up.full_name;

-- =====================================================
-- RESULTS INTERPRETATION:
-- =====================================================
-- 1. First query should show foreign keys for pest_requests.requested_by, 
--    meeting_requests.requested_by, and card_requests.requested_by
--    pointing to user_profiles
--
-- 2. Second query should show user_profiles.department_id → departments.id
--    and user_profiles.location_id → locations.id
--
-- 3. Third query shows sample users with their departments and locations
--    - If department_name or location_name is NULL, users need to be updated
--
-- 4. Fourth query shows all pending requests awaiting HOD approval
--    - All should have requester_name, requester_department, requester_location
--    - If any are NULL, those users need their profiles updated
--
-- 5. & 6. Show if any staff/HOD users are missing department or location
--    - If count > 0, those users need to be updated with department/location
-- =====================================================

-- If you need to update a user's department and location, run:
-- UPDATE user_profiles 
-- SET 
--   department_id = (SELECT id FROM departments WHERE name = 'YOUR_DEPARTMENT_NAME' LIMIT 1),
--   location_id = (SELECT id FROM locations WHERE name = 'YOUR_LOCATION_NAME' LIMIT 1)
-- WHERE email = 'user@example.com';
