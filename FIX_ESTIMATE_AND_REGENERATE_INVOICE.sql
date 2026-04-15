-- Fix corrupt estimate EST-251124-0QWW4 and regenerate invoice
-- Problem: Estimate subtotal is 616.54 but line items calculate to 23,248.67

-- ============================================================
-- PART 1: INVESTIGATE THE ESTIMATE
-- ============================================================

-- Step 1: Show current estimate data
SELECT 
    estimate_number,
    subtotal as stored_subtotal,
    total_amount as stored_total,
    discount_percentage,
    discount_amount,
    commission_percentage,
    commission_amount,
    status,
    chemicals_used
FROM estimates_table
WHERE estimate_number = 'EST-251124-0QWW4';

-- Step 2: Calculate correct subtotal from line items
WITH estimate_items AS (
    SELECT 
        estimate_number,
        jsonb_array_elements(chemicals_used) as item
    FROM estimates_table
    WHERE estimate_number = 'EST-251124-0QWW4'
)
SELECT 
    estimate_number,
    item->>'chemical_name' as chemical,
    (item->>'quantity')::numeric as quantity,
    (item->>'unit_cost')::numeric as unit_cost,
    (item->>'total_cost')::numeric as stored_total_cost,
    (item->>'quantity')::numeric * (item->>'unit_cost')::numeric as calculated_total_cost
FROM estimate_items;

-- Step 3: Show the discrepancy
WITH estimate_items AS (
    SELECT 
        estimate_number,
        jsonb_array_elements(chemicals_used) as item
    FROM estimates_table
    WHERE estimate_number = 'EST-251124-0QWW4'
)
SELECT 
    estimate_number,
    SUM((item->>'quantity')::numeric * (item->>'unit_cost')::numeric) as correct_subtotal,
    (SELECT subtotal FROM estimates_table WHERE estimate_number = 'EST-251124-0QWW4') as stored_subtotal,
    (SELECT subtotal FROM estimates_table WHERE estimate_number = 'EST-251124-0QWW4') - 
    SUM((item->>'quantity')::numeric * (item->>'unit_cost')::numeric) as discrepancy
FROM estimate_items
GROUP BY estimate_number;

-- ============================================================
-- PART 2: FIX THE ESTIMATE
-- ============================================================

-- Step 4: Calculate correct totals with taxes
-- Tax breakdown:
-- 1. Subtotal from line items
-- 2. Apply discount (if any)
-- 3. Add commission (if any)
-- 4. NHIL (2.5%)
-- 5. GETFund (2.5%)
-- 6. COVID Levy (1%)
-- 7. VAT (15%)

WITH line_items_calc AS (
    SELECT 
        e.id,
        e.estimate_number,
        SUM((item->>'quantity')::numeric * (item->>'unit_cost')::numeric) as correct_subtotal,
        e.discount_percentage,
        e.discount_amount,
        e.commission_percentage,
        e.commission_amount
    FROM estimates_table e,
         jsonb_array_elements(e.chemicals_used) as item
    WHERE e.estimate_number = 'EST-251124-0QWW4'
    GROUP BY e.id, e.estimate_number, e.discount_percentage, e.discount_amount, 
             e.commission_percentage, e.commission_amount
),
tax_calcs AS (
    SELECT 
        id,
        estimate_number,
        correct_subtotal,
        discount_amount,
        commission_amount,
        -- After discount/commission
        correct_subtotal - COALESCE(discount_amount, 0) + COALESCE(commission_amount, 0) as after_disc_comm,
        -- Tax calculations
        (correct_subtotal - COALESCE(discount_amount, 0) + COALESCE(commission_amount, 0)) * 0.025 as nhil,
        (correct_subtotal - COALESCE(discount_amount, 0) + COALESCE(commission_amount, 0)) * 0.025 as getfund,
        (correct_subtotal - COALESCE(discount_amount, 0) + COALESCE(commission_amount, 0)) * 0.01 as covid
    FROM line_items_calc
),
final_totals AS (
    SELECT 
        id,
        estimate_number,
        correct_subtotal,
        after_disc_comm,
        (after_disc_comm + nhil + getfund + covid) as sum_abcd,
        (after_disc_comm + nhil + getfund + covid) * 0.15 as vat,
        (after_disc_comm + nhil + getfund + covid) * 1.15 as total_tax_inclusive
    FROM tax_calcs
)
SELECT 
    estimate_number,
    correct_subtotal,
    total_tax_inclusive,
    'This is what the estimate should be' as note
FROM final_totals;

-- Step 5: UPDATE the estimate with correct values
-- UNCOMMENT WHEN READY TO FIX
/*
WITH line_items_calc AS (
    SELECT 
        e.id,
        SUM((item->>'quantity')::numeric * (item->>'unit_cost')::numeric) as correct_subtotal,
        e.discount_amount,
        e.commission_amount
    FROM estimates_table e,
         jsonb_array_elements(e.chemicals_used) as item
    WHERE e.estimate_number = 'EST-251124-0QWW4'
    GROUP BY e.id, e.discount_amount, e.commission_amount
),
tax_calcs AS (
    SELECT 
        id,
        correct_subtotal,
        correct_subtotal - COALESCE(discount_amount, 0) + COALESCE(commission_amount, 0) as after_disc_comm
    FROM line_items_calc
),
final_totals AS (
    SELECT 
        id,
        correct_subtotal,
        after_disc_comm,
        (after_disc_comm * 1.025 * 1.025 * 1.01 * 1.15) as total_tax_inclusive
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
    subtotal,
    total_amount,
    'Estimate corrected' as status;
*/

-- ============================================================
-- PART 3: DELETE CORRUPT INVOICE
-- ============================================================

-- Step 6: Delete the corrupt invoice
/*
DELETE FROM invoices
WHERE invoice_number = 'INV-1763992431935-FCE0L'
RETURNING 
    invoice_number,
    'Deleted - ready to regenerate' as status;
*/

-- ============================================================
-- PART 4: VERIFICATION
-- ============================================================

-- Step 7: Verify estimate is fixed
/*
SELECT 
    estimate_number,
    subtotal,
    total_amount,
    status,
    'Estimate is now ready for invoice generation' as note
FROM estimates_table
WHERE estimate_number = 'EST-251124-0QWW4';
*/

-- Step 8: Verify invoice is deleted
/*
SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '✓ Invoice deleted, ready to regenerate'
        ELSE '❌ Invoice still exists'
    END as status
FROM invoices
WHERE invoice_number = 'INV-1763992431935-FCE0L';
*/

-- ============================================================
-- SUMMARY OF FIXES NEEDED
-- ============================================================
-- 1. Estimate subtotal: 616.54 → 23,248.67 (line items sum)
-- 2. Estimate total_amount: 22,783.69 → ~26,795.99 (with taxes)
-- 3. Delete corrupt invoice INV-1763992431935-FCE0L
-- 4. Regenerate invoice from corrected estimate
-- ============================================================
