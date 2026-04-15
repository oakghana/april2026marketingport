SELECT 
  pr.id as request_id,
  pr.status as current_status,
  e.id as estimate_id,
  e.estimate_number,
  i.id as invoice_id,
  i.invoice_number,
  i.status as invoice_status,
  COUNT(p.id) as payment_count,
  SUM(p.amount_paid) as total_paid,
  i.total_amount as invoice_total
FROM pest_requests pr
LEFT JOIN estimates_table e ON e.pest_request_id = pr.id
LEFT JOIN invoices i ON i.estimate_id = e.id
LEFT JOIN payments p ON p.invoice_id = i.id
WHERE pr.requested_by IN (
  SELECT id FROM user_profiles WHERE email IN ('marketing@qccgh.com', 'headmarketing@qccgh.com')
)
GROUP BY pr.id, pr.status, e.id, e.estimate_number, i.id, i.invoice_number, i.status, i.total_amount
ORDER BY pr.created_at DESC
LIMIT 20;
