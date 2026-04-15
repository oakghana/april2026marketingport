-- Check invoice INV-1763992431935-FCE0L for amount discrepancy
SELECT 
    id,
    invoice_number,
    total_amount,
    subtotal,
    discount_percentage,
    discount_amount,
    commission_percentage,
    commission_amount,
    line_items,
    extra
FROM invoices
WHERE invoice_number = 'INV-1763992431935-FCE0L';

-- Check if there's an estimate linked
SELECT 
    i.invoice_number,
    i.total_amount as invoice_amount,
    e.total_amount as estimate_amount,
    e.subtotal as estimate_subtotal,
    e.chemicals_used
FROM invoices i
LEFT JOIN estimates_table e ON i.estimate_id = e.id
WHERE i.invoice_number = 'INV-1763992431935-FCE0L';
