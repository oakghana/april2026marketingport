-- ============================================================
-- AUDIT ALL ESTIMATES AND INVOICES FOR DATA INTEGRITY ISSUES
-- ============================================================
-- This will find all records where stored totals don't match line items

-- ============================================================
-- PART 1: AUDIT ESTIMATES
-- ============================================================

-- Check all estimates for subtotal mismatches
WITH estimate_calcs AS (
    SELECT 
        e.id,
        e.estimate_number,
        e.subtotal as stored_subtotal,
        e.total_amount as stored_total,
        e.status,
        e.created_at,
        (SELECT SUM((item->>'quantity')::numeric * (item->>'unit_cost')::numeric)
         FROM jsonb_array_elements(e.chemicals_used) as item
         WHERE e.chemicals_used IS NOT NULL 
         AND jsonb_array_length(e.chemicals_used) > 0) as calculated_subtotal,
        jsonb_array_length(e.chemicals_used) as line_count
    FROM estimates_table e
    WHERE e.chemicals_used IS NOT NULL 
    AND jsonb_array_length(e.chemicals_used) > 0
)
SELECT 
    estimate_number,
    status,
    stored_subtotal,
    calculated_subtotal,
    stored_subtotal - COALESCE(calculated_subtotal, 0) as discrepancy,
    ROUND(ABS(stored_subtotal - COALESCE(calculated_subtotal, 0)) / NULLIF(stored_subtotal, 0) * 100, 2) as percent_off,
    line_count,
    DATE(created_at) as created_date,
    CASE 
        WHEN ABS(stored_subtotal - COALESCE(calculated_subtotal, 0)) > 0.01 THEN '❌ MISMATCH'
        ELSE '✓ OK'
    END as status_check
FROM estimate_calcs
WHERE ABS(stored_subtotal - COALESCE(calculated_subtotal, 0)) > 0.01
ORDER BY ABS(stored_subtotal - COALESCE(calculated_subtotal, 0)) DESC;

-- Count how many estimates have issues
WITH estimate_calcs AS (
    SELECT 
        e.estimate_number,
        e.subtotal as stored_subtotal,
        (SELECT SUM((item->>'quantity')::numeric * (item->>'unit_cost')::numeric)
         FROM jsonb_array_elements(e.chemicals_used) as item
         WHERE e.chemicals_used IS NOT NULL) as calculated_subtotal
    FROM estimates_table e
    WHERE e.chemicals_used IS NOT NULL 
    AND jsonb_array_length(e.chemicals_used) > 0
)
SELECT 
    COUNT(*) as total_estimates,
    SUM(CASE WHEN ABS(ec.stored_subtotal - COALESCE(ec.calculated_subtotal, 0)) > 0.01 THEN 1 ELSE 0 END) as estimates_with_issues,
    SUM(CASE WHEN ABS(ec.stored_subtotal - COALESCE(ec.calculated_subtotal, 0)) <= 0.01 THEN 1 ELSE 0 END) as estimates_ok
FROM estimate_calcs ec;

-- ============================================================
-- PART 2: AUDIT INVOICES
-- ============================================================

-- Check all invoices for subtotal mismatches
WITH invoice_calcs AS (
    SELECT 
        i.id,
        i.invoice_number,
        i.subtotal as stored_subtotal,
        i.total_amount as stored_total,
        i.status,
        i.created_at,
        (SELECT SUM(
            COALESCE((item->>'quantity')::numeric, 0) * 
            COALESCE((item->>'unit_cost')::numeric, (item->>'rate')::numeric, 0)
         )
         FROM jsonb_array_elements(i.line_items) as item
         WHERE i.line_items IS NOT NULL 
         AND jsonb_array_length(i.line_items) > 0) as calculated_subtotal,
        jsonb_array_length(i.line_items) as line_count
    FROM invoices i
    WHERE i.line_items IS NOT NULL 
    AND jsonb_array_length(i.line_items) > 0
)
SELECT 
    invoice_number,
    status,
    stored_subtotal,
    calculated_subtotal,
    stored_subtotal - COALESCE(calculated_subtotal, 0) as discrepancy,
    ROUND(ABS(stored_subtotal - COALESCE(calculated_subtotal, 0)) / NULLIF(stored_subtotal, 0) * 100, 2) as percent_off,
    line_count,
    DATE(created_at) as created_date,
    CASE 
        WHEN ABS(stored_subtotal - COALESCE(calculated_subtotal, 0)) > 0.01 THEN '❌ MISMATCH'
        ELSE '✓ OK'
    END as status_check
