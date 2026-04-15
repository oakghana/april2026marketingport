-- Check the full schema of invoices table
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'invoices' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check a sample invoice to see the structure (only existing columns)
SELECT 
  id,
  invoice_number,
  total_amount,
  extra
FROM invoices
ORDER BY created_at DESC
LIMIT 1;
