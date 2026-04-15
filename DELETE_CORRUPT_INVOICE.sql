-- Delete corrupt invoice INV-1763992431935-FCE0L
-- This invoice has incomplete line_items (missing unit_cost and chemical_name)
-- After deletion, regenerate from the estimate which has complete data

-- Step 1: Verify the invoice exists and check its data
SELECT 
    id,
    invoice_number,
    estimate_id,
    client_id,
    total_amount,
    subtotal,
    line_items,
    created_at,
    'Ready to delete - line items are incomplete' as status
FROM invoices
WHERE invoice_number = 'INV-1763992431935-FCE0L';

-- Step 2: Check related data (payments, etc.) before deletion
SELECT 
    'Payments linked to this invoice:' as check_type,
    COUNT(*) as count
FROM payments
WHERE invoice_id = (SELECT id FROM invoices WHERE invoice_number = 'INV-1763992431935-FCE0L');

-- Step 3: Delete the invoice (UNCOMMENT TO RUN)
-- WARNING: This will permanently delete the invoice record
/*
DELETE FROM invoices
WHERE invoice_number = 'INV-1763992431935-FCE0L'
RETURNING 
    invoice_number,
    estimate_id,
    client_id,
    total_amount,
    'Invoice deleted successfully' as message;
*/

-- Step 4: Verify the source estimate is still available for regeneration
SELECT 
    estimate_number,
    client_id,
    total_amount,
    subtotal,
    chemicals_used,
    status,
    'This estimate can be used to regenerate the invoice' as note
FROM estimates_table
WHERE estimate_number = 'EST-251124-0QWW4';

-- Step 5: After deletion, verify it's gone
/*
SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '✓ Invoice successfully deleted'
        ELSE '❌ Invoice still exists'
    END as deletion_status
FROM invoices
WHERE invoice_number = 'INV-1763992431935-FCE0L';
*/
