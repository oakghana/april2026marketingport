-- =====================================================
-- QCC Marketing App - Populate Departments Table
-- Script 31: Insert all COCOBOD departments
-- =====================================================

-- Clear existing departments (optional - remove if you want to keep existing data)
-- TRUNCATE TABLE departments CASCADE;

-- Insert all COCOBOD departments
-- Note: departments table uses 'name' column, not 'department_name'
INSERT INTO departments (name, description, created_at, updated_at) VALUES
('Accounts', 'Finance and accounting department', NOW(), NOW()),
('Audit', 'Internal audit', NOW(), NOW()),
('Audit Main Board', 'Main board audit division', NOW(), NOW()),
('Civil Works (COCOBOD)', 'Civil engineering and infrastructure', NOW(), NOW()),
('CHED (Cocoa Health and Extension Division)', 'Cocoa health and extension services', NOW(), NOW()),
('Cocoa Clinic', 'Medical services', NOW(), NOW()),
('Cocoa Clinic (Kumasi)', 'Medical services - Kumasi branch', NOW(), NOW()),
('Cocoa Marketing Company (CMC)', 'Cocoa marketing operations', NOW(), NOW()),
('Cocoa Processing Company', 'Cocoa processing operations', NOW(), NOW()),
('COCOBOD', 'Ghana Cocoa Board main office', NOW(), NOW()),
('COCOBOD Head Office', 'Central administration', NOW(), NOW()),
('CRIG (Cocoa Research Institute of Ghana)', 'Research and development', NOW(), NOW()),
('DMD (Deputy Managing Director)', 'Deputy managing director office', NOW(), NOW()),
('Estates', 'Property and estate management', NOW(), NOW()),
('Estates (COCOBOD)', 'COCOBOD estate management', NOW(), NOW()),
('Estates CMC', 'CMC estate management', NOW(), NOW()),
('Estates Department', 'General estate services', NOW(), NOW()),
('Estates Department (Cocoa House)', 'Cocoa House property management', NOW(), NOW()),
('Estates Department (Main Board)', 'Main board estate management', NOW(), NOW()),
('Finance – COCOBOD', 'Financial management', NOW(), NOW()),
('General Services', 'General administrative services', NOW(), NOW()),
('HR (Human Resources)', 'Human resource management', NOW(), NOW()),
('Human Resources Department', 'HR operations', NOW(), NOW()),
('Human Resources, Cocoa House', 'HR - Cocoa House', NOW(), NOW()),
('Human Resources, QCC', 'HR - Quality Control Company', NOW(), NOW()),
('Information Systems', 'IT and information systems', NOW(), NOW()),
('Marketing', 'Marketing and sales department', NOW(), NOW()),
('Marketing/Public Relations', 'Marketing and PR', NOW(), NOW()),
('Procurement', 'Procurement and supply chain', NOW(), NOW()),
('Public Affairs', 'Public relations and communications', NOW(), NOW()),
('QCC (Quality Control Company)', 'Quality control operations', NOW(), NOW()),
('QCC Training School', 'Quality control training center', NOW(), NOW()),
('Radio – General Service, COCOBOD', 'Radio broadcasting services', NOW(), NOW()),
('Research', 'Research and development', NOW(), NOW()),
('Seed Production Division', 'Cocoa seed production', NOW(), NOW()),
('Seed Production Unit', 'Seed production operations', NOW(), NOW()),
('Shea Unit', 'Shea butter production', NOW(), NOW()),
('Special Services', 'Special operations', NOW(), NOW()),
('SPD (Seed Production Division)', 'Seed production division', NOW(), NOW()),
('Training School', 'Training and capacity building', NOW(), NOW()),
('Transport', 'Transportation and logistics', NOW(), NOW())
ON CONFLICT (name) DO NOTHING;

-- Display success message
DO $$
DECLARE
  dept_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO dept_count FROM departments;
  
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'Department Population Complete!';
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'Total departments in table: %', dept_count;
  RAISE NOTICE '';
  RAISE NOTICE 'Departments inserted:';
  RAISE NOTICE '  - Accounts';
  RAISE NOTICE '  - Audit (2 variations)';
  RAISE NOTICE '  - CHED';
  RAISE NOTICE '  - Cocoa Clinic (2 variations)';
  RAISE NOTICE '  - CMC';
  RAISE NOTICE '  - COCOBOD (multiple divisions)';
  RAISE NOTICE '  - CRIG';
  RAISE NOTICE '  - Estates (5 variations)';
  RAISE NOTICE '  - Finance';
  RAISE NOTICE '  - HR (4 variations)';
  RAISE NOTICE '  - Marketing (2 variations)';
  RAISE NOTICE '  - QCC (2 variations)';
  RAISE NOTICE '  - SPD (2 variations)';
  RAISE NOTICE '  - And 10+ more departments';
  RAISE NOTICE '';
  RAISE NOTICE 'Next Steps:';
  RAISE NOTICE '1. Verify: SELECT * FROM departments ORDER BY department_name;';
  RAISE NOTICE '2. Test dropdown population in forms';
  RAISE NOTICE '3. Users can now select from 40+ departments or enter custom';
  RAISE NOTICE '==============================================';
END $$;
