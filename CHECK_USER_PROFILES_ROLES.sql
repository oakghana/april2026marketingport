-- =====================================================
-- Check User Profiles and Roles (SAFE - READ ONLY)
-- =====================================================
-- Run this to see if users have proper role/location assignments

-- Check all active users and their roles/locations
SELECT 
  up.id,
  up.full_name,
  up.email,
  up.role_id,
  up.location_id,
  up.department_id,
  up.is_active,
  r.name as role_name,
  r.display_name as role_display_name,
  l.name as location_name,
  l.type as location_type,
  d.name as department_name
FROM public.user_profiles up
LEFT JOIN public.roles r ON up.role_id = r.id
LEFT JOIN public.locations l ON up.location_id = l.id  
LEFT JOIN public.departments d ON up.department_id = d.id
WHERE up.is_active = true
ORDER BY up.full_name;

-- Check for users without roles
SELECT 
  up.id,
  up.full_name,
  up.email,
  up.role_id,
  'Missing Role' as issue
FROM public.user_profiles up
WHERE up.role_id IS NULL 
   OR NOT EXISTS (SELECT 1 FROM public.roles r WHERE r.id = up.role_id)
   AND up.is_active = true;

-- Check for users without locations  
SELECT 
  up.id,
  up.full_name,
  up.email,
  up.location_id,
  'Missing Location' as issue
FROM public.user_profiles up
WHERE up.location_id IS NULL 
   OR NOT EXISTS (SELECT 1 FROM public.locations l WHERE l.id = up.location_id)
   AND up.is_active = true;

-- Check marketing roles specifically
SELECT 
  up.id,
  up.full_name,
  up.email,
  r.name as role_name,
  l.name as location_name,
  l.type as location_type
FROM public.user_profiles up
JOIN public.roles r ON up.role_id = r.id
LEFT JOIN public.locations l ON up.location_id = l.id
WHERE r.name LIKE '%marketing%'
  AND up.is_active = true
ORDER BY r.name, up.full_name;

-- Check specific user (Erica) by email
SELECT 
  up.id,
  up.full_name,
  up.email,
  up.role_id,
  up.location_id,
  up.department_id,
  up.is_active,
  r.name as role_name,
  r.display_name as role_display_name,
  l.name as location_name,
  l.type as location_type
FROM public.user_profiles up
LEFT JOIN public.roles r ON up.role_id = r.id
LEFT JOIN public.locations l ON up.location_id = l.id
WHERE up.email LIKE '%erica%' OR up.email LIKE '%peprah%'
   OR up.full_name LIKE '%Erica%' OR up.full_name LIKE '%Peprah%';
