-- =====================================================
-- DIAGNOSTIC: Check Regional Marketing Location Filtering
-- Run this in Supabase SQL Editor to understand the data
-- =====================================================

-- Step 1: Check the regional marketing user's location
SELECT 
  '🔍 Regional Marketing User Profile' as section,
  up.id as user_id,
  up.full_name,
  up.email,
  r.name as role_name,
  l.id as location_id,
  l.name as location_name,
  l.type as location_type
FROM user_profiles up
LEFT JOIN roles r ON up.role_id = r.id
LEFT JOIN locations l ON up.location_id = l.id
WHERE r.name LIKE '%regional%' OR r.name LIKE '%marketing%'
ORDER BY r.name;

-- Step 2: Check all pest requests and their locations
SELECT 
  '📋 All Pest Requests with Locations' as section,
  pr.id as request_id,
  pr.status,
  pr.created_at,
  pr.location_id,
  l.name as location_name,
  l.type as location_type,
  up.full_name as requested_by_name
FROM pest_requests pr
LEFT JOIN locations l ON pr.location_id = l.id
LEFT JOIN user_profiles up ON pr.requested_by = up.id
ORDER BY pr.created_at DESC;

-- Step 3: Group pest requests by location
SELECT 
  '📊 Requests Count by Location' as section,
  l.id as location_id,
  l.name as location_name,
  l.type as location_type,
  COUNT(pr.id) as request_count
FROM locations l
LEFT JOIN pest_requests pr ON pr.location_id = l.id
GROUP BY l.id, l.name, l.type
ORDER BY request_count DESC;

-- Step 4: Find the specific issue - requests without location_id
SELECT 
  '⚠️ Requests WITHOUT location_id (CRITICAL ISSUE)' as section,
  pr.id as request_id,
  pr.status,
  pr.created_at,
  pr.location_id,
  up.full_name as requested_by_name,
  c.name as client_name,
  c.location_id as client_location_id,
  cl.name as client_location_name
FROM pest_requests pr
LEFT JOIN user_profiles up ON pr.requested_by = up.id
LEFT JOIN clients c ON pr.client_id = c.id
LEFT JOIN locations cl ON c.location_id = cl.id
WHERE pr.location_id IS NULL
ORDER BY pr.created_at DESC;

-- Step 5: Check if requests have incorrect location_id
-- Compare pest_request.location_id with client.location_id
SELECT 
  '🔍 Location Mismatch Check' as section,
  pr.id as request_id,
  pr.location_id as request_location_id,
  rl.name as request_location_name,
  c.location_id as client_location_id,
  cl.name as client_location_name,
  CASE 
    WHEN pr.location_id = c.location_id THEN '✅ Match'
    WHEN pr.location_id IS NULL THEN '❌ Request has no location'
    WHEN c.location_id IS NULL THEN '⚠️ Client has no location'
    ELSE '❌ Mismatch'
  END as status
FROM pest_requests pr
LEFT JOIN clients c ON pr.client_id = c.id
LEFT JOIN locations rl ON pr.location_id = rl.id
LEFT JOIN locations cl ON c.location_id = cl.id
ORDER BY pr.created_at DESC;

-- Step 6: Get the Tema Port location ID
SELECT 
  '📍 Tema Port Location Details' as section,
  id as location_id,
  name as location_name,
  type as location_type,
  region
FROM locations
WHERE name ILIKE '%tema%' OR name ILIKE '%port%';

-- Step 7: Count requests at Tema Port
SELECT 
  '🎯 Tema Port Request Count' as section,
  l.id as location_id,
  l.name as location_name,
  COUNT(pr.id) as request_count
FROM locations l
LEFT JOIN pest_requests pr ON pr.location_id = l.id
WHERE l.name ILIKE '%tema%' OR l.name ILIKE '%port%'
GROUP BY l.id, l.name;

-- =====================================================
-- SOLUTION RECOMMENDATIONS
-- =====================================================

-- If requests have NULL location_id, run this to fix:
/*
UPDATE pest_requests pr
SET location_id = c.location_id
FROM clients c
WHERE pr.client_id = c.id
AND pr.location_id IS NULL
AND c.location_id IS NOT NULL;
*/

-- If Tema Port should only have 1 request, check:
/*
SELECT 
  pr.id,
  pr.status,
  pr.created_at,
  pr.location_id,
  l.name as location_name,
  up.full_name as requested_by
FROM pest_requests pr
LEFT JOIN locations l ON pr.location_id = l.id
LEFT JOIN user_profiles up ON pr.requested_by = up.id
WHERE l.name ILIKE '%tema%'
ORDER BY pr.created_at DESC;
*/
