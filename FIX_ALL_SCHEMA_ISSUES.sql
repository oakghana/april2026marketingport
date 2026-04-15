-- MASTER FIX SCRIPT FOR INVOICES AND PAYMENTS TABLES
-- Run this script to fix all schema issues preventing invoice creation and payment recording

-- ========================================
-- PART 1: FIX INVOICES TABLE
-- ========================================

-- 1. Add location_id column to invoices (CRITICAL - this is missing!)
-- Note: locations.id is INTEGER type, so location_id must be INTEGER
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' 
        AND column_name = 'location_id'
    ) THEN
        ALTER TABLE invoices ADD COLUMN location_id INTEGER REFERENCES locations(id);
        RAISE NOTICE '✓ Added location_id column to invoices table';
    ELSE
        RAISE NOTICE '✓ location_id column already exists in invoices table';
    END IF;
END $$;

-- 2. Add discount_percentage and discount_amount to invoices
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' 
        AND column_name = 'discount_percentage'
    ) THEN
        ALTER TABLE invoices ADD COLUMN discount_percentage DECIMAL(5, 2) DEFAULT 0;
        RAISE NOTICE '✓ Added discount_percentage column to invoices table';
    ELSE
        RAISE NOTICE '✓ discount_percentage column already exists in invoices table';
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' 
        AND column_name = 'discount_amount'
    ) THEN
        ALTER TABLE invoices ADD COLUMN discount_amount DECIMAL(12, 2) DEFAULT 0;
        RAISE NOTICE '✓ Added discount_amount column to invoices table';
    ELSE
        RAISE NOTICE '✓ discount_amount column already exists in invoices table';
    END IF;
    
    -- Ensure client_id can be NULL (allow invoices with just client_name)
    -- This allows creating invoices when client_id is not available but client name/email are provided
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' 
        AND column_name = 'client_id'
        AND is_nullable = 'NO'
    ) THEN
        ALTER TABLE invoices ALTER COLUMN client_id DROP NOT NULL;
        RAISE NOTICE '✓ Made client_id nullable in invoices table (allows manual client entry)';
    ELSE
        RAISE NOTICE '✓ client_id is already nullable in invoices table';
    END IF;
END $$;

-- ========================================
-- PART 2: FIX PAYMENTS TABLE
-- ========================================

-- 3. Fix amount/amount_paid column in payments (CRITICAL for payment recording!)
DO $$ 
BEGIN
    -- Check if both 'amount' and 'amount_paid' columns exist
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'amount'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'amount_paid'
    ) THEN
        -- Both exist - drop the old 'amount' column and keep 'amount_paid'
        ALTER TABLE payments DROP COLUMN amount;
        RAISE NOTICE '✓ Dropped duplicate amount column (keeping amount_paid) in payments table';
    ELSIF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'amount'
    ) THEN
        -- Only 'amount' exists - rename it to 'amount_paid'
        ALTER TABLE payments RENAME COLUMN amount TO amount_paid;
        RAISE NOTICE '✓ Renamed amount column to amount_paid in payments table';
    ELSIF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'amount_paid'
    ) THEN
        -- Neither exists - add amount_paid
        ALTER TABLE payments ADD COLUMN amount_paid DECIMAL(12, 2) NOT NULL DEFAULT 0;
        RAISE NOTICE '✓ Added amount_paid column to payments table';
    ELSE
        RAISE NOTICE '✓ amount_paid column already exists in payments table';
    END IF;
END $$;

-- 4. Ensure client_id and invoice_id exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'client_id'
    ) THEN
        -- Use INTEGER to match clients table
        ALTER TABLE payments ADD COLUMN client_id INTEGER REFERENCES clients(id);
        RAISE NOTICE '✓ Added client_id column to payments table';
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'invoice_id'
    ) THEN
        -- Use UUID to match invoices table
        ALTER TABLE payments ADD COLUMN invoice_id UUID REFERENCES invoices(id);
        RAISE NOTICE '✓ Added invoice_id column to payments table';
    END IF;
END $$;

-- 5. Add other required payment columns
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'payment_method'
    ) THEN
        ALTER TABLE payments ADD COLUMN payment_method VARCHAR(50);
        RAISE NOTICE '✓ Added payment_method column to payments table';
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'reference_number'
    ) THEN
        ALTER TABLE payments ADD COLUMN reference_number VARCHAR(100);
        RAISE NOTICE '✓ Added reference_number column to payments table';
    END IF;
    
    -- Handle processed_by column (might be named created_by in old schema)
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'created_by'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'processed_by'
    ) THEN
        -- Rename created_by to processed_by to match API expectations
        ALTER TABLE payments RENAME COLUMN created_by TO processed_by;
        RAISE NOTICE '✓ Renamed created_by column to processed_by in payments table';
    ELSIF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'processed_by'
    ) THEN
        ALTER TABLE payments ADD COLUMN processed_by UUID REFERENCES user_profiles(id);
        RAISE NOTICE '✓ Added processed_by column to payments table';
    ELSE
        RAISE NOTICE '✓ processed_by column already exists in payments table';
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'notes'
    ) THEN
        ALTER TABLE payments ADD COLUMN notes TEXT;
        RAISE NOTICE '✓ Added notes column to payments table';
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'location_id'
    ) THEN
        ALTER TABLE payments ADD COLUMN location_id INTEGER REFERENCES locations(id);
        RAISE NOTICE '✓ Added location_id column to payments table';
    END IF;
END $$;

-- ========================================
-- VERIFICATION
-- ========================================

-- Show final invoices schema
SELECT '=== INVOICES TABLE SCHEMA ===' as info;
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'invoices' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Show final payments schema
SELECT '=== PAYMENTS TABLE SCHEMA ===' as info;
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'payments' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check for existing data
SELECT '=== DATA SUMMARY ===' as info;
SELECT 
    (SELECT COUNT(*) FROM invoices) as total_invoices,
    (SELECT COUNT(*) FROM payments) as total_payments;
