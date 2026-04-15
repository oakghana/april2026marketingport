-- =====================================================
-- Sync Supabase auth.users into public.user_profiles
-- Run this AFTER executing 00-master-setup.sql.
-- It recreates any missing profile rows from auth metadata
-- and skips ohemengappiah@qccgh.com (already seeded manually).
-- =====================================================

WITH defaults AS (
  SELECT
    (SELECT id FROM public.roles WHERE name = 'staff' LIMIT 1) AS default_role_id,
    (SELECT id FROM public.departments ORDER BY id LIMIT 1) AS default_department_id,
    (SELECT id FROM public.locations ORDER BY id LIMIT 1) AS default_location_id
)
INSERT INTO public.user_profiles (
  id,
  email,
  full_name,
  phone,
  staff_number,
  role_id,
  department_id,
  location_id,
  rank,
  user_type,
  head_of_department_id,
  is_active,
  created_at,
  updated_at
)
SELECT
  au.id,
  LOWER(au.email) AS email,
  COALESCE(
    NULLIF(au.raw_user_meta_data->>'full_name', ''),
    INITCAP(split_part(au.email, '@', 1))
  ) AS full_name,
  NULLIF(au.raw_user_meta_data->>'phone', '') AS phone,
  NULLIF(au.raw_user_meta_data->>'staff_number', '') AS staff_number,
  COALESCE(
    (SELECT id FROM public.roles WHERE name = NULLIF(au.raw_user_meta_data->>'role_name', '') LIMIT 1),
    d.default_role_id
  ) AS role_id,
  COALESCE(
    NULLIF((au.raw_user_meta_data->>'department_id')::INTEGER, 0),
    d.default_department_id
  ) AS department_id,
  COALESCE(
    NULLIF((au.raw_user_meta_data->>'location_id')::INTEGER, 0),
    d.default_location_id
  ) AS location_id,
  NULLIF(au.raw_user_meta_data->>'rank', '') AS rank,
  COALESCE(NULLIF(au.raw_user_meta_data->>'user_type', ''), 'staff') AS user_type,
  NULLIF((au.raw_user_meta_data->>'head_of_department_id')::UUID, NULL) AS head_of_department_id,
  COALESCE((au.raw_user_meta_data->>'is_active')::BOOLEAN, true) AS is_active,
  NOW() AS created_at,
  NOW() AS updated_at
FROM auth.users au
CROSS JOIN defaults d
LEFT JOIN public.user_profiles up ON up.id = au.id
WHERE up.id IS NULL
  AND au.email <> 'ohemengappiah@qccgh.com';

-- Optional: review inserted rows
SELECT email, full_name, role_id, department_id, location_id
FROM public.user_profiles
ORDER BY created_at DESC;
