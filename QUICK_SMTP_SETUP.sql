-- ============================================
-- CONFIGURE GMAIL SMTP - READY TO RUN
-- ============================================
-- Account: qualitycontrolcompanyltd@gmail.com
-- Password: <your_gmail_app_password> (App Password)
-- ============================================

-- Step 1: Ensure table exists with correct schema
CREATE TABLE IF NOT EXISTS system_settings (
  id SERIAL PRIMARY KEY,
  setting_key TEXT UNIQUE NOT NULL,
  setting_value TEXT,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Step 2: Grant permissions
GRANT ALL ON system_settings TO authenticated;
GRANT ALL ON system_settings TO service_role;

-- Step 3: Delete existing SMTP config (if any)
DELETE FROM system_settings WHERE setting_key = 'smtp';

-- Step 4: Insert Gmail SMTP configuration
INSERT INTO system_settings (setting_key, setting_value, description)
VALUES (
  'smtp',
  '{"smtp_host":"smtp.gmail.com","smtp_port":"587","smtp_username":"your-email@gmail.com","smtp_password":"<your_gmail_app_password>","smtp_from_email":"your-email@gmail.com","smtp_from_name":"QCC Marketing & Accounts"}',
  'Gmail SMTP configuration for sending emails'
);

-- Step 5: Verify configuration
SELECT 
  setting_key as "Setting",
  description as "Description",
  created_at as "Configured At"
FROM system_settings
WHERE setting_key = 'smtp';

-- SUCCESS MESSAGE
SELECT 
  '✅ Gmail SMTP Configured Successfully!' as status,
  'qualitycontrolcompanyltd@gmail.com' as email_account,
  'smtp.gmail.com:587' as smtp_server,
  'Ready to send emails!' as message;
