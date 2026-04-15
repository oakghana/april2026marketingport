-- =====================================================
-- Fix marketing_team_assignments foreign key relationships
-- This fixes the "Could not find a relationship" error
-- Run this in Supabase SQL editor
-- =====================================================

-- Check current table structure
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'marketing_team_assignments'
  AND column_name IN ('assigned_to', 'assigned_by', 'id')
ORDER BY ordinal_position;

-- Check existing foreign key constraints
SELECT 
    con.conname as constraint_name,
    con.contype as constraint_type,
    pg_get_constraintdef(con.oid) as definition
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
WHERE rel.relname = 'marketing_team_assignments'
  AND con.contype = 'f'  -- foreign keys only
ORDER BY con.conname;

-- Drop existing foreign keys if they exist (with wrong names)
ALTER TABLE marketing_team_assignments
  DROP CONSTRAINT IF EXISTS marketing_team_assignments_assigned_to_fkey;

ALTER TABLE marketing_team_assignments
  DROP CONSTRAINT IF EXISTS marketing_team_assignments_assigned_by_fkey;

-- Add properly named foreign key constraints
ALTER TABLE marketing_team_assignments
  ADD CONSTRAINT marketing_team_assignments_assigned_to_fkey
    FOREIGN KEY (assigned_to) 
    REFERENCES user_profiles(id) 
    ON DELETE CASCADE;

ALTER TABLE marketing_team_assignments
  ADD CONSTRAINT marketing_team_assignments_assigned_by_fkey
    FOREIGN KEY (assigned_by) 
    REFERENCES user_profiles(id) 
    ON DELETE SET NULL;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_marketing_assignments_assigned_to 
  ON marketing_team_assignments(assigned_to);

CREATE INDEX IF NOT EXISTS idx_marketing_assignments_assigned_by 
  ON marketing_team_assignments(assigned_by);

-- Verify foreign keys are now in place
SELECT 
    con.conname as constraint_name,
    a.attname as column_name,
    confrelid::regclass as referenced_table,
    af.attname as referenced_column
FROM pg_constraint con
JOIN pg_attribute a ON a.attnum = ANY(con.conkey) AND a.attrelid = con.conrelid
JOIN pg_attribute af ON af.attnum = ANY(con.confkey) AND af.attrelid = con.confrelid
WHERE con.conrelid = 'marketing_team_assignments'::regclass
  AND con.contype = 'f'
  AND con.conname LIKE '%assigned%'
ORDER BY con.conname;

-- Success message
SELECT 
    '✅ FOREIGN KEY RELATIONSHIPS FIXED!' as status,
    'marketing_team_assignments now properly references user_profiles' as message;
