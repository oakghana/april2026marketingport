-- ============================================
-- CONFIGURE TWILIO SMS - READY TO RUN
-- ============================================
-- Account SID: <your_twilio_account_sid>
-- Auth Token: <your_twilio_auth_token>
-- Phone Number: +1234567890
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

-- Step 3: Delete existing Twilio config (if any)
DELETE FROM system_settings WHERE setting_key = 'twilio';

-- Step 4: Insert Twilio SMS configuration
INSERT INTO system_settings (setting_key, setting_value, description)
VALUES (
  'twilio',
  '{"twilio_account_sid":"<your_twilio_account_sid>","twilio_auth_token":"<your_twilio_auth_token>","twilio_phone_number":"+1234567890"}',
  'Twilio SMS configuration for sending text messages'
);

-- Step 5: Verify configuration
SELECT 
  setting_key as "Setting",
  description as "Description",
  created_at as "Configured At"
FROM system_settings
WHERE setting_key = 'twilio';

-- SUCCESS MESSAGE
SELECT 
  '✅ Twilio SMS Configured Successfully!' as status,
  '+13348010711' as twilio_number,
  'Ready to send SMS!' as message;
