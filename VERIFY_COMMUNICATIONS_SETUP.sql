-- =====================================================
-- Verify Communications System Setup
-- =====================================================
-- This script verifies that the communications system is properly configured
-- to track email and SMS history using admin SMTP and Twilio settings

-- Check if communications table exists
SELECT 
    'Communications Table' as check_name,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'communications') 
        THEN '✅ EXISTS' 
        ELSE '❌ MISSING' 
    END as status;

-- Check if marketing_campaigns table exists
SELECT 
    'Marketing Campaigns Table' as check_name,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'marketing_campaigns') 
        THEN '✅ EXISTS' 
        ELSE '❌ MISSING' 
    END as status;

-- Check communications table structure
SELECT 
    column_name, 
    data_type, 
    is_nullable
FROM information_schema.columns
WHERE table_name = 'communications'
ORDER BY ordinal_position;

-- Check if SMTP settings exist in system_settings
SELECT 
    'SMTP Configuration' as check_name,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM system_settings 
            WHERE key = 'smtp' 
            AND value IS NOT NULL
        ) 
        THEN '✅ CONFIGURED' 
        ELSE '❌ NOT CONFIGURED' 
    END as status;

-- Check if Twilio settings exist in system_settings
SELECT 
    'Twilio Configuration' as check_name,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM system_settings 
            WHERE key = 'twilio' 
            AND value IS NOT NULL
        ) 
        THEN '✅ CONFIGURED' 
        ELSE '❌ NOT CONFIGURED' 
    END as status;

-- Show recent communications (last 10)
SELECT 
    id,
    type,
    subject,
    COALESCE(recipient_email, recipient_phone) as recipient,
    status,
    sent_at,
    created_at
FROM communications
ORDER BY created_at DESC
LIMIT 10;

-- Show communication statistics
SELECT 
    type,
    status,
    COUNT(*) as count,
    COUNT(CASE WHEN sent_at IS NOT NULL THEN 1 END) as sent_count,
    COUNT(CASE WHEN opened_at IS NOT NULL THEN 1 END) as opened_count
FROM communications
GROUP BY type, status
ORDER BY type, status;

-- Show SMTP configuration (masked passwords)
SELECT 
    key,
    jsonb_build_object(
        'smtp_host', value::jsonb->>'smtp_host',
        'smtp_port', value::jsonb->>'smtp_port',
        'smtp_username', value::jsonb->>'smtp_username',
        'smtp_password', '***MASKED***',
        'smtp_from_email', value::jsonb->>'smtp_from_email',
        'smtp_from_name', value::jsonb->>'smtp_from_name'
    ) as smtp_config
FROM system_settings
WHERE key = 'smtp';

-- Show Twilio configuration (masked tokens)
SELECT 
    key,
    jsonb_build_object(
        'twilio_account_sid', value::jsonb->>'twilio_account_sid',
        'twilio_auth_token', '***MASKED***',
        'twilio_phone_number', value::jsonb->>'twilio_phone_number'
    ) as twilio_config
FROM system_settings
WHERE key = 'twilio';

-- Summary
SELECT 
    '========================' as separator,
    'COMMUNICATIONS SYSTEM VERIFICATION COMPLETE' as message,
    '========================' as separator2;
