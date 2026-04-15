-- =====================================================
-- COMPREHENSIVE FIX FOR ESTIMATES AND CHEMICALS
-- Run this in Supabase SQL Editor
-- =====================================================

-- 1. Add ALL missing columns to estimates_table
ALTER TABLE estimates_table 
ADD COLUMN IF NOT EXISTS chemicals_used JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS commission_percentage DECIMAL(5, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS commission_amount DECIMAL(10, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS discount_percentage DECIMAL(5, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS subtotal DECIMAL(10, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS invoice_generated BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS prepared_by UUID REFERENCES user_profiles(id),
ADD COLUMN IF NOT EXISTS target_accounts_type VARCHAR(50),
ADD COLUMN IF NOT EXISTS ready_for_accounts BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS ho_marketing_requires_approval BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS ho_marketing_approval_status VARCHAR(20) DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS ho_marketing_approved_by UUID REFERENCES user_profiles(id),
ADD COLUMN IF NOT EXISTS ho_marketing_approved_at TIMESTAMP WITH TIME ZONE;

COMMENT ON COLUMN estimates_table.chemicals_used IS 'Array of chemical items with details: chemical_id, chemical_name, quantity, unit, unit_cost, total_cost, against';
COMMENT ON COLUMN estimates_table.commission_percentage IS 'Commission percentage (0-100)';
COMMENT ON COLUMN estimates_table.commission_amount IS 'Calculated commission amount based on commission_percentage';
COMMENT ON COLUMN estimates_table.discount_percentage IS 'Discount percentage (0-100)';
COMMENT ON COLUMN estimates_table.discount_amount IS 'Calculated discount amount based on discount_percentage';
COMMENT ON COLUMN estimates_table.subtotal IS 'Subtotal before discount and commission';
COMMENT ON COLUMN estimates_table.invoice_generated IS 'Whether an invoice has been generated from this estimate';
COMMENT ON COLUMN estimates_table.prepared_by IS 'User ID who prepared the estimate';
COMMENT ON COLUMN estimates_table.target_accounts_type IS 'Target accounts department: head-office-accounts or regional-accounts';
COMMENT ON COLUMN estimates_table.ready_for_accounts IS 'Whether estimate is ready to be sent to accounts';
COMMENT ON COLUMN estimates_table.ho_marketing_requires_approval IS 'Whether this estimate requires Head Office Marketing approval';
COMMENT ON COLUMN estimates_table.ho_marketing_approval_status IS 'Approval status: pending, approved, rejected';
COMMENT ON COLUMN estimates_table.ho_marketing_approved_by IS 'User ID who approved the estimate';
COMMENT ON COLUMN estimates_table.ho_marketing_approved_at IS 'Timestamp when estimate was approved';

CREATE INDEX IF NOT EXISTS idx_estimates_chemicals_used ON estimates_table USING GIN (chemicals_used);

-- 2. Add is_active column to chemicals table
ALTER TABLE chemicals 
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

COMMENT ON COLUMN chemicals.is_active IS 'Whether the chemical is active and available for use in estimates';

CREATE INDEX IF NOT EXISTS idx_chemicals_active ON chemicals (is_active) WHERE is_active = true;

-- 3. Set all existing chemicals to active
UPDATE chemicals 
SET is_active = true 
WHERE is_active IS NULL;

-- 4. Verify the changes
SELECT 'estimates_table.chemicals_used' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'estimates_table' 
        AND column_name = 'chemicals_used'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 'estimates_table.commission_percentage' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'estimates_table' 
        AND column_name = 'commission_percentage'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 'estimates_table.commission_amount' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'estimates_table' 
        AND column_name = 'commission_amount'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 'estimates_table.discount_percentage' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'estimates_table' 
        AND column_name = 'discount_percentage'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 'estimates_table.discount_amount' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'estimates_table' 
        AND column_name = 'discount_amount'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 'estimates_table.subtotal' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'estimates_table' 
        AND column_name = 'subtotal'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 'estimates_table.invoice_generated' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'estimates_table' 
        AND column_name = 'invoice_generated'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 'estimates_table.prepared_by' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'estimates_table' 
        AND column_name = 'prepared_by'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 'estimates_table.target_accounts_type' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'estimates_table' 
        AND column_name = 'target_accounts_type'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 'estimates_table.ready_for_accounts' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'estimates_table' 
        AND column_name = 'ready_for_accounts'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 'estimates_table.ho_marketing_requires_approval' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'estimates_table' 
        AND column_name = 'ho_marketing_requires_approval'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 'estimates_table.ho_marketing_approval_status' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'estimates_table' 
        AND column_name = 'ho_marketing_approval_status'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 'estimates_table.ho_marketing_approved_by' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'estimates_table' 
        AND column_name = 'ho_marketing_approved_by'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 'estimates_table.ho_marketing_approved_at' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'estimates_table' 
        AND column_name = 'ho_marketing_approved_at'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
UNION ALL
SELECT 'chemicals.is_active' as check_type,
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'chemicals' 
        AND column_name = 'is_active'
    ) THEN '✅ EXISTS' ELSE '❌ MISSING' END as status;

-- 5. Show active chemicals count
SELECT 
    'Total chemicals' as metric,
    COUNT(*)::text as value
FROM chemicals
UNION ALL
SELECT 
    'Active chemicals' as metric,
    COUNT(*)::text as value
FROM chemicals
WHERE is_active = true
UNION ALL
SELECT 
    'Inactive chemicals' as metric,
    COUNT(*)::text as value
FROM chemicals
WHERE is_active = false;

-- 6. Show sample of chemicals
SELECT 
    id,
    name,
    unit_of_measure,
    rate_per_unit,
    category,
    is_active,
    created_at
FROM chemicals
ORDER BY is_active DESC, name ASC
LIMIT 10;
