-- Create test pest requests for regional location if none exist
-- First check what exists
SELECT 'Current pest requests:' as info;
SELECT pr.id, pr.location_id, l.name as location_name, l.type as location_type, pr.requested_by
FROM pest_requests pr
LEFT JOIN locations l ON pr.location_id = l.id
ORDER BY pr.id;

SELECT 'User OHEMENG APPIAH info:' as info;
SELECT 
    up.id,
    up.full_name,
    up.location_id,
    l.name as location_name,
    l.type as location_type,
    r.name as role_name
FROM user_profiles up
LEFT JOIN locations l ON up.location_id = l.id
LEFT JOIN roles r ON up.role_id = r.id
WHERE up.id = '84289128-9479-4229-be07-9425486bf6a9';

SELECT 'All locations:' as info;
SELECT id, name, type FROM locations ORDER BY type, name;

-- If needed, create a test pest request for location_id 23
-- First check if location 23 exists
SELECT 'Location 23 info:' as info;
SELECT * FROM locations WHERE id = 23;
