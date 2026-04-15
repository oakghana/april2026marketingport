-- =====================================================
-- CLEAR ALL ESTIMATES DATA
-- Run this in Supabase SQL Editor
-- This will remove all estimates to start fresh
-- =====================================================

-- Disable triggers temporarily to avoid cascading issues
SET session_replication_role = replica;

-- Clear all estimates
DELETE FROM estimates_table;

-- Clear any orphaned data in related tables (if exists)
-- Note: pest_control_estimates may have different schema, skip if not needed
-- DELETE FROM pest_control_estimates WHERE id NOT IN (SELECT id FROM estimates_table);

-- Re-enable triggers
SET session_replication_role = DEFAULT;

-- Reset any sequences if needed
-- Note: Estimate numbers are generated via triggers, so no need to reset

-- Verify deletion
SELECT 
  'Estimates Cleared!' as status,
  COUNT(*) as remaining_estimates
FROM estimates_table;

-- Show current pest requests that need estimates
SELECT 
  pr.id,
  pr.request_number,
  pr.client_name,
  pr.status,
  pr.assigned_to,
  up.full_name as assigned_to_name
FROM pest_requests pr
LEFT JOIN user_profiles up ON up.id = pr.assigned_to
WHERE pr.status IN ('pending', 'approved', 'assigned')
ORDER BY pr.created_at DESC;

-- ✅ ALL ESTIMATES CLEARED - READY TO START FRESH
