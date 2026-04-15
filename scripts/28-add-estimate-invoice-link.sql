-- Add invoice_generated flag to pest_control_estimates
ALTER TABLE pest_control_estimates 
ADD COLUMN IF NOT EXISTS invoice_generated BOOLEAN DEFAULT FALSE;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_pest_control_estimates_invoice_generated 
ON pest_control_estimates(invoice_generated) WHERE invoice_generated = false;

-- Add estimate_id reference to invoices if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invoices' AND column_name = 'estimate_id'
  ) THEN
    ALTER TABLE invoices ADD COLUMN estimate_id UUID REFERENCES pest_control_estimates(id);
    CREATE INDEX idx_invoices_estimate_id ON invoices(estimate_id);
  END IF;
END $$;
