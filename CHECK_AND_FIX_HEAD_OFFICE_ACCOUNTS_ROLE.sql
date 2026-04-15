-- Verify and fix Head Office Accounts role assignment
-- Run this in Supabase SQL Editor to ensure proper role configuration

-- 1. Check current role configuration for Head Office Accounts users
SELECT 
  up.id,
  up.full_name,
  up.email,
  r.name as role_name,
  r.id as role_id,
  r.is_active,
  l.name as location_name,
  l.type as location_type
FROM user_profiles up
LEFT JOIN roles r ON up.role_id = r.id
LEFT JOIN locations l ON up.location_id = l.id
WHERE up.email LIKE '%adwoa%' OR up.full_name LIKE '%Adwoa%'
  OR r.name IN ('accounts-head-office', 'accounts', 'Head Office Accounts');

-- 2. Check all accounts-related roles
SELECT 
  id,
  name,
  is_active,
  created_at
FROM roles
WHERE name ILIKE '%account%'
ORDER BY name;

-- 3. If accounts-head-office role doesn't exist, create it
INSERT INTO roles (name, is_active)
VALUES ('accounts-head-office', true)
ON CONFLICT (name) DO UPDATE SET is_active = true;

-- 4. Get the role ID for accounts-head-office
DO $$
DECLARE
  v_role_id INTEGER;
  v_ho_location_id UUID;
  v_user_id UUID;
BEGIN
  -- Get accounts-head-office role ID
  SELECT id INTO v_role_id
  FROM roles
  WHERE name = 'accounts-head-office';
  
  IF v_role_id IS NULL THEN
    RAISE EXCEPTION 'accounts-head-office role not found';
  END IF;
  
  RAISE NOTICE 'accounts-head-office role_id: %', v_role_id;
  
  -- Get Head Office location ID
  SELECT id INTO v_ho_location_id
  FROM locations
  WHERE type = 'head_office'
  LIMIT 1;
  
  IF v_ho_location_id IS NULL THEN
    RAISE EXCEPTION 'Head Office location not found';
  END IF;
  
  RAISE NOTICE 'Head Office location_id: %', v_ho_location_id;
  
  -- Find user by email or name (update this with actual email)
  SELECT id INTO v_user_id
  FROM user_profiles
  WHERE email ILIKE '%adwoa%' OR full_name ILIKE '%Adwoa%'
  LIMIT 1;
  
  IF v_user_id IS NOT NULL THEN
    -- Update user's role to accounts-head-office
    UPDATE user_profiles
    SET 
      role_id = v_role_id,
      location_id = v_ho_location_id
    WHERE id = v_user_id;
    
    RAISE NOTICE 'Updated user % to accounts-head-office role', v_user_id;
  ELSE
    RAISE NOTICE 'User not found. Please update email/name filter in the query.';
  END IF;
END $$;

-- 5. Verify the update
SELECT 
  up.id,
  up.full_name,
  up.email,
  r.name as role_name,
  r.id as role_id,
  l.name as location_name,
  l.type as location_type
FROM user_profiles up
LEFT JOIN roles r ON up.role_id = r.id
LEFT JOIN locations l ON up.location_id = l.id
WHERE r.name = 'accounts-head-office';

-- 6. Check estimates routed to head-office-accounts
SELECT 
  id,
  estimate_number,
  jcr_number,
  client_name,
  target_accounts_type,
  status,
  created_at
FROM estimates_table
WHERE target_accounts_type = 'head-office-accounts'
ORDER BY created_at DESC
LIMIT 10;

-- 7. Alternative: If role normalization is the issue, check actual role name
SELECT DISTINCT r.name
FROM roles r
INNER JOIN user_profiles up ON up.role_id = r.id
WHERE r.name ILIKE '%account%';

COMMENT ON SCRIPT IS 'Verifies and fixes Head Office Accounts role assignment to ensure proper invoice creation authorization';
