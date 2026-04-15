-- Check all existing pest requests and their location information
SELECT 
    pr.id,
    pr.location_id,
    pr.custom_location_name,
    l.name as location_name,
    l.type as location_type,
    pr.requested_by,
    up.full_name as requester_name
FROM pest_requests pr
LEFT JOIN locations l ON pr.location_id = l.id
LEFT JOIN user_profiles up ON pr.requested_by = up.id
ORDER BY pr.id;

-- Check all locations
SELECT 
    id, 
    name, 
    type, 
    address 
FROM locations 
ORDER BY type, name;

-- Check user profile for OHEMENG APPIAH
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
WHERE up.full_name ILIKE '%OHEMENG%APPIAH%' OR up.email ILIKE '%ohemeng%';
