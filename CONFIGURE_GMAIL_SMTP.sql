-- Configure Gmail SMTP Settings for QCC Marketing App
-- Email: qualitycontrolcompanyltd@gmail.com
-- This script sets up the SMTP configuration for sending emails

-- Delete existing SMTP configuration if any
DELETE FROM system_settings WHERE setting_key = 'smtp';

-- Insert Gmail SMTP Configuration
INSERT INTO system_settings (setting_key, setting_value, created_at, updated_at)
VALUES (
  'smtp',
  jsonb_build_object(
    'smtp_host', 'smtp.gmail.com',
    'smtp_port', '587',
    'smtp_username', 'qualitycontrolcompanyltd@gmail.com',
    'smtp_password', 'hcxg qast velt gvea',
    'smtp_from_email', 'qualitycontrolcompanyltd@gmail.com',
    'smtp_from_name', 'QCC Marketing & Accounts'
  )::text,
  NOW(),
  NOW()
);

-- Verify the configuration
SELECT 
  setting_key,
  setting_value,
  created_at
FROM system_settings
WHERE setting_key = 'smtp';

-- Success message
SELECT '✅ Gmail SMTP Configuration Complete!' as status,
       'Email: qualitycontrolcompanyltd@gmail.com' as account,
       'Host: smtp.gmail.com' as smtp_host,
       'Port: 587 (TLS)' as smtp_port,
       'Ready to send emails!' as message;
