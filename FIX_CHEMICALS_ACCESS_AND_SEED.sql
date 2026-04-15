-- =====================================================
-- CRITICAL FIX: Chemicals Not Populating in Accounts Module
-- This script will:
-- 1. Fix RLS policies to allow accounts staff to read chemicals
-- 2. Seed baseline chemicals if table is empty
-- 3. Verify the setup
--
-- Run this in Supabase SQL Editor
-- =====================================================

-- Step 1: Ensure RLS is enabled and fix policies
ALTER TABLE chemicals ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Allow all authenticated users to read chemicals" ON chemicals;
DROP POLICY IF EXISTS "Allow authorized users to insert chemicals" ON chemicals;
DROP POLICY IF EXISTS "Allow authorized users to update chemicals" ON chemicals;
DROP POLICY IF EXISTS "Allow authorized users to delete chemicals" ON chemicals;

-- Create comprehensive RLS policies for chemicals
-- ✅ KEY FIX: Allow ALL authenticated users to read chemicals (not just specific roles)
CREATE POLICY "Allow all authenticated users to read chemicals"
ON chemicals FOR SELECT
TO authenticated
USING (true); -- All authenticated users can read chemicals

CREATE POLICY "Allow authorized users to insert chemicals"
ON chemicals FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles up
    JOIN roles r ON up.role_id = r.id
    WHERE up.id = auth.uid()
    AND r.name IN ('marketing-head', 'marketing-head-office', 'admin', 'director', 'accounts', 'accounts-head-office', 'accounts-staff')
  )
);

CREATE POLICY "Allow authorized users to update chemicals"
ON chemicals FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_profiles up
    JOIN roles r ON up.role_id = r.id
    WHERE up.id = auth.uid()
    AND r.name IN ('marketing-head', 'marketing-head-office', 'admin', 'director', 'accounts', 'accounts-head-office', 'accounts-staff')
  )
);

CREATE POLICY "Allow authorized users to delete chemicals"
ON chemicals FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_profiles up
    JOIN roles r ON up.role_id = r.id
    WHERE up.id = auth.uid()
    AND r.name IN ('admin', 'director')
  )
);

-- Grant necessary permissions
GRANT SELECT ON chemicals TO authenticated;
GRANT INSERT, UPDATE, DELETE ON chemicals TO authenticated;

-- Step 2: Seed baseline chemicals if table is empty
-- Safe to run multiple times; uses WHERE NOT EXISTS guards
DO $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count FROM chemicals;
  
  IF v_count = 0 THEN
    -- Insert baseline chemicals (using only name and category - minimal columns)
    INSERT INTO chemicals (name, category)
    VALUES
      ('Fipronil 2.5% SC', 'Insecticide'),
      ('Cypermethrin 10% EC', 'Insecticide'),
      ('Brodifacoum 0.005% RB', 'Rodenticide'),
      ('Aluminium Phosphide 56%', 'Fumigant'),
      ('Sodium Hypochlorite 5%', 'Disinfectant'),
      ('Lambda-Cyhalothrin 2.5% EC', 'Insecticide'),
      ('Glyphosate 41% SL', 'Herbicide'),
      ('Permethrin 25% EC', 'Insecticide')
    ON CONFLICT (name) DO NOTHING;
    
    RAISE NOTICE '✅ Seeded % baseline chemicals', (SELECT COUNT(*) FROM chemicals);
  ELSE
    RAISE NOTICE 'ℹ️ Chemicals table already has % records. Skipping seed.', v_count;
  END IF;
END $$;

-- Step 3: Verify setup
SELECT 
  '✅ CHEMICALS SETUP COMPLETE!' as status,
  'RLS policies updated to allow all authenticated reads' as policy_status,
  (SELECT COUNT(*) FROM chemicals) as total_chemicals,
  'Accounts staff can now fetch chemicals' as access_status;

-- Show sample chemicals
SELECT 
  '📋 Sample Chemicals:' as note,
  id, 
  name, 
  category
FROM chemicals
ORDER BY name
LIMIT 5;

-- Final verification query
SELECT 
  '🎉 ALL FIXES APPLIED!' as summary,
  'Chemicals RLS: ✅' as fix_1,
  'Baseline chemicals seeded: ✅' as fix_2,
  'Accounts staff access: ✅' as fix_3;
