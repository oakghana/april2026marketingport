-- Deep investigation of invoice INV-1763992431935-FCE0L
-- The issue: subtotal shows 616.54 but line items calculate to 23,248.67

-- Query 1: Show raw invoice data
SELECT 
    invoice_number,
    subtotal,
    total_amount,
    discount_amount,
    discount_percentage,
    commission_amount,
    commission_percentage,
    line_items,
    created_at
FROM invoices
WHERE invoice_number = 'INV-1763992431935-FCE0L';

-- Query 2: Calculate line items from invoice
WITH line_items_expanded AS (
    SELECT 
        invoice_number,
        jsonb_array_elements(line_items) as item
    FROM invoices
    WHERE invoice_number = 'INV-1763992431935-FCE0L'
)
SELECT 
    invoice_number,
    item->>'chemical_name' as chemical,
    (item->>'quantity')::numeric as quantity,
    (item->>'unit_cost')::numeric as unit_cost,
    (item->>'total_cost')::numeric as stored_total_cost,
    (item->>'quantity')::numeric * (item->>'unit_cost')::numeric as calculated_total_cost
FROM line_items_expanded;

-- Query 3: Sum all line items
WITH line_items_expanded AS (
    SELECT 
        invoice_number,
        jsonb_array_elements(line_items) as item
    FROM invoices
    WHERE invoice_number = 'INV-1763992431935-FCE0L'
)
SELECT 
    invoice_number,
    SUM((item->>'quantity')::numeric * (item->>'unit_cost')::numeric) as calculated_subtotal,
    (SELECT subtotal FROM invoices WHERE invoice_number = 'INV-1763992431935-FCE0L') as stored_subtotal,
    (SELECT subtotal FROM invoices WHERE invoice_number = 'INV-1763992431935-FCE0L') - 
    SUM((item->>'quantity')::numeric * (item->>'unit_cost')::numeric) as discrepancy
FROM line_items_expanded
GROUP BY invoice_number;

-- Query 4: Check the source estimate
SELECT 
    estimate_number,
    subtotal,
    total_amount,
    chemicals_used,
    created_at
FROM estimates_table
WHERE estimate_number = 'EST-251124-0QWW4';

-- Query 5: Calculate estimate line items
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

-- Query 6: Compare invoice vs estimate line items
WITH invoice_items AS (
    SELECT 
        'invoice' as source,
        item->>'chemical_name' as chemical,
        (item->>'quantity')::numeric as quantity,
        (item->>'unit_cost')::numeric as unit_cost
    FROM invoices, jsonb_array_elements(line_items) as item
    WHERE invoice_number = 'INV-1763992431935-FCE0L'
),
estimate_items AS (
    SELECT 
        'estimate' as source,
        item->>'chemical_name' as chemical,
        (item->>'quantity')::numeric as quantity,
        (item->>'unit_cost')::numeric as unit_cost
    FROM estimates_table, jsonb_array_elements(chemicals_used) as item
    WHERE estimate_number = 'EST-251124-0QWW4'
)
SELECT * FROM invoice_items
UNION ALL
SELECT * FROM estimate_items
ORDER BY chemical, source;

-- Query 7: Check if there are any other invoices with similar issues
WITH invoice_calcs AS (
    SELECT 
        invoice_number,
        subtotal,
        total_amount,
        (SELECT SUM((item->>'quantity')::numeric * (item->>'unit_cost')::numeric)
         FROM jsonb_array_elements(line_items) as item) as calculated_subtotal
    FROM invoices
    WHERE line_items IS NOT NULL AND jsonb_array_length(line_items) > 0
)
SELECT 
    invoice_number,
    subtotal as stored_subtotal,
    calculated_subtotal,
    subtotal - calculated_subtotal as discrepancy,
    CASE 
        WHEN ABS(subtotal - calculated_subtotal) > 0.01 THEN '❌ MISMATCH'
        ELSE '✓ OK'
    END as status
FROM invoice_calcs
WHERE ABS(subtotal - calculated_subtotal) > 0.01
ORDER BY ABS(subtotal - calculated_subtotal) DESC;
