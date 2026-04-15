-- Add user_type field if it doesn't exist and ensure non-staff role exists
-- This script is safe to run multiple times

-- 1. Verify non-staff role exists
-- Removed invalid 'color' column from INSERT statement
INSERT INTO roles (name, display_name, description)
VALUES ('non-staff', 'Non-Staff User', 'External users and non-staff members')
ON CONFLICT (name) DO NOTHING;

-- 2. Ensure user_type column exists in user_profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'user_profiles' AND column_name = 'user_type'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN user_type TEXT DEFAULT 'staff';
  END IF;
END $$;

-- 3. Update existing records to have user_type based on role
UPDATE user_profiles SET user_type = 'non-staff' 
WHERE user_type IS NULL AND role_id IN (SELECT id FROM roles WHERE name = 'non-staff');

UPDATE user_profiles SET user_type = 'staff' 
WHERE user_type IS NULL AND role_id NOT IN (SELECT id FROM roles WHERE name = 'non-staff');

-- 4. Set NOT NULL constraint if not already set
ALTER TABLE user_profiles ALTER COLUMN user_type SET NOT NULL;

-- Verify migrations
SELECT 
  COUNT(*) as total_users,
  COUNT(CASE WHEN user_type = 'staff' THEN 1 END) as staff_users,
  COUNT(CASE WHEN user_type = 'non-staff' THEN 1 END) as non_staff_users
FROM user_profiles;
