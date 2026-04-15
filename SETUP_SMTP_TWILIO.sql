-- =====================================================
-- SETUP SMTP AND TWILIO SETTINGS FOR QCC MARKETING APP
-- =====================================================
-- Run this script in your Supabase SQL Editor
-- =====================================================

BEGIN;

-- Create system_settings table if it doesn't exist (with correct schema)
CREATE TABLE IF NOT EXISTS system_settings (
  id SERIAL PRIMARY KEY,
  setting_key TEXT UNIQUE NOT NULL,
  setting_value TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Grant permissions
GRANT ALL ON system_settings TO authenticated;
GRANT ALL ON system_settings TO service_role;

-- =====================================================
-- SMTP CONFIGURATION
-- =====================================================
-- 📧 Configure these settings for your email provider
-- 
-- For Gmail:
-- 1. Use smtp.gmail.com, port 587
-- 2. Enable 2FA on your Google account
-- 3. Create an "App Password" at: https://myaccount.google.com/apppasswords
-- 4. Use the App Password (not your regular password)
--
-- For other providers:
-- - Outlook: smtp-mail.outlook.com:587
-- - Yahoo: smtp.mail.yahoo.com:587
-- - Custom SMTP: Use your provider's settings
-- =====================================================

INSERT INTO system_settings (setting_key, setting_value, description)
VALUES (
  'smtp',
  '{
    "smtp_host": "smtp.gmail.com",
    "smtp_port": "587",
    "smtp_username": "ohemengappiah@gmail.com",
    "smtp_password": "YOUR_APP_PASSWORD_HERE",
    "smtp_from_email": "ohemengappiah@gmail.com",
    "smtp_from_name": "QCC Marketing"
  }',
  'SMTP Email Configuration for sending emails'
)
ON CONFLICT (setting_key) 
DO UPDATE SET 
  setting_value = EXCLUDED.setting_value,
  updated_at = NOW();

-- =====================================================
-- TWILIO CONFIGURATION
-- =====================================================
-- 📱 Configure these settings from your Twilio account
--
-- Get your credentials from: https://console.twilio.com/
-- 1. Account SID: Found on dashboard
-- 2. Auth Token: Found on dashboard (click "Show" to reveal)
-- 3. Phone Number: Your Twilio phone number (format: +1234567890)
--
-- Trial Account Notes:
-- - Can only send to verified phone numbers
-- - Messages include "Sent from a Twilio trial account"
-- - Limited free credits (~$15)
-- =====================================================

INSERT INTO system_settings (setting_key, setting_value, description)
VALUES (
  'twilio',
  '{
    "twilio_account_sid": "YOUR_TWILIO_ACCOUNT_SID",
    "twilio_auth_token": "YOUR_TWILIO_AUTH_TOKEN",
    "twilio_phone_number": "+1234567890"
  }',
  'Twilio SMS Configuration for sending text messages'
)
ON CONFLICT (setting_key) 
DO UPDATE SET 
  setting_value = EXCLUDED.setting_value,
  updated_at = NOW();

COMMIT;

-- =====================================================
-- VERIFICATION
-- =====================================================
-- Check that settings were created successfully
SELECT 
  '✅ Settings Configuration Summary' as status;

SELECT 
  setting_key as "Setting Type",
  CASE 
    WHEN setting_key = 'smtp' THEN 
      CASE 
        WHEN setting_value LIKE '%YOUR_APP_PASSWORD_HERE%' THEN '⚠️  NOT CONFIGURED - Update SMTP password'
        ELSE '✅ Configured'
      END
    WHEN setting_key = 'twilio' THEN
      CASE 
        WHEN setting_value LIKE '%YOUR_TWILIO%' THEN '⚠️  NOT CONFIGURED - Update Twilio credentials'
        ELSE '✅ Configured'
      END
    ELSE 'Unknown'
  END as "Status",
  description as "Description",
  created_at as "Created At"
FROM system_settings
WHERE setting_key IN ('smtp', 'twilio')
ORDER BY setting_key;

-- =====================================================
-- NEXT STEPS
-- =====================================================
-- 1. Update the SMTP password in the script above
-- 2. Update the Twilio credentials in the script above
-- 3. Run this script again to save your credentials
-- 4. Go to: http://localhost:3000/dashboard/test-notifications
-- 5. Test your email and SMS configuration
-- =====================================================
