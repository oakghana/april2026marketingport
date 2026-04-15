-- =====================================================
-- DATABASE STATE DIAGNOSTIC
-- =====================================================
-- Run this query in Supabase SQL Editor to check
-- if locations and departments exist
-- =====================================================

-- Check locations table
SELECT 
  'Locations' as table_name,
  COUNT(*) as total_rows,
  COALESCE(STRING_AGG(name, ', ' ORDER BY name), 'NO DATA') as sample_data
FROM locations;

-- Check departments table
SELECT 
  'Departments' as table_name,
  COUNT(*) as total_rows,
  COALESCE(STRING_AGG(name, ', ' ORDER BY name), 'NO DATA') as sample_data
FROM departments;

-- Check roles table
SELECT 
  'Roles' as table_name,
  COUNT(*) as total_rows,
  COALESCE(STRING_AGG(name, ', ' ORDER BY name), 'NO DATA') as sample_data
FROM roles;

-- Check for "client" role specifically
SELECT 
  'Client Role Check' as check_type,
  CASE WHEN EXISTS (SELECT 1 FROM roles WHERE name = 'client') 
    THEN '✅ Client role EXISTS' 
    ELSE '❌ Client role MISSING' 
  END as status,
  (SELECT id FROM roles WHERE name = 'client') as role_id;

-- =====================================================
-- EXPECTED RESULTS:
-- =====================================================
-- If locations shows 0 or NO DATA: Run add-ghana-locations.sql
-- If departments shows 0 or NO DATA: Run add-qcc-departments.sql
-- If client role is MISSING: Check your base migration scripts
-- =====================================================
