-- ============================================================
-- COMPLETE FIX: Estimate EST-251124-0QWW4 and Invoice INV-1763992431935-FCE0L
-- ============================================================
-- This script will:
-- 1. Fix the estimate's subtotal and total_amount
-- 2. Delete the corrupt invoice
-- 3. Allow regeneration from UI with correct data
-- ============================================================

-- STEP 1: Fix the estimate
-- Current: subtotal=616.54, total=22,783.69
-- Correct: subtotal=23,248.67, total=28,325.10

BEGIN;

-- Calculate and update estimate
WITH line_items_calc AS (
    SELECT 
        e.id,
        e.estimate_number,
        SUM((item->>'quantity')::numeric * (item->>'unit_cost')::numeric) as correct_subtotal,
        COALESCE(e.discount_amount, 0) as discount_amount,
        COALESCE(e.commission_amount, 0) as commission_amount
    FROM estimates_table e,
         jsonb_array_elements(e.chemicals_used) as item
    WHERE e.estimate_number = 'EST-251124-0QWW4'
    GROUP BY e.id, e.estimate_number, e.discount_amount, e.commission_amount
),
tax_calcs AS (
    SELECT 
        id,
        estimate_number,
        correct_subtotal,
        discount_amount,
        commission_amount,
        -- After discount/commission
        correct_subtotal - discount_amount + commission_amount as after_disc_comm
    FROM line_items_calc
),
final_totals AS (
    SELECT 
        id,
        estimate_number,
        correct_subtotal,
        after_disc_comm,
        -- Apply all taxes: NHIL(2.5%) + GETFund(2.5%) + COVID(1%) + VAT(15%)
        after_disc_comm * 1.025 * 1.025 * 1.01 * 1.15 as total_tax_inclusive
    FROM tax_calcs
)
UPDATE estimates_table e
SET 
    subtotal = f.correct_subtotal,
    total_amount = f.total_tax_inclusive,
    updated_at = NOW()
FROM final_totals f
WHERE e.id = f.id
RETURNING 
    estimate_number,
    subtotal as new_subtotal,
    total_amount as new_total,
    '✓ Estimate corrected from line items' as status;

-- STEP 2: Delete the corrupt invoice
DELETE FROM invoices
WHERE invoice_number = 'INV-1763992431935-FCE0L'
RETURNING 
    invoice_number,
    estimate_id,
    '✓ Corrupt invoice deleted' as status;

-- STEP 3: Verify the fix
SELECT 
    estimate_number,
    subtotal,
    total_amount,
    status,
    '✓ Ready to regenerate invoice from UI' as next_step
FROM estimates_table
WHERE estimate_number = 'EST-251124-0QWW4';

COMMIT;

-- ============================================================
-- VERIFICATION QUERIES (Run after the above)
-- ============================================================

-- Verify estimate totals match line items
WITH estimate_items AS (
    SELECT 
        e.estimate_number,
        jsonb_array_elements(e.chemicals_used) as item
    FROM estimates_table e
    WHERE e.estimate_number = 'EST-251124-0QWW4'
)
SELECT 
    'Line Items Verification' as check_type,
    SUM((item->>'quantity')::numeric * (item->>'unit_cost')::numeric) as calculated_subtotal,
    (SELECT subtotal FROM estimates_table WHERE estimate_number = 'EST-251124-0QWW4') as stored_subtotal,
    CASE 
        WHEN ABS(SUM((item->>'quantity')::numeric * (item->>'unit_cost')::numeric) - 
                 (SELECT subtotal FROM estimates_table WHERE estimate_number = 'EST-251124-0QWW4')) < 0.01
        THEN '✓ MATCH'
        ELSE '❌ MISMATCH'
    END as status
FROM estimate_items
GROUP BY estimate_number;

-- Verify invoice is deleted
SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '✓ Invoice successfully deleted'
        ELSE '❌ Invoice still exists'
    END as deletion_status
FROM invoices
WHERE invoice_number = 'INV-1763992431935-FCE0L';

-- Show estimate details
SELECT 
    estimate_number,
    client_id,
    subtotal,
    total_amount,
    discount_amount,
    commission_amount,
    status,
    jsonb_array_length(chemicals_used) as line_item_count
FROM estimates_table
WHERE estimate_number = 'EST-251124-0QWW4';
