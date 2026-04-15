-- =====================================================
-- QCC Marketing App - Payment Reminders
-- Script 27: Create payment_reminders tracking table
-- =====================================================

-- Create payment_reminders table
CREATE TABLE IF NOT EXISTS payment_reminders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  reminder_type VARCHAR(50) NOT NULL, -- 'before_due', 'on_due', 'overdue_7', 'overdue_14', 'overdue_30', 'manual'
  scheduled_for TIMESTAMP WITH TIME ZONE NOT NULL, -- When the reminder should be sent
  sent_at TIMESTAMP WITH TIME ZONE, -- When the reminder was actually sent (NULL if not yet sent)
  sent_by UUID REFERENCES user_profiles(id), -- NULL for automated, user ID for manual
  method VARCHAR(20) NOT NULL DEFAULT 'email', -- 'email', 'sms'
  status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'sent', 'failed'
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for efficient queries
CREATE INDEX idx_payment_reminders_invoice ON payment_reminders(invoice_id);
CREATE INDEX idx_payment_reminders_type ON payment_reminders(reminder_type);
CREATE INDEX idx_payment_reminders_scheduled ON payment_reminders(scheduled_for);
CREATE INDEX idx_payment_reminders_status ON payment_reminders(status);
CREATE INDEX idx_payment_reminders_sent_at ON payment_reminders(sent_at);

-- Add comment for documentation
COMMENT ON TABLE payment_reminders IS 'Tracks all payment reminders sent (automated and manual) for invoices';
COMMENT ON COLUMN payment_reminders.reminder_type IS 'Type: before_due (7 days before), on_due (due date), overdue_7/14/30 (days overdue), manual (staff-initiated)';
COMMENT ON COLUMN payment_reminders.scheduled_for IS 'When the reminder should be sent';
COMMENT ON COLUMN payment_reminders.sent_at IS 'Actual send time (NULL if pending)';
COMMENT ON COLUMN payment_reminders.sent_by IS 'User ID for manual reminders, NULL for automated';
