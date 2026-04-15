-- Investigate discrepancy between estimate and invoice for INV-1763992431935-FCE0L
-- Invoice shows GHC 736.53 but estimate shows GHS 22,783.69

-- 1. Get the invoice details
SELECT 
    id,
    invoice_number,
    estimate_id,
    total_amount as invoice_total,
    subtotal as invoice_subtotal,
    discount_percentage,
    discount_amount,
    commission_percentage,
    commission_amount,
    line_items,
    created_at
FROM invoices
WHERE invoice_number = 'INV-1763992431935-FCE0L';

-- 2. Get the linked estimate details
SELECT 
    e.id,
    e.estimate_number,
    e.jcr_number,
    e.total_amount as estimate_total,
    e.subtotal as estimate_subtotal,
    e.discount_percentage as estimate_discount_pct,
    e.discount_amount as estimate_discount_amt,
    e.commission_percentage as estimate_commission_pct,
    e.commission_amount as estimate_commission_amt,
    e.chemicals_used,
    e.created_at
FROM estimates_table e
INNER JOIN invoices i ON i.estimate_id = e.id
WHERE i.invoice_number = 'INV-1763992431935-FCE0L';

-- 3. Compare line items between invoice and estimate
WITH invoice_data AS (
    SELECT 
        invoice_number,
        line_items,
        total_amount as invoice_total
    FROM invoices
    WHERE invoice_number = 'INV-1763992431935-FCE0L'
),
estimate_data AS (
    SELECT 
        e.estimate_number,
        e.chemicals_used,
        e.total_amount as estimate_total
    FROM estimates_table e
    INNER JOIN invoices i ON i.estimate_id = e.id
    WHERE i.invoice_number = 'INV-1763992431935-FCE0L'
)
SELECT 
    i.invoice_number,
    i.invoice_total,
    e.estimate_number,
    e.estimate_total,
    i.line_items as invoice_line_items,
    e.chemicals_used as estimate_line_items
FROM invoice_data i
CROSS JOIN estimate_data e;

-- 4. Calculate line items total from invoice
WITH invoice_line_items AS (
    SELECT 
        invoice_number,
        jsonb_array_elements(line_items) as item,
        total_amount as stored_total
    FROM invoices
    WHERE invoice_number = 'INV-1763992431935-FCE0L'
)
SELECT 
    invoice_number,
    item->>'chemical' as chemical,
    item->>'description' as description,
    (item->>'quantity')::numeric as quantity,
    (item->>'rate')::numeric as rate,
    (item->>'rate_per_unit')::numeric as rate_per_unit,
    COALESCE((item->>'quantity')::numeric, 0) * COALESCE((item->>'rate')::numeric, (item->>'rate_per_unit')::numeric, 0) as calculated_amount,
    stored_total
FROM invoice_line_items;

-- 5. Calculate line items total from estimate
WITH estimate_line_items AS (
    SELECT 
        e.estimate_number,
        jsonb_array_elements(e.chemicals_used) as item,
        e.total_amount as stored_total
    FROM estimates_table e
    INNER JOIN invoices i ON i.estimate_id = e.id
    WHERE i.invoice_number = 'INV-1763992431935-FCE0L'
)
SELECT 
    estimate_number,
    item->>'chemical' as chemical,
    (item->>'quantity')::numeric as quantity,
    (item->>'rate')::numeric as rate,
    COALESCE((item->>'quantity')::numeric, 0) * COALESCE((item->>'rate')::numeric, 0) as calculated_amount,
    stored_total,
    SUM(COALESCE((item->>'quantity')::numeric, 0) * COALESCE((item->>'rate')::numeric, 0)) OVER () as sum_of_items
FROM estimate_line_items;

-- 6. Check if invoice was created with wrong data
SELECT 
    i.invoice_number,
    i.total_amount as invoice_stored_total,
    i.subtotal as invoice_subtotal,
    e.total_amount as estimate_stored_total,
    e.subtotal as estimate_subtotal,
    i.created_at as invoice_created,
    e.created_at as estimate_created,
    CASE 
        WHEN i.total_amount != e.total_amount THEN '❌ TOTALS DO NOT MATCH'
        ELSE '✓ Totals match'
    END as total_match_status
FROM invoices i
LEFT JOIN estimates_table e ON i.estimate_id = e.id
WHERE i.invoice_number = 'INV-1763992431935-FCE0L';
