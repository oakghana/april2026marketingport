-- Add missing columns to audit_logs table
ALTER TABLE audit_logs 
ADD COLUMN IF NOT EXISTS old_values JSONB,
ADD COLUMN IF NOT EXISTS new_values JSONB,
ADD COLUMN IF NOT EXISTS description TEXT;

-- Fix record_id type mismatch
ALTER TABLE audit_logs 
ALTER COLUMN record_id TYPE TEXT USING record_id::TEXT;
