-- =====================================================
-- VERIFY EXISTING SMTP CONFIGURATION (READ ONLY)
-- =====================================================
-- This script only reads and displays your current SMTP settings
-- It does NOT modify any existing configuration
-- =====================================================

-- Display current SMTP configuration
SELECT 
  '✅ Current SMTP Configuration' as status,
  key,
  value::json->>'smtp_host' as host,
  value::json->>'smtp_port' as port,
  value::json->>'smtp_username' as username,
  value::json->>'smtp_from_email' as from_email,
  value::json->>'smtp_from_name' as from_name,
  updated_at as last_updated
FROM system_settings 
WHERE key = 'smtp';

-- Check if SMTP configuration exists
SELECT 
  CASE 
    WHEN EXISTS (SELECT 1 FROM system_settings WHERE key = 'smtp') 
    THEN '✅ SMTP Configuration Found - Email sending is configured'
    ELSE '❌ No SMTP Configuration - Please set up SMTP settings'
  END as configuration_status;
