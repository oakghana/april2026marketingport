-- =====================================================
-- FIX: Ensure 'staff' role exists in roles table
-- =====================================================
-- The registration API expects a role named 'staff' to exist
-- This script ensures it exists or creates it
-- =====================================================

-- Check if 'staff' role exists
DO $$ 
BEGIN
  -- Insert 'staff' role if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM roles WHERE name = 'staff') THEN
    INSERT INTO roles (name, description, created_at, updated_at)
    VALUES ('staff', 'Default staff role for general employees', NOW(), NOW());
    RAISE NOTICE '✓ Created staff role';
  ELSE
    RAISE NOTICE '  staff role already exists';
  END IF;

  -- Insert other common roles if they don't exist
  IF NOT EXISTS (SELECT 1 FROM roles WHERE name = 'non-staff') THEN
    INSERT INTO roles (name, description, created_at, updated_at)
    VALUES ('non-staff', 'Non-staff user role', NOW(), NOW());
    RAISE NOTICE '✓ Created non-staff role';
  ELSE
    RAISE NOTICE '  non-staff role already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM roles WHERE name = 'admin') THEN
    INSERT INTO roles (name, description, created_at, updated_at)
    VALUES ('admin', 'System administrator role', NOW(), NOW());
    RAISE NOTICE '✓ Created admin role';
  ELSE
    RAISE NOTICE '  admin role already exists';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM roles WHERE name = 'marketing') THEN
    INSERT INTO roles (name, description, created_at, updated_at)
    VALUES ('marketing', 'Marketing department role', NOW(), NOW());
    RAISE NOTICE '✓ Created marketing role';
  ELSE
    RAISE NOTICE '  marketing role already exists';
  END IF;

END $$;

-- Show all roles
SELECT id, name, description, created_at 
FROM roles 
ORDER BY name;
