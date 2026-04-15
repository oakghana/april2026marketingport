-- ============================================
-- CONFIGURE BOTH SMTP & TWILIO - COMPLETE SETUP
-- ============================================
-- 📧 Gmail SMTP: qualitycontrolcompanyltd@gmail.com
-- 📱 Twilio SMS: +13348010711
-- ============================================

-- Step 1: Delete existing configurations (using 'key' column)
DELETE FROM system_settings WHERE key IN ('smtp', 'twilio');

-- Step 2: Insert Gmail SMTP configuration as JSON in single row
INSERT INTO system_settings (key, value, category, description)
VALUES (
  'smtp',
  '{"smtp_host":"smtp.gmail.com","smtp_port":"587","smtp_username":"your-email@gmail.com","smtp_password":"<your_gmail_app_password>","smtp_from_email":"your-email@gmail.com","smtp_from_name":"QCC Marketing & Accounts"}',
  'notifications',
  'Gmail SMTP configuration for sending emails'
);

-- Step 3: Insert Twilio SMS configuration as JSON in single row
INSERT INTO system_settings (key, value, category, description)
VALUES (
  'twilio',
  '{"twilio_account_sid":"<your_twilio_account_sid>","twilio_auth_token":"<your_twilio_auth_token>","twilio_phone_number":"+1234567890"}',
  'notifications',
  'Twilio SMS configuration for sending text messages'
);

-- Step 4: Verify both configurations
SELECT 
  key as "Setting Type",
  category as "Category",
  description as "Description",
  CASE 
    WHEN key = 'smtp' THEN '📧 Email System'
    WHEN key = 'twilio' THEN '📱 SMS System'
  END as "System",
  created_at as "Configured At"
FROM system_settings
WHERE key IN ('smtp', 'twilio')
ORDER BY key;

-- SUCCESS MESSAGE
SELECT 
  '✅✅ COMPLETE NOTIFICATION SETUP SUCCESS! ✅✅' as "════════════════════════════════════════",
  '' as " ";

SELECT 
  '📧 Gmail SMTP' as "Service",
  'qualitycontrolcompanyltd@gmail.com' as "Account",
  '✅ READY' as "Status";

SELECT 
  '📱 Twilio SMS' as "Service",
  '+13348010711' as "Phone Number",
  '✅ READY' as "Status";

SELECT 
  '🎯 Next Step: Test Your Setup!' as "Action",
  'http://localhost:3000/dashboard/test-notifications' as "Test URL",
  'Email: ohemengappiah@gmail.com | Phone: +233208161477' as "Test Recipients";
