-- ============================================================================
-- TABLE SCHEMA VALIDATION AND FIX SCRIPT
-- ============================================================================
-- Purpose: Check for missing columns and fix schema issues
-- Date: November 6, 2025
-- ============================================================================

-- This script will:
-- 1. Check if required columns exist in each table
-- 2. Add missing columns if needed
-- 3. Verify JSONB fields are properly set up
-- ============================================================================

BEGIN;

-- ============================================================================
-- PART 1: Check and fix INVOICES table
-- ============================================================================

-- Check if paid_amount column exists (it should NOT exist - we calculate dynamically)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' AND column_name = 'paid_amount'
    ) THEN
        -- Drop paid_amount if it exists (we calculate from payments table instead)
        ALTER TABLE invoices DROP COLUMN IF EXISTS paid_amount;
        RAISE NOTICE 'FIXED: Dropped paid_amount column from invoices (calculated dynamically)';
    ELSE
        RAISE NOTICE 'OK: invoices table does not have paid_amount column (correct)';
    END IF;
END $$;

-- Verify invoices has line_items JSONB column
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' AND column_name = 'line_items' AND data_type = 'jsonb'
    ) THEN
        ALTER TABLE invoices ADD COLUMN IF NOT EXISTS line_items JSONB DEFAULT '[]'::jsonb;
        RAISE NOTICE 'FIXED: Added line_items JSONB column to invoices';
    ELSE
        RAISE NOTICE 'OK: invoices.line_items JSONB exists';
    END IF;
END $$;

-- Verify invoices has extra JSONB column
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' AND column_name = 'extra' AND data_type = 'jsonb'
    ) THEN
        ALTER TABLE invoices ADD COLUMN IF NOT EXISTS extra JSONB DEFAULT '{}'::jsonb;
        RAISE NOTICE 'FIXED: Added extra JSONB column to invoices';
    ELSE
        RAISE NOTICE 'OK: invoices.extra JSONB exists';
    END IF;
END $$;

-- Check if invoices has the old schema columns that should be in JSONB
DO $$
BEGIN
    -- These columns should NOT exist as direct columns (should be in extra JSONB)
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' AND column_name IN ('jcr_number', 'location_id', 'prepared_by')
        AND column_name NOT IN (SELECT column_name FROM information_schema.columns WHERE table_name = 'invoices' AND data_type = 'jsonb')
    ) THEN
        RAISE NOTICE 'WARNING: Found old schema columns (jcr_number/location_id/prepared_by) as direct columns';
        RAISE NOTICE 'These should be in extra JSONB field. Migration may be needed.';
    ELSE
        RAISE NOTICE 'OK: No conflicting direct columns found in invoices';
    END IF;
END $$;

-- ============================================================================
-- PART 2: Check and fix PAYMENTS table
-- ============================================================================

-- Check if notes column exists (it should NOT exist)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' AND column_name = 'notes'
    ) THEN
        ALTER TABLE payments DROP COLUMN IF EXISTS notes;
        RAISE NOTICE 'FIXED: Dropped notes column from payments (not in schema)';
    ELSE
        RAISE NOTICE 'OK: payments table does not have notes column';
    END IF;
END $$;

-- Verify payments has required columns
DO $$
DECLARE
    missing_cols TEXT[] := ARRAY[]::TEXT[];
BEGIN
    -- Check for required columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payments' AND column_name = 'payment_number') THEN
        missing_cols := array_append(missing_cols, 'payment_number');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payments' AND column_name = 'invoice_id') THEN
        missing_cols := array_append(missing_cols, 'invoice_id');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payments' AND column_name = 'amount') THEN
        missing_cols := array_append(missing_cols, 'amount');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payments' AND column_name = 'payment_date') THEN
        missing_cols := array_append(missing_cols, 'payment_date');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payments' AND column_name = 'payment_method') THEN
        missing_cols := array_append(missing_cols, 'payment_method');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payments' AND column_name = 'reference_number') THEN
        missing_cols := array_append(missing_cols, 'reference_number');
    END IF;
    
    IF array_length(missing_cols, 1) > 0 THEN
        RAISE WARNING 'MISSING COLUMNS in payments: %', array_to_string(missing_cols, ', ');
    ELSE
        RAISE NOTICE 'OK: All required columns exist in payments table';
    END IF;
END $$;

-- ============================================================================
-- PART 3: Check ESTIMATES_TABLE
-- ============================================================================

