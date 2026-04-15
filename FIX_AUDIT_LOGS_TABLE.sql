-- ============================================
-- FIX AUDIT_LOGS TABLE - Remove old_values column reference
-- ============================================
-- The audit trigger is trying to insert into "old_values" column
-- which doesn't exist. This script fixes the issue.
-- ============================================

-- Add ALL missing columns that audit triggers need
ALTER TABLE audit_logs 
ADD COLUMN IF NOT EXISTS old_values JSONB,
ADD COLUMN IF NOT EXISTS new_values JSONB,
ADD COLUMN IF NOT EXISTS description TEXT;

-- Fix the record_id column type (trigger is passing text, column expects integer)
-- Change to TEXT to accept any ID format
ALTER TABLE audit_logs 
ALTER COLUMN record_id TYPE TEXT USING record_id::TEXT;

-- Verify the fix worked
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'audit_logs' 
ORDER BY ordinal_position;

-- Confirmation message
SELECT '✅ Audit logs table fixed! All columns updated.' as "Status";
