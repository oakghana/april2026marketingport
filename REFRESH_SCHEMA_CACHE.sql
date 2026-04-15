-- =====================================================
-- REFRESH SUPABASE SCHEMA CACHE
-- Run this if you get "column does not exist in schema cache" errors
-- =====================================================

-- This command tells PostgreSQL to reload the schema information
-- Supabase will automatically pick up the changes
NOTIFY pgrst, 'reload schema';

-- Verify the actual columns in estimates_table
SELECT 
  '📋 CURRENT ESTIMATES_TABLE SCHEMA' as info,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'estimates_table'
ORDER BY ordinal_position;
