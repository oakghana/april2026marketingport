-- Check all invoices in the database
SELECT 
  id,
  invoice_number,
  client_id,
  estimate_id,
  total_amount,
  status,
  invoice_date,
  due_date,
  created_at,
  extra
FROM invoices
ORDER BY created_at DESC
LIMIT 20;

-- Count total invoices
SELECT COUNT(*) as total_invoices FROM invoices;

-- Check estimates that should have invoices
SELECT 
  e.id,
  e.estimate_number,
  e.jcr_number,
  e.invoice_generated,
  e.client_id,
  c.name as client_name
FROM estimates_table e
LEFT JOIN clients c ON e.client_id = c.id
WHERE e.invoice_generated = true
ORDER BY e.updated_at DESC;
