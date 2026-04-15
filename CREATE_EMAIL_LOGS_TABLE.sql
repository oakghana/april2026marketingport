-- ============================================
-- CREATE EMAIL LOGS TABLE
-- ============================================
-- Track all emails sent from the application
-- ============================================

CREATE TABLE IF NOT EXISTS email_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email_type VARCHAR(100) NOT NULL, -- 'request_submitted', 'marketing_assigned', 'estimate_created', etc.
  recipient_email VARCHAR(255) NOT NULL,
  recipient_name VARCHAR(255),
  subject TEXT NOT NULL,
  email_body TEXT,
  status VARCHAR(50) NOT NULL DEFAULT 'pending', -- 'sent', 'failed', 'pending'
  error_message TEXT,
  related_entity_type VARCHAR(100), -- 'pest_request', 'estimate', 'invoice', etc.
  related_entity_id VARCHAR(100),
  smtp_message_id TEXT, -- Nodemailer message ID
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_email_logs_recipient ON email_logs(recipient_email);
CREATE INDEX IF NOT EXISTS idx_email_logs_status ON email_logs(status);
CREATE INDEX IF NOT EXISTS idx_email_logs_type ON email_logs(email_type);
CREATE INDEX IF NOT EXISTS idx_email_logs_entity ON email_logs(related_entity_type, related_entity_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_created ON email_logs(created_at DESC);

-- Add RLS policies
ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;

-- Admin and director can see all email logs
CREATE POLICY "Admin and director can view all email logs"
  ON email_logs
  FOR SELECT
  USING (
    auth.uid() IN (
      SELECT id FROM user_profiles 
      WHERE role_id IN (
        SELECT id FROM roles WHERE name IN ('admin', 'director')
      )
    )
  );

-- Service role can insert email logs
CREATE POLICY "Service role can insert email logs"
  ON email_logs
  FOR INSERT
  WITH CHECK (true);

-- Add trigger for updated_at
CREATE OR REPLACE FUNCTION update_email_logs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_email_logs_updated_at
  BEFORE UPDATE ON email_logs
  FOR EACH ROW
  EXECUTE FUNCTION update_email_logs_updated_at();

-- Verify table creation
SELECT 
  '✅ email_logs table created successfully!' as "Status",
  COUNT(*) as "Current Records"
FROM email_logs;

SELECT '📧 Email logging is now enabled!' as "Message";
