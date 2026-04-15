-- =====================================================
-- DEBUG: Check pest request and estimate data
-- =====================================================
-- ⚠️ SAFETY: This script is READ-ONLY
-- ✅ No INSERT, UPDATE, DELETE, DROP, or ALTER commands
-- ✅ Safe to run - will NOT modify any data
-- =====================================================

-- 1. Check the pest request status (without current_workflow_stage which may not exist)
SELECT 
  id,
  status,
  location_id,
  created_at
FROM pest_requests
WHERE id = '843fbd90-c0fc-4def-b8c0-faa9b90b66b4';

-- 2. Check if there are any estimates for this pest request
SELECT 
  id,
  estimate_number,
  status,
  pest_request_id,
  created_at,
  prepared_by
FROM estimates_table
WHERE pest_request_id = '843fbd90-c0fc-4def-b8c0-faa9b90b66b4';

-- 3. Check all estimates with sent_to_regional_accounts status
SELECT 
  id,
  estimate_number,
  status,
  pest_request_id,
  created_at
FROM estimates_table
WHERE status = 'sent_to_regional_accounts';

-- 4. Check all pest requests for location_id = 2
SELECT 
  pr.id,
  pr.status,
  pr.location_id,
  l.name as location_name
FROM pest_requests pr
LEFT JOIN locations l ON l.id = pr.location_id
WHERE pr.location_id = 2;

-- 5. Check all estimates linked to location_id = 2 via pest_requests
SELECT 
  e.id,
  e.estimate_number,
  e.status,
  e.pest_request_id,
  pr.location_id,
  l.name as location_name
FROM estimates_table e
LEFT JOIN pest_requests pr ON pr.id = e.pest_request_id
LEFT JOIN locations l ON l.id = pr.location_id
WHERE pr.location_id = 2;

-- 6. Count all estimates in the system
SELECT COUNT(*) as total_estimates FROM estimates_table;
