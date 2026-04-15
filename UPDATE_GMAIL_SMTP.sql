-- ============================================
-- UPDATED GMAIL SMTP CONFIGURATION
-- ============================================
-- App Password: <your_gmail_app_password> (remove spaces before saving)
-- Account: qualitycontrolcompanyltd@gmail.com
-- ============================================

DELETE FROM system_settings WHERE key = 'smtp';

INSERT INTO system_settings (key, value, category, description)
VALUES (
  'smtp',
  '{"smtp_host":"smtp.gmail.com","smtp_port":"587","smtp_secure":false,"smtp_username":"your-email@gmail.com","smtp_password":"<your_gmail_app_password>","smtp_from_email":"your-email@gmail.com","smtp_from_name":"QCC Marketing & Accounts"}',
  'notifications',
  'Gmail SMTP with App Password - Updated Configuration'
);

-- Verify the update
SELECT 
  key as "Setting",
  value as "Configuration",
  description as "Description"
FROM system_settings 
WHERE key = 'smtp';

SELECT '✅ Gmail SMTP Updated!' as "Status";
SELECT 'Test again at: http://localhost:3000/dashboard/test-notifications' as "Next Step";
