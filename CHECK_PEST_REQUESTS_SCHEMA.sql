-- Check what columns actually exist in pest_requests table
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'pest_requests'
ORDER BY ordinal_position;
