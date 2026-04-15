-- =====================================================
-- QUICK DATABASE CHECK
-- Copy this entire query and paste into Supabase SQL Editor
-- =====================================================

SELECT 
  'Locations' as table_name,
  COUNT(*) as total_rows,
  STRING_AGG(name, ', ' ORDER BY name) as sample_names
FROM locations
UNION ALL
SELECT 
  'Departments' as table_name,
  COUNT(*) as total_rows,
  STRING_AGG(name, ', ' ORDER BY name)
FROM departments
UNION ALL
SELECT 
  'Roles' as table_name,
  COUNT(*) as total_rows,
  STRING_AGG(name, ', ' ORDER BY name)
FROM roles
ORDER BY table_name;

-- =====================================================
-- WHAT TO LOOK FOR:
-- =====================================================
-- Locations: Should show 21+ rows (Ghana regions + ports)
-- Departments: Should show 9+ rows (IT, HR, MARKETING, etc.)
-- Roles: Should show 11+ rows including "client"
--
-- If any show 0 or NULL, run the corresponding script:
-- - Locations = 0  → Run add-ghana-locations.sql
-- - Departments = 0 → Run add-qcc-departments.sql
-- =====================================================
