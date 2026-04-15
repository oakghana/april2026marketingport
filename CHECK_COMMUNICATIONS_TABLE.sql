-- =====================================================
-- Check Communications Table Contents (SAFE - READ ONLY)
-- =====================================================
-- Run this to see if any emails have been logged

-- Check if communications table exists and has data
SELECT 
  COUNT(*) as total_communications,
  COUNT(CASE WHEN type = 'email' THEN 1 END) as total_emails,
  COUNT(CASE WHEN type = 'sms' THEN 1 END) as total_sms,
  COUNT(CASE WHEN status = 'sent' THEN 1 END) as sent_count,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
  COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_count
FROM public.communications;

-- Show recent communications (if any)
SELECT 
  id,
  type,
  subject,
  recipient_email,
  recipient_name,
  status,
  reference_type,
  reference_id,
  sent_at,
  created_at
FROM public.communications
ORDER BY created_at DESC
LIMIT 10;

-- Check if the table structure is correct
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'communications'
ORDER BY ordinal_position;
