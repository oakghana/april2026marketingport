-- =====================================================
-- IMMEDIATE FIX: Drop and recreate payment_reminders table
-- Run this in Supabase SQL Editor NOW
-- =====================================================

-- Step 1: Drop the old table completely
DROP TABLE IF EXISTS payment_reminders CASCADE;

-- Step 2: Create the correct table structure
CREATE TABLE payment_reminders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  reminder_type VARCHAR(50) NOT NULL,
  scheduled_for TIMESTAMP WITH TIME ZONE NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE,
  sent_by UUID REFERENCES user_profiles(id),
  method VARCHAR(20) NOT NULL DEFAULT 'email',
  status VARCHAR(20) DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 3: Create indexes
CREATE INDEX idx_payment_reminders_invoice ON payment_reminders(invoice_id);
CREATE INDEX idx_payment_reminders_type ON payment_reminders(reminder_type);
CREATE INDEX idx_payment_reminders_scheduled ON payment_reminders(scheduled_for);
CREATE INDEX idx_payment_reminders_status ON payment_reminders(status);
CREATE INDEX idx_payment_reminders_sent_at ON payment_reminders(sent_at);

-- Step 4: Enable RLS
ALTER TABLE payment_reminders ENABLE ROW LEVEL SECURITY;

-- Step 5: Create RLS policies
CREATE POLICY "Users can view payment reminders at their location"
  ON payment_reminders
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM invoices i
      JOIN user_profiles up ON up.id = auth.uid()
      WHERE i.id = payment_reminders.invoice_id
      AND (
        up.role IN ('accounts', 'marketing-head', 'director', 'hod', 'admin')
        OR i.location_id = up.location_id
      )
    )
  );

CREATE POLICY "Accounts can create payment reminders"
  ON payment_reminders
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid()
      AND role IN ('accounts', 'regional-accounts', 'admin')
    )
  );

CREATE POLICY "System can update reminder status"
  ON payment_reminders
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Step 6: Add comments
COMMENT ON TABLE payment_reminders IS 'Tracks all payment reminders sent (automated and manual) for invoices';
COMMENT ON COLUMN payment_reminders.reminder_type IS 'Type: before_due, on_due, overdue_7, overdue_14, overdue_30, manual';
