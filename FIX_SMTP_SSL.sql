-- ============================================
-- GMAIL SMTP FIX - Use SSL Port 465
-- ============================================
-- Switching from TLS (587) to SSL (465) to resolve connection issues
-- ============================================

DELETE FROM system_settings WHERE key = 'smtp';

INSERT INTO system_settings (key, value, category, description)
VALUES (
  'smtp',
  '{"smtp_host":"smtp.gmail.com","smtp_port":"465","smtp_secure":true,"smtp_username":"your-email@gmail.com","smtp_password":"<your_gmail_app_password>","smtp_from_email":"your-email@gmail.com","smtp_from_name":"QCC Marketing & Accounts"}',
  'notifications',
  'Gmail SMTP with SSL on Port 465 - Fixed Configuration'
);

-- Verify the update
SELECT 
  key as "Setting",
  value as "Configuration",
  description as "Description"
FROM system_settings 
WHERE key = 'smtp';

SELECT '✅ Gmail SMTP Updated to SSL Port 465!' as "Status";
SELECT 'Test again at: http://localhost:3000/dashboard/test-notifications' as "Next Step";
