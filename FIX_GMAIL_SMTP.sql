-- Fix Gmail SMTP - Remove spaces from password
-- Password: <your_gmail_app_password> (no spaces)

DELETE FROM system_settings WHERE key = 'smtp';

INSERT INTO system_settings (key, value, category, description)
VALUES (
  'smtp',
  '{"smtp_host":"smtp.gmail.com","smtp_port":"587","smtp_username":"your-email@gmail.com","smtp_password":"<your_gmail_app_password>","smtp_from_email":"your-email@gmail.com","smtp_from_name":"QCC Marketing & Accounts","smtp_secure":false}',
  'notifications',
  'Gmail SMTP configuration - Updated password format'
);

-- Verify
SELECT key, value, description FROM system_settings WHERE key = 'smtp';
