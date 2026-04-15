-- =====================================================
-- Check user role and location for assignment troubleshooting
-- Run this to see Eric Ansah's actual role and location values
-- =====================================================

-- Check Eric Ansah's profile
SELECT 
  up.id,
  up.full_name,
  up.email,
  r.name as role_name,
  l.name as location_name,
  l.type as location_type
FROM user_profiles up
LEFT JOIN roles r ON up.role_id = r.id
LEFT JOIN locations l ON up.location_id = l.id
WHERE up.email ILIKE '%eric%ansah%' OR up.full_name ILIKE '%eric%ansah%';

-- Check all marketing heads at head office
SELECT 
  up.id,
  up.full_name,
  up.email,
  r.name as role_name,
  l.name as location_name,
  l.type as location_type
FROM user_profiles up
LEFT JOIN roles r ON up.role_id = r.id
LEFT JOIN locations l ON up.location_id = l.id
WHERE r.name ILIKE '%marketing%head%'
  AND l.type ILIKE '%head%office%';

-- Show all possible role name variations
SELECT DISTINCT name as role_name
FROM roles
WHERE name ILIKE '%marketing%'
ORDER BY name;

-- Show all possible location type variations
SELECT DISTINCT type as location_type
FROM locations
WHERE type ILIKE '%head%office%'
ORDER BY type;
