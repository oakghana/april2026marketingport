-- ============================================================================
-- COMPREHENSIVE DATA CLEANUP SCRIPT
-- ============================================================================
-- Purpose: Delete all pest requests, estimates, invoices, and related data
-- Use Case: Fresh start for testing after schema fixes and feature updates
-- Date: November 6, 2025
-- 
-- WARNING: This will permanently delete ALL data from these tables!
-- Make sure you have a backup if needed before running this script.
-- ============================================================================

-- Step 1: Disable foreign key checks temporarily (if your database supports it)
-- For Supabase/PostgreSQL, we'll delete in the correct order instead

BEGIN;

-- ============================================================================
-- PART 1: Delete related/dependent data first
-- ============================================================================

-- 1. Delete all payments (depends on invoices)
DELETE FROM payments;
RAISE NOTICE 'Deleted all payments';

-- 2. Delete all marketing team assignments (depends on pest_requests)
DELETE FROM marketing_team_assignments;
RAISE NOTICE 'Deleted all marketing team assignments';

-- 3. Delete all estimate line items (if you have a separate table for them)
-- Note: If line items are in JSONB, this is not needed
-- DELETE FROM estimate_line_items;

-- 4. Delete all pest request services (depends on pest_requests)
DELETE FROM pest_request_services;
RAISE NOTICE 'Deleted all pest request services';

-- 5. Delete all notifications related to these entities
DELETE FROM notifications 
WHERE entity_type IN ('pest_request', 'estimate', 'invoice', 'payment');
RAISE NOTICE 'Deleted all related notifications';

-- 6. Delete audit logs for these entities (optional - keep for history)
-- DELETE FROM audit_logs 
-- WHERE table_name IN ('pest_requests', 'estimates_table', 'invoices', 'payments');
-- RAISE NOTICE 'Deleted all related audit logs';

-- ============================================================================
-- PART 2: Delete main tables in correct order (respecting foreign keys)
-- ============================================================================

-- 7. Delete all invoices (depends on estimates_table, clients)
DELETE FROM invoices;
RAISE NOTICE 'Deleted all invoices';

-- 8. Delete all estimates (depends on pest_requests, clients)
DELETE FROM estimates_table;
RAISE NOTICE 'Deleted all estimates';

-- 9. Delete all pest requests (the root entity)
DELETE FROM pest_requests;
RAISE NOTICE 'Deleted all pest requests';

-- ============================================================================
-- PART 3: Optional - Delete test clients (if you want to start completely fresh)
-- ============================================================================

-- Uncomment the following lines if you also want to delete all clients
-- WARNING: This will delete ALL clients, including real ones if any exist!

-- DELETE FROM clients;
-- RAISE NOTICE 'Deleted all clients';

-- ============================================================================
-- PART 4: Reset sequences (optional - for clean IDs starting from 1)
-- ============================================================================

-- Reset auto-increment sequences to start from 1 again
-- This ensures new records start with ID 1, 2, 3, etc.

ALTER SEQUENCE IF EXISTS pest_requests_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS estimates_table_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS invoices_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS payments_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS clients_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS pest_request_services_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS marketing_team_assignments_id_seq RESTART WITH 1;

RAISE NOTICE 'Reset all ID sequences to start from 1';

-- ============================================================================
-- PART 5: Verify cleanup
-- ============================================================================

-- Count remaining records in each table
DO $$
DECLARE
    pest_count INTEGER;
    estimate_count INTEGER;
    invoice_count INTEGER;
    payment_count INTEGER;
    service_count INTEGER;
    assignment_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO pest_count FROM pest_requests;
    SELECT COUNT(*) INTO estimate_count FROM estimates_table;
    SELECT COUNT(*) INTO invoice_count FROM invoices;
    SELECT COUNT(*) INTO payment_count FROM payments;
    SELECT COUNT(*) INTO service_count FROM pest_request_services;
    SELECT COUNT(*) INTO assignment_count FROM marketing_team_assignments;
    
    RAISE NOTICE '=== CLEANUP VERIFICATION ===';
    RAISE NOTICE 'Pest Requests remaining: %', pest_count;
    RAISE NOTICE 'Estimates remaining: %', estimate_count;
    RAISE NOTICE 'Invoices remaining: %', invoice_count;
    RAISE NOTICE 'Payments remaining: %', payment_count;
    RAISE NOTICE 'Pest Services remaining: %', service_count;
    RAISE NOTICE 'Assignments remaining: %', assignment_count;
    
    IF pest_count = 0 AND estimate_count = 0 AND invoice_count = 0 THEN
        RAISE NOTICE 'SUCCESS: All data cleaned successfully!';
    ELSE
        RAISE WARNING 'Some records still exist. Check foreign key constraints.';
    END IF;
END $$;

-- Commit the transaction
COMMIT;

RAISE NOTICE '=== CLEANUP COMPLETE ===';
RAISE NOTICE 'You can now start entering new pest requests from scratch.';
RAISE NOTICE 'All IDs will start from 1 for clean testing.';
