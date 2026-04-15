-- Create momo_transactions table for tracking mobile money payments
CREATE TABLE IF NOT EXISTS momo_transactions (
  id BIGSERIAL PRIMARY KEY,
  transaction_id TEXT UNIQUE NOT NULL,
  invoice_id BIGINT REFERENCES invoices(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('mtn', 'vodafone', 'airteltigo')),
  phone_number TEXT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'processing', 'successful', 'failed', 'cancelled', 'timeout')),
  reference TEXT,
  description TEXT,
  customer_email TEXT,
  customer_name TEXT,
  provider_reference TEXT,
  initiated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_momo_transactions_transaction_id ON momo_transactions(transaction_id);
CREATE INDEX IF NOT EXISTS idx_momo_transactions_invoice_id ON momo_transactions(invoice_id);
CREATE INDEX IF NOT EXISTS idx_momo_transactions_status ON momo_transactions(status);
CREATE INDEX IF NOT EXISTS idx_momo_transactions_phone_number ON momo_transactions(phone_number);

-- Add RLS policies
ALTER TABLE momo_transactions ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view transactions for their own invoices
CREATE POLICY "Users can view their own momo transactions"
  ON momo_transactions
  FOR SELECT
  USING (
    invoice_id IN (
      SELECT i.id FROM invoices i
      JOIN estimates_table e ON i.estimate_id = e.id
      WHERE e.created_by = auth.uid()
         OR i.client_id IN (SELECT id FROM clients WHERE created_by = auth.uid())
    )
  );

-- Policy: Accounts/Admin can view all transactions
CREATE POLICY "Accounts and admin can view all momo transactions"
  ON momo_transactions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid()
        AND role_id IN (
          SELECT id FROM roles 
          WHERE name IN ('admin', 'accounts', 'accounts-head-office', 'regional-accounts', 'director', 'hod')
        )
    )
  );

-- Policy: System can insert transactions (will be done via service role)
CREATE POLICY "System can insert momo transactions"
  ON momo_transactions
  FOR INSERT
  WITH CHECK (true);

-- Policy: System can update transactions (will be done via service role)
CREATE POLICY "System can update momo transactions"
  ON momo_transactions
  FOR UPDATE
  USING (true);

-- Add comment
COMMENT ON TABLE momo_transactions IS 'Tracks mobile money payment transactions for invoices';
