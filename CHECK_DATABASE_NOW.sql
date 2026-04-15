-- =====================================================
-- URGENT: CHECK YOUR DATABASE STATUS NOW
-- =====================================================
-- Copy this ENTIRE query and run it in Supabase SQL Editor
-- This will tell you EXACTLY what's missing
-- =====================================================

-- Check if locations table has data
SELECT 
  'LOCATIONS TABLE' as check_type,
  COUNT(*) as row_count,
  CASE 
    WHEN COUNT(*) = 0 THEN '❌ EMPTY - You MUST run scripts/add-ghana-locations.sql'
    WHEN COUNT(*) < 21 THEN '⚠️ INCOMPLETE - Should have 21 locations'
    ELSE '✅ OK'
  END as status
FROM locations
UNION ALL

-- Check if departments table has data
SELECT 
  'DEPARTMENTS TABLE',
  COUNT(*),
  CASE 
    WHEN COUNT(*) = 0 THEN '❌ EMPTY - You MUST run scripts/add-qcc-departments.sql'
    WHEN COUNT(*) < 9 THEN '⚠️ INCOMPLETE - Should have 9 departments'
    ELSE '✅ OK'
  END
FROM departments
UNION ALL

-- Check if roles table has client role
SELECT 
  'ROLES TABLE (client)',
  COUNT(*),
  CASE 
    WHEN COUNT(*) = 0 THEN '❌ CLIENT ROLE MISSING - Registration will fail!'
    ELSE '✅ OK'
  END
FROM roles
WHERE name = 'client'
UNION ALL

-- Check if Tema Port exists
SELECT 
  'TEMA PORT LOCATION',
  COUNT(*),
  CASE 
    WHEN COUNT(*) = 0 THEN '❌ TEMA PORT MISSING - Run add-ghana-locations.sql'
    ELSE '✅ OK - Tema Port exists'
  END
FROM locations
WHERE name = 'Tema Port';

-- =====================================================
-- WHAT TO DO BASED ON RESULTS:
-- =====================================================
-- If LOCATIONS shows ❌ or ⚠️:
--   → Run scripts/add-ghana-locations.sql in Supabase SQL Editor
--
-- If DEPARTMENTS shows ❌ or ⚠️:
--   → Run scripts/add-qcc-departments.sql in Supabase SQL Editor
--
-- If CLIENT ROLE shows ❌:
--   → Check your base setup scripts for roles table
--
-- After running scripts, try registration again!
-- =====================================================
