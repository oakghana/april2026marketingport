-- =====================================================
-- QCC Marketing App - Payment Reminders FIX
-- Script 27-fix: Drop and recreate payment_reminders table with correct schema
-- =====================================================

-- Step 1: Drop existing table if it exists (will cascade delete all data)
DROP TABLE IF EXISTS payment_reminders CASCADE;

-- Step 2: Check invoices table id type and create matching payment_reminders table
DO $$ 
DECLARE
  invoice_id_type TEXT;
BEGIN
  -- Get the data type of invoices.id column
  SELECT data_type INTO invoice_id_type
  FROM information_schema.columns
  WHERE table_name = 'invoices' 
    AND column_name = 'id';
  
  IF invoice_id_type = 'uuid' THEN
    -- Invoice ID is UUID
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
  ELSE
    -- Invoice ID is INTEGER/SERIAL
    CREATE TABLE payment_reminders (
      id SERIAL PRIMARY KEY,
      invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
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
  END IF;
  
  RAISE NOTICE 'Created payment_reminders table with invoice_id type: %', invoice_id_type;
END $$;

-- Create indexes for efficient queries
CREATE INDEX idx_payment_reminders_invoice ON payment_reminders(invoice_id);
CREATE INDEX idx_payment_reminders_type ON payment_reminders(reminder_type);
CREATE INDEX idx_payment_reminders_scheduled ON payment_reminders(scheduled_for);
CREATE INDEX idx_payment_reminders_status ON payment_reminders(status);
CREATE INDEX idx_payment_reminders_sent_at ON payment_reminders(sent_at);

-- Add comments for documentation
COMMENT ON TABLE payment_reminders IS 'Tracks all payment reminders sent (automated and manual) for invoices';
COMMENT ON COLUMN payment_reminders.reminder_type IS 'Type: before_due (7 days before), on_due (due date), overdue_7/14/30 (days overdue), manual (staff-initiated)';
COMMENT ON COLUMN payment_reminders.scheduled_for IS 'When the reminder should be sent';
COMMENT ON COLUMN payment_reminders.sent_at IS 'Actual send time (NULL if pending)';
COMMENT ON COLUMN payment_reminders.sent_by IS 'User ID for manual reminders, NULL for automated';

-- Grant permissions (adjust based on your RLS policies)
ALTER TABLE payment_reminders ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Allow authenticated users to view all reminders (simplified)
-- TODO: Enhance with location-based filtering once invoice schema is confirmed
CREATE POLICY "Authenticated users can view payment reminders"
  ON payment_reminders
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- RLS Policy: Allow accounts and admin roles to create reminders
CREATE POLICY "Accounts can create payment reminders"
  ON payment_reminders
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up
      LEFT JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
      AND r.name IN ('accounts', 'regional-accounts', 'admin')
    )
  );

-- RLS Policy: Allow system and accounts to update reminder status
CREATE POLICY "System can update reminder status"
  ON payment_reminders
  FOR UPDATE
  USING (
    auth.uid() IS NOT NULL OR
    EXISTS (
      SELECT 1 FROM user_profiles up
      LEFT JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
      AND r.name IN ('accounts', 'regional-accounts', 'admin')
    )
  )
  WITH CHECK (
    auth.uid() IS NOT NULL OR
    EXISTS (
      SELECT 1 FROM user_profiles up
      LEFT JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
      AND r.name IN ('accounts', 'regional-accounts', 'admin')
    )
  );
