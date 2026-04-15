-- Check if commission columns exist in invoices table
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'invoices' 
  AND column_name IN ('commission_percentage', 'commission_amount', 'discount_percentage', 'discount_amount', 'subtotal')
ORDER BY ordinal_position;

-- Check actual invoice data for commission values
SELECT 
  id,
  invoice_number,
  subtotal,
  discount_percentage,
  discount_amount,
  commission_percentage,
  commission_amount,
  total_amount,
  created_at
FROM invoices
ORDER BY created_at DESC
LIMIT 10;

-- Check if estimates have commission data
SELECT 
  id,
  estimate_number,
  discount_percentage,
  commission_percentage,
  commission_amount,
  total_amount,
  created_at
FROM estimates_table
WHERE commission_percentage IS NOT NULL OR commission_percentage > 0
ORDER BY created_at DESC
LIMIT 10;

-- Check relationship between invoices and estimates
SELECT 
  i.id as invoice_id,
  i.invoice_number,
  i.commission_percentage as invoice_commission,
  i.commission_amount as invoice_commission_amt,
  e.estimate_number,
  e.commission_percentage as estimate_commission,
  e.commission_amount as estimate_commission_amt
FROM invoices i
LEFT JOIN estimates_table e ON i.estimate_id = e.id
ORDER BY i.created_at DESC
LIMIT 10;
