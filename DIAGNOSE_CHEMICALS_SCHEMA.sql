-- =====================================================
-- DIAGNOSTIC: Check Chemicals Table Schema and Data
-- Run this in Supabase SQL Editor
-- =====================================================

-- Step 1: Check if chemicals table exists and its structure
SELECT 
  '📋 Chemicals Table Schema' as section,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'chemicals'
ORDER BY ordinal_position;

-- Step 2: Check if table exists at all
SELECT 
  '🔍 Table Existence Check' as section,
  EXISTS(
    SELECT 1 FROM information_schema.tables 
    WHERE table_name = 'chemicals'
  ) as table_exists;

-- Step 3: Count chemicals records
SELECT 
  '📊 Chemicals Count' as section,
  COUNT(*) as total_chemicals,
  COUNT(CASE WHEN status = 'active' THEN 1 END) as active_chemicals,
  COUNT(CASE WHEN status = 'inactive' THEN 1 END) as inactive_chemicals
FROM chemicals;

-- Step 4: Show sample chemicals data
SELECT 
  '🧪 Sample Chemicals Data' as section,
  id,
  name,
  category,
  unit,
  rate,
  status,
  created_at
FROM chemicals
ORDER BY created_at DESC
LIMIT 10;

-- Step 5: Check RLS policies on chemicals table
SELECT 
  '🔒 RLS Policies on Chemicals' as section,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'chemicals';

-- Step 6: Check if RLS is enabled
SELECT 
  '🔐 RLS Status' as section,
  relname as table_name,
  relrowsecurity as rls_enabled,
  relforcerowsecurity as rls_forced
FROM pg_class
WHERE relname = 'chemicals';

-- Step 7: Check user profiles with accounts role
SELECT 
  '👥 Accounts Users' as section,
  up.id,
  up.full_name,
  r.name as role_name,
  l.name as location_name,
  l.type as location_type
FROM user_profiles up
LEFT JOIN roles r ON up.role_id = r.id
LEFT JOIN locations l ON up.location_id = l.id
WHERE r.name LIKE '%account%' OR r.name = 'admin'
ORDER BY r.name;

-- =====================================================
-- SOLUTION RECOMMENDATIONS
-- =====================================================

-- If table doesn't exist, create it:
/*
CREATE TABLE IF NOT EXISTS chemicals (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT,
  unit TEXT NOT NULL,
  rate NUMERIC(10,2) NOT NULL,
  status TEXT DEFAULT 'active',
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
*/

-- If no data exists, seed baseline chemicals:
/*
INSERT INTO chemicals (name, category, unit, rate, status, description) VALUES
  ('K-Othrine', 'Insecticide', 'Liter', 150.00, 'active', 'Pyrethroid insecticide for general pest control'),
  ('Demand CS', 'Insecticide', 'Bottle', 200.00, 'active', 'Microencapsulated insecticide for residual control'),
  ('Termidor SC', 'Termiticide', 'Liter', 350.00, 'active', 'Non-repellent termiticide'),
  ('Premise 200SC', 'Termiticide', 'Liter', 300.00, 'active', 'Soil treatment termiticide'),
  ('Maxforce Quantum', 'Bait', 'Tube', 45.00, 'active', 'Gel bait for ant and cockroach control')
ON CONFLICT DO NOTHING;
*/

-- If RLS is blocking access, create proper policies:
/*
-- Enable RLS
ALTER TABLE chemicals ENABLE ROW LEVEL SECURITY;

-- Allow accounts staff and admin to read all chemicals
CREATE POLICY "accounts_admin_read_chemicals" ON chemicals
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND (r.name LIKE '%account%' OR r.name = 'admin' OR r.name = 'marketing%')
    )
  );

-- Allow head office accounts and admin to insert/update chemicals
CREATE POLICY "head_office_accounts_admin_modify_chemicals" ON chemicals
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      JOIN locations l ON up.location_id = l.id
      WHERE up.id = auth.uid()
      AND (r.name LIKE '%account%' OR r.name = 'admin')
      AND l.type = 'head-office'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      JOIN locations l ON up.location_id = l.id
      WHERE up.id = auth.uid()
      AND (r.name LIKE '%account%' OR r.name = 'admin')
      AND l.type = 'head-office'
    )
  );
*/
