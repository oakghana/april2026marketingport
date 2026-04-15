-- Add discount and commission columns to invoices table
-- This migration adds the missing columns needed to display discount and commission

-- Add discount_percentage column
ALTER TABLE invoices
ADD COLUMN IF NOT EXISTS discount_percentage DECIMAL(5,2) DEFAULT 0;

-- Add discount_amount column
ALTER TABLE invoices
ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(15,2) DEFAULT 0;

-- Add commission_percentage column
ALTER TABLE invoices
ADD COLUMN IF NOT EXISTS commission_percentage DECIMAL(5,2) DEFAULT 0;

-- Add commission_amount column
ALTER TABLE invoices
ADD COLUMN IF NOT EXISTS commission_amount DECIMAL(15,2) DEFAULT 0;

-- Add subtotal column (amount before discount and tax)
ALTER TABLE invoices
ADD COLUMN IF NOT EXISTS subtotal DECIMAL(15,2);

-- Add comments for documentation
COMMENT ON COLUMN invoices.discount_percentage IS 'Discount percentage applied (0-100)';
COMMENT ON COLUMN invoices.discount_amount IS 'Calculated discount amount in GHS';
COMMENT ON COLUMN invoices.commission_percentage IS 'Commission percentage applied (0-100)';
COMMENT ON COLUMN invoices.commission_amount IS 'Calculated commission amount in GHS';
COMMENT ON COLUMN invoices.subtotal IS 'Subtotal before discount and tax';

-- Update existing invoices with discount and commission from their estimates
UPDATE invoices i
SET 
  discount_percentage = COALESCE(e.discount_percentage, 0),
  discount_amount = COALESCE(e.discount_amount, 0),
  commission_percentage = COALESCE(e.commission_percentage, 0),
  commission_amount = COALESCE(e.commission_amount, 0),
  updated_at = NOW()
FROM estimates_table e
WHERE i.estimate_id = e.id
  AND i.estimate_id IS NOT NULL;

-- Calculate and set subtotal for existing invoices (total + discount - commission)
UPDATE invoices
SET subtotal = CAST(total_amount AS DECIMAL) + COALESCE(discount_amount, 0) - COALESCE(commission_amount, 0)
WHERE subtotal IS NULL;

-- Verify the migration
SELECT 
  id,
  invoice_number,
  total_amount,
  subtotal,
  discount_percentage,
  discount_amount,
  commission_percentage,
  commission_amount,
  created_at
FROM invoices
ORDER BY created_at DESC
LIMIT 5;
