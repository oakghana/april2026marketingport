-- Fix existing invoice to include discount and commission from estimate
-- This updates the invoice that's showing "None" for discount

-- Step 1: Check the current invoice and its estimate data
SELECT 
  i.id as invoice_id,
  i.invoice_number,
  i.extra->>'discount_percentage' as invoice_discount,
  i.extra->>'commission_percentage' as invoice_commission,
  e.discount_percentage as estimate_discount,
  e.commission_percentage as estimate_commission,
  e.discount_amount as estimate_discount_amt,
  e.commission_amount as estimate_commission_amt
FROM invoices i
LEFT JOIN estimates_table e ON i.estimate_id = e.id
WHERE i.invoice_number LIKE 'INV-1762547504173%';

-- Step 2: Update the invoice extra JSONB field with discount and commission from the estimate
UPDATE invoices i
SET 
  extra = COALESCE(i.extra, '{}'::jsonb) || 
    jsonb_build_object(
      'discount_percentage', e.discount_percentage,
      'discount_amount', e.discount_amount,
      'commission_percentage', e.commission_percentage,
      'commission_amount', e.commission_amount
    ),
  updated_at = NOW()
FROM estimates_table e
WHERE i.estimate_id = e.id
  AND i.invoice_number LIKE 'INV-1762547504173%';

-- Step 3: Verify the update
SELECT 
  i.id as invoice_id,
  i.invoice_number,
  i.extra->>'discount_percentage' as discount_percentage,
  i.extra->>'discount_amount' as discount_amount,
  i.extra->>'commission_percentage' as commission_percentage,
  i.extra->>'commission_amount' as commission_amount,
  i.total_amount,
  i.subtotal
FROM invoices i
WHERE i.invoice_number LIKE 'INV-1762547504173%';
