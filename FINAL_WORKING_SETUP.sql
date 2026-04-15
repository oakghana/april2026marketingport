-- ============================================
-- FINAL WORKING SETUP - SMTP & TWILIO
-- ============================================
-- Uses existing table schema (key/value columns)
-- ============================================

-- Step 1: Delete existing configurations
DELETE FROM system_settings WHERE key IN ('smtp', 'twilio');

-- Step 2: Insert Gmail SMTP configuration
INSERT INTO system_settings (key, value, category, description)
VALUES (
  'smtp',
  '{"smtp_host":"smtp.gmail.com","smtp_port":"587","smtp_username":"your-email@gmail.com","smtp_password":"<your_gmail_app_password>","smtp_from_email":"your-email@gmail.com","smtp_from_name":"QCC Marketing & Accounts"}',
  'notifications',
  'Gmail SMTP configuration for sending emails'
);

-- Step 3: Insert Twilio SMS configuration
INSERT INTO system_settings (key, value, category, description)
VALUES (
  'twilio',
  '{"twilio_account_sid":"<your_twilio_account_sid>","twilio_auth_token":"<your_twilio_auth_token>","twilio_phone_number":"+1234567890"}',
  'notifications',
  'Twilio SMS configuration for sending text messages'
);

-- Step 4: Verify configurations
SELECT 
  key as "Setting",
  category as "Category",
  description as "Description",
  created_at as "Configured At"
FROM system_settings
WHERE key IN ('smtp', 'twilio')
ORDER BY key;

-- Success message
SELECT '✅ SMTP & Twilio Configured Successfully!' as "Status";
SELECT 'Email: qualitycontrolcompanyltd@gmail.com' as "SMTP Account";
SELECT 'Phone: +13348010711' as "Twilio Number";
SELECT 'Test at: http://localhost:3000/dashboard/test-notifications' as "Next Step";
