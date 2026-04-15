SELECT 
  id,
  invoice_id,
  amount,
  amount_paid,
  payment_date,
  payment_method,
  status
FROM payments
WHERE id = 6;
