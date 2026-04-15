-- Check the current structure of pest_requests table and see what data exists
SELECT 
    'pest_requests table structure:' as info,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'pest_requests' 
ORDER BY ordinal_position;

-- Check current pest requests
SELECT 
    'Current pest requests count:' as info,
    COUNT(*) as total_requests
FROM pest_requests;

-- Check pest requests by location
SELECT 
    'Pest requests by location:' as info,
    pr.location_id,
    l.name as location_name,
    l.type as location_type,
    COUNT(*) as request_count
FROM pest_requests pr
LEFT JOIN locations l ON pr.location_id = l.id
GROUP BY pr.location_id, l.name, l.type
ORDER BY pr.location_id;

-- Check OHEMENG APPIAH user details
SELECT 
    'OHEMENG APPIAH details:' as info,
    up.id,
    up.full_name,
    up.email,
    up.location_id,
    l.name as location_name,
    l.type as location_type,
    r.name as role_name
FROM user_profiles up
LEFT JOIN locations l ON up.location_id = l.id
LEFT JOIN roles r ON up.role_id = r.id
WHERE up.id = '84289128-9479-4229-be07-9425486bf6a9';

-- Check all locations
SELECT 
    'All locations:' as info,
    id, 
    name, 
    type
FROM locations 
ORDER BY type, name;

-- Check if there are any requests that SHOULD be visible to regional marketing
SELECT 
    'Requests for location 23:' as info,
    COUNT(*) as count_for_location_23
FROM pest_requests 
WHERE location_id = 23;
