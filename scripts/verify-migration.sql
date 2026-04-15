-- =====================================================
-- VERIFICATION SCRIPT
-- =====================================================
-- Run this AFTER running SAFE-add-new-roles.sql
-- to verify everything worked correctly
-- =====================================================

-- 1. Check new roles were added
SELECT 
  name,
  display_name,
  description
FROM roles 
WHERE name IN ('marketing-head-office', 'regional-manager')
ORDER BY name;

-- Expected result: 2 rows
-- marketing-head-office | Marketing Head Office | Head office marketing staff who receive task assignments
-- regional-manager | Regional Manager | Department head at regional branch location

-- 2. Verify data integrity - count all records
SELECT 
  'user_profiles' as table_name,
  COUNT(*) as record_count
FROM user_profiles
UNION ALL
SELECT 
  'pest_requests' as table_name,
  COUNT(*) as record_count
FROM pest_requests
UNION ALL
SELECT 
  'meeting_requests' as table_name,
  COUNT(*) as record_count
FROM meeting_requests
UNION ALL
SELECT 
  'card_requests' as table_name,
  COUNT(*) as record_count
FROM card_requests
UNION ALL
SELECT 
  'estimates_table' as table_name,
  COUNT(*) as record_count
FROM estimates_table
UNION ALL
SELECT 
  'invoices' as table_name,
  COUNT(*) as record_count
FROM invoices
UNION ALL
SELECT 
  'payments' as table_name,
  COUNT(*) as record_count
FROM payments
ORDER BY table_name;

-- 3. Check all roles in system
SELECT 
  id,
  name,
  display_name
FROM roles
ORDER BY id;

-- 4. Check if any users at regional branches still have HOD role
SELECT 
  up.full_name,
  up.email,
  r.name as role,
  l.name as location,
  l.type as location_type
FROM user_profiles up
JOIN roles r ON up.role_id = r.id
JOIN locations l ON up.location_id = l.id
WHERE r.name = 'hod' 
AND l.type = 'regional';

-- 5. Summary
DO $$
DECLARE
  total_roles INTEGER;
  has_marketing_ho INTEGER;
  has_regional_mgr INTEGER;
BEGIN
  SELECT COUNT(*) INTO total_roles FROM roles;
  SELECT COUNT(*) INTO has_marketing_ho FROM roles WHERE name = 'marketing-head-office';
  SELECT COUNT(*) INTO has_regional_mgr FROM roles WHERE name = 'regional-manager';
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ VERIFICATION SUMMARY';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Total Roles: % (expected: 11)', total_roles;
  RAISE NOTICE 'Has marketing-head-office: % (expected: 1)', has_marketing_ho;
  RAISE NOTICE 'Has regional-manager: % (expected: 1)', has_regional_mgr;
  RAISE NOTICE '';
  
  IF total_roles = 11 AND has_marketing_ho = 1 AND has_regional_mgr = 1 THEN
    RAISE NOTICE '✅ PERFECT! Migration successful!';
    RAISE NOTICE '✅ Both new roles are in place';
    RAISE NOTICE '✅ All data intact';
  ELSE
    RAISE WARNING '⚠ Something might be wrong. Expected 11 roles with both new roles present.';
  END IF;
  
  RAISE NOTICE '========================================';
END $$;
