-- Update pest_requests status to reflect actual workflow progress
-- This fixes the issue where requests show old status even though invoices are paid

-- Step 1: Update requests with PAID invoices to "payment_completed"
UPDATE pest_requests pr
SET 
  status = 'payment_completed',
  updated_at = NOW()
FROM estimates_table e
INNER JOIN invoices i ON i.estimate_id = e.id
WHERE 
  e.pest_request_id = pr.id
  AND i.status = 'paid'
  AND pr.status NOT IN ('payment_completed', 'completed');

-- Step 2: Update requests with PARTIALLY PAID invoices to "payment_partial"
UPDATE pest_requests pr
SET 
  status = 'payment_partial',
  updated_at = NOW()
FROM estimates_table e
INNER JOIN invoices i ON i.estimate_id = e.id
WHERE 
  e.pest_request_id = pr.id
  AND i.status = 'partially_paid'
  AND pr.status NOT IN ('payment_completed', 'payment_partial', 'completed');

-- Step 3: Update requests with SENT invoices (not yet paid) to "invoice_sent"
UPDATE pest_requests pr
SET 
  status = 'invoice_sent',
  updated_at = NOW()
FROM estimates_table e
INNER JOIN invoices i ON i.estimate_id = e.id
WHERE 
  e.pest_request_id = pr.id
  AND i.status = 'sent'
  AND pr.status NOT IN ('payment_completed', 'payment_partial', 'invoice_sent', 'completed');

-- Step 4: Update requests with PENDING invoices to "invoice_generated"
UPDATE pest_requests pr
SET 
  status = 'invoice_generated',
  updated_at = NOW()
FROM estimates_table e
INNER JOIN invoices i ON i.estimate_id = e.id
WHERE 
  e.pest_request_id = pr.id
  AND i.status = 'pending'
  AND pr.status NOT IN ('payment_completed', 'payment_partial', 'invoice_sent', 'invoice_generated', 'completed');

-- Step 5: Update requests with approved estimates (no invoice yet) to "estimate_approved"
UPDATE pest_requests pr
SET 
  status = 'estimate_approved',
  updated_at = NOW()
FROM estimates_table e
LEFT JOIN invoices i ON i.estimate_id = e.id
WHERE 
  e.pest_request_id = pr.id
  AND e.approval_status = 'approved'
  AND i.id IS NULL
  AND pr.status NOT IN ('payment_completed', 'payment_partial', 'invoice_sent', 'invoice_generated', 'estimate_approved', 'completed');

-- Show results
SELECT 
  pr.id,
  pr.status as updated_status,
  e.estimate_number,
  i.invoice_number,
  i.status as invoice_status,
  COUNT(p.id) as payments_made,
  COALESCE(SUM(p.amount_paid), 0) as total_paid
FROM pest_requests pr
LEFT JOIN estimates_table e ON e.pest_request_id = pr.id
LEFT JOIN invoices i ON i.estimate_id = e.id
LEFT JOIN payments p ON p.invoice_id = i.id
WHERE pr.requested_by IN (
  SELECT id FROM user_profiles WHERE role_id IN (
    SELECT id FROM roles WHERE name IN ('marketing-staff', 'marketing-head', 'marketing-head-office')
  )
)
GROUP BY pr.id, pr.status, e.estimate_number, i.invoice_number, i.status
ORDER BY pr.created_at DESC
LIMIT 20;
