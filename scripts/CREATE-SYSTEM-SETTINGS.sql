-- =====================================================
-- CREATE SYSTEM SETTINGS TABLE
-- =====================================================
-- Stores key-value pairs for system configuration
-- =====================================================

BEGIN;

-- Create system_settings table
CREATE TABLE IF NOT EXISTS system_settings (
    id SERIAL PRIMARY KEY,
    key VARCHAR(255) UNIQUE NOT NULL,
    value TEXT,
    category VARCHAR(100) DEFAULT 'general',
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index on key for faster lookups
CREATE INDEX IF NOT EXISTS idx_system_settings_key ON system_settings(key);
CREATE INDEX IF NOT EXISTS idx_system_settings_category ON system_settings(category);

-- Grant permissions
GRANT ALL ON system_settings TO service_role;
GRANT SELECT ON system_settings TO authenticated;

-- Insert default SMTP settings
INSERT INTO system_settings (key, value, category, description) VALUES
    ('smtp_host', 'smtp.gmail.com', 'smtp', 'SMTP server hostname'),
    ('smtp_port', '587', 'smtp', 'SMTP server port'),
    ('smtp_username', 'noreply@qcc.com', 'smtp', 'SMTP username/email'),
    ('smtp_password', '', 'smtp', 'SMTP password (encrypted)'),
    ('smtp_from_email', 'noreply@qcc.com', 'smtp', 'From email address'),
    ('smtp_from_name', 'QCC Marketing App', 'smtp', 'From name')
ON CONFLICT (key) DO NOTHING;

-- Insert default Twilio settings
INSERT INTO system_settings (key, value, category, description) VALUES
    ('twilio_account_sid', '', 'twilio', 'Twilio Account SID'),
    ('twilio_auth_token', '', 'twilio', 'Twilio Auth Token'),
    ('twilio_phone_number', '', 'twilio', 'Twilio phone number'),
    ('twilio_default_message', 'Payment reminder from QCC: Your invoice is due. Please make payment at your earliest convenience.', 'twilio', 'Default SMS message template')
ON CONFLICT (key) DO NOTHING;

-- Verify creation
SELECT 'System settings table created ✅' as status;
SELECT * FROM system_settings ORDER BY category, key;

COMMIT;