FROM invoice_calcs
WHERE ABS(stored_subtotal - COALESCE(calculated_subtotal, 0)) > 0.01
ORDER BY ABS(stored_subtotal - COALESCE(calculated_subtotal, 0)) DESC;

-- Count how many invoices have issues
WITH invoice_calcs AS (
    SELECT 
        i.invoice_number,
        i.subtotal as stored_subtotal,
        (SELECT SUM(
            COALESCE((item->>'quantity')::numeric, 0) * 
            COALESCE((item->>'unit_cost')::numeric, (item->>'rate')::numeric, 0)
         )
         FROM jsonb_array_elements(i.line_items) as item
         WHERE i.line_items IS NOT NULL) as calculated_subtotal
    FROM invoices i
    WHERE i.line_items IS NOT NULL 
    AND jsonb_array_length(i.line_items) > 0
)
SELECT 
    COUNT(*) as total_invoices,
    SUM(CASE WHEN ABS(ic.stored_subtotal - COALESCE(ic.calculated_subtotal, 0)) > 0.01 THEN 1 ELSE 0 END) as invoices_with_issues,
    SUM(CASE WHEN ABS(ic.stored_subtotal - COALESCE(ic.calculated_subtotal, 0)) <= 0.01 THEN 1 ELSE 0 END) as invoices_ok
FROM invoice_calcs ic;

-- ============================================================
-- PART 3: CHECK FOR INCOMPLETE LINE ITEMS
-- ============================================================

-- Find invoices with line items missing critical fields
SELECT 
    i.invoice_number,
    i.status,
    DATE(i.created_at) as created_date,
    jsonb_array_length(i.line_items) as line_count,
    (SELECT COUNT(*) FROM jsonb_array_elements(i.line_items) as item 
     WHERE (item->>'chemical_name') IS NULL OR (item->>'chemical_name') = '') as missing_chemical_name,
    (SELECT COUNT(*) FROM jsonb_array_elements(i.line_items) as item 
     WHERE (item->>'unit_cost') IS NULL OR (item->>'unit_cost') = '') as missing_unit_cost,
    '❌ INCOMPLETE LINE ITEMS' as issue
FROM invoices i
WHERE i.line_items IS NOT NULL 
AND jsonb_array_length(i.line_items) > 0
AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(i.line_items) as item 
    WHERE (item->>'chemical_name') IS NULL 
       OR (item->>'chemical_name') = ''
       OR (item->>'unit_cost') IS NULL 
       OR (item->>'unit_cost') = ''
);

-- Find estimates with line items missing critical fields
SELECT 
    e.estimate_number,
    e.status,
    DATE(e.created_at) as created_date,
    jsonb_array_length(e.chemicals_used) as line_count,
    (SELECT COUNT(*) FROM jsonb_array_elements(e.chemicals_used) as item 
     WHERE (item->>'chemical_name') IS NULL OR (item->>'chemical_name') = '') as missing_chemical_name,
    (SELECT COUNT(*) FROM jsonb_array_elements(e.chemicals_used) as item 
     WHERE (item->>'unit_cost') IS NULL OR (item->>'unit_cost') = '') as missing_unit_cost,
    '❌ INCOMPLETE LINE ITEMS' as issue
FROM estimates_table e
WHERE e.chemicals_used IS NOT NULL 
AND jsonb_array_length(e.chemicals_used) > 0
AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(e.chemicals_used) as item 
    WHERE (item->>'chemical_name') IS NULL 
       OR (item->>'chemical_name') = ''
       OR (item->>'unit_cost') IS NULL 
       OR (item->>'unit_cost') = ''
);

-- ============================================================
-- SUMMARY REPORT
-- ============================================================
SELECT 
    'Data Integrity Audit Complete' as status,
    'Check results above for issues' as note,
    'Run EXECUTE_COMPLETE_FIX.sql for specific fixes' as action;