-- Verify estimates_table has required columns
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'client_id') THEN
        ALTER TABLE estimates_table ADD COLUMN client_id UUID REFERENCES clients(id);
        RAISE NOTICE 'FIXED: Added client_id column to estimates_table';
    ELSE
        RAISE NOTICE 'OK: estimates_table.client_id exists';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'jcr_number') THEN
        ALTER TABLE estimates_table ADD COLUMN jcr_number VARCHAR(100);
        RAISE NOTICE 'FIXED: Added jcr_number column to estimates_table';
    ELSE
        RAISE NOTICE 'OK: estimates_table.jcr_number exists';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'estimates_table' AND column_name = 'invoice_generated') THEN
        ALTER TABLE estimates_table ADD COLUMN invoice_generated BOOLEAN DEFAULT false;
        RAISE NOTICE 'FIXED: Added invoice_generated column to estimates_table';
    ELSE
        RAISE NOTICE 'OK: estimates_table.invoice_generated exists';
    END IF;
END $$;

-- ============================================================================
-- PART 4: Check PEST_REQUESTS table
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pest_requests' AND column_name = 'client_id') THEN
        ALTER TABLE pest_requests ADD COLUMN client_id UUID REFERENCES clients(id);
        RAISE NOTICE 'FIXED: Added client_id column to pest_requests';
    ELSE
        RAISE NOTICE 'OK: pest_requests.client_id exists';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pest_requests' AND column_name = 'location_id') THEN
        ALTER TABLE pest_requests ADD COLUMN location_id INTEGER REFERENCES locations(id);
        RAISE NOTICE 'FIXED: Added location_id column to pest_requests';
    ELSE
        RAISE NOTICE 'OK: pest_requests.location_id exists';
    END IF;
END $$;

-- ============================================================================
-- PART 5: Check AUDIT_LOGS table
-- ============================================================================

DO $$
BEGIN
    -- Check if old_values column exists (some versions might not have it)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'audit_logs' AND column_name = 'old_values'
    ) THEN
        ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS old_values JSONB;
        RAISE NOTICE 'FIXED: Added old_values column to audit_logs';
    ELSE
        RAISE NOTICE 'OK: audit_logs.old_values exists';
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'audit_logs' AND column_name = 'new_values'
    ) THEN
        ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS new_values JSONB;
        RAISE NOTICE 'FIXED: Added new_values column to audit_logs';
    ELSE
        RAISE NOTICE 'OK: audit_logs.new_values exists';
    END IF;
END $$;

-- ============================================================================
-- PART 6: Final Schema Report
-- ============================================================================

DO $$
DECLARE
    report TEXT := E'\n=== SCHEMA VALIDATION REPORT ===\n\n';
BEGIN
    -- Invoices table
    report := report || 'INVOICES TABLE:' || E'\n';
    report := report || '  - line_items (JSONB): ' || CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='invoices' AND column_name='line_items' AND data_type='jsonb') THEN '✓' ELSE '✗' END || E'\n';
    report := report || '  - extra (JSONB): ' || CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='invoices' AND column_name='extra' AND data_type='jsonb') THEN '✓' ELSE '✗' END || E'\n';
    report := report || '  - paid_amount: ' || CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='invoices' AND column_name='paid_amount') THEN '✗ (should not exist)' ELSE '✓ (correctly absent)' END || E'\n';
    
    -- Payments table
    report := report || E'\nPAYMENTS TABLE:' || E'\n';
    report := report || '  - payment_number: ' || CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='payments' AND column_name='payment_number') THEN '✓' ELSE '✗' END || E'\n';
    report := report || '  - invoice_id: ' || CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='payments' AND column_name='invoice_id') THEN '✓' ELSE '✗' END || E'\n';
    report := report || '  - amount: ' || CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='payments' AND column_name='amount') THEN '✓' ELSE '✗' END || E'\n';
    report := report || '  - payment_method: ' || CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='payments' AND column_name='payment_method') THEN '✓' ELSE '✗' END || E'\n';
    report := report || '  - notes: ' || CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='payments' AND column_name='notes') THEN '✗ (should not exist)' ELSE '✓ (correctly absent)' END || E'\n';
    
    -- Estimates table
    report := report || E'\nESTIMATES_TABLE:' || E'\n';
    report := report || '  - client_id: ' || CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='estimates_table' AND column_name='client_id') THEN '✓' ELSE '✗' END || E'\n';
    report := report || '  - jcr_number: ' || CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='estimates_table' AND column_name='jcr_number') THEN '✓' ELSE '✗' END || E'\n';
    report := report || '  - invoice_generated: ' || CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='estimates_table' AND column_name='invoice_generated') THEN '✓' ELSE '✗' END || E'\n';
    
    -- Pest requests table
    report := report || E'\nPEST_REQUESTS TABLE:' || E'\n';
    report := report || '  - client_id: ' || CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pest_requests' AND column_name='client_id') THEN '✓' ELSE '✗' END || E'\n';
    report := report || '  - location_id: ' || CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='pest_requests' AND column_name='location_id') THEN '✓' ELSE '✗' END || E'\n';
    
    RAISE NOTICE '%', report;
    RAISE NOTICE '=== END OF REPORT ===';
END $$;

COMMIT;

RAISE NOTICE 'Schema validation and fixes complete!';
