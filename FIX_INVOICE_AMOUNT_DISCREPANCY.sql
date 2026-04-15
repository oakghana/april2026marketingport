-- Fix invoice amount discrepancy by recalculating from line items
-- This invoice has total_amount that doesn't match its line items

-- Step 1: Check the current state
SELECT 
    i.invoice_number,
    i.total_amount as stored_total,
    i.line_items,
    e.total_amount as estimate_total,
    e.chemicals_used as estimate_items
FROM invoices i
LEFT JOIN estimates_table e ON i.estimate_id = e.id
WHERE i.invoice_number = 'INV-1763992431935-FCE0L';

-- Step 2: Calculate correct total from line items
WITH line_item_calc AS (
    SELECT 
        i.id,
        i.invoice_number,
        i.total_amount as stored_total,
        jsonb_array_elements(i.line_items) as item
    FROM invoices i
    WHERE i.invoice_number = 'INV-1763992431935-FCE0L'
),
calculated_items AS (
    SELECT 
        id,
        invoice_number,
        stored_total,
        item,
        COALESCE((item->>'quantity')::numeric, 0) * 
        COALESCE((item->>'rate')::numeric, (item->>'rate_per_unit')::numeric, 0) as item_amount
    FROM line_item_calc
)
SELECT 
    invoice_number,
    stored_total,
    SUM(item_amount) as calculated_subtotal,
    stored_total - SUM(item_amount) as discrepancy
FROM calculated_items
GROUP BY id, invoice_number, stored_total;

-- Step 3: Update invoice with correct calculated total (RUN THIS ONLY AFTER VERIFYING)
-- Uncomment the block below when ready to fix:

/*
WITH line_item_calc AS (
    SELECT 
        i.id,
        jsonb_array_elements(i.line_items) as item
    FROM invoices i
    WHERE i.invoice_number = 'INV-1763992431935-FCE0L'
),
calculated_subtotal AS (
    SELECT 
        id,
        SUM(
            COALESCE((item->>'quantity')::numeric, 0) * 
            COALESCE((item->>'rate')::numeric, (item->>'rate_per_unit')::numeric, 0)
        ) as correct_subtotal
    FROM line_item_calc
    GROUP BY id
),
tax_calculations AS (
    SELECT 
        c.id,
        c.correct_subtotal,
        i.discount_percentage,
        i.discount_amount,
        i.commission_percentage,
        i.commission_amount,
        -- Calculate after discount and commission
        c.correct_subtotal - COALESCE(i.discount_amount, 0) + COALESCE(i.commission_amount, 0) as after_disc_comm,
        -- Calculate taxes
        (c.correct_subtotal - COALESCE(i.discount_amount, 0) + COALESCE(i.commission_amount, 0)) * 0.025 as nhil,
        (c.correct_subtotal - COALESCE(i.discount_amount, 0) + COALESCE(i.commission_amount, 0)) * 0.025 as getfund,
        (c.correct_subtotal - COALESCE(i.discount_amount, 0) + COALESCE(i.commission_amount, 0)) * 0.01 as covid
    FROM calculated_subtotal c
    INNER JOIN invoices i ON i.id = c.id
),
final_total AS (
    SELECT 
        id,
        correct_subtotal,
        after_disc_comm,
        (after_disc_comm + nhil + getfund + covid) as sum_abcd,
        (after_disc_comm + nhil + getfund + covid) * 0.15 as vat,
        (after_disc_comm + nhil + getfund + covid) * 1.15 as total_tax_inclusive
    FROM tax_calculations
)
UPDATE invoices i
SET 
    subtotal = f.correct_subtotal,
    total_amount = f.total_tax_inclusive,
    updated_at = NOW()
FROM final_total f
WHERE i.id = f.id
RETURNING 
    invoice_number,
    subtotal,
    total_amount,
    'Invoice amount corrected based on line items calculation' as message;
*/

-- Step 4: Also check and fix the source estimate if needed
SELECT 
    e.estimate_number,
    e.total_amount as stored_total,
    e.chemicals_used,
    'Check if estimate also needs fixing' as note
FROM estimates_table e
INNER JOIN invoices i ON i.estimate_id = e.id
WHERE i.invoice_number = 'INV-1763992431935-FCE0L';
