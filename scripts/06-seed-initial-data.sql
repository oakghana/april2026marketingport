-- =====================================================
-- QCC Marketing App - Seed Initial Data
-- Script 06: Insert initial roles, permissions, and lookup data
-- =====================================================

-- Insert roles (table already created in script 01)
INSERT INTO roles (name, display_name, description) VALUES
  ('admin', 'Administrator', 'System administrator with full access'),
  ('director', 'Director', 'Executive director with approval authority'),
  ('hod', 'Head of Department', 'Department head with approval authority'),
  ('marketing-head', 'Marketing Head Office', 'Marketing head office with full marketing access'),
  ('marketing-regional', 'Marketing Regional', 'Regional marketing staff'),
  ('regional-account', 'Regional Account', 'Regional accounts staff'),
  ('accounts', 'Accounts', 'Accounts department staff'),
  ('staff', 'Staff', 'General staff member'),
  ('client', 'Client', 'External client')
ON CONFLICT (name) DO NOTHING;

-- Insert departments (table already created in script 01)
INSERT INTO departments (name, description) VALUES
  ('Marketing', 'Marketing Department'),
  ('Accounts', 'Accounts Department'),
  ('Operations', 'Operations Department'),
  ('Administration', 'Administration Department'),
  ('IT', 'Information Technology Department')
ON CONFLICT (name) DO NOTHING;

-- Removed ON CONFLICT since gps_code is not unique
-- Insert locations (table already created in script 01)
INSERT INTO locations (name, type, region, gps_code) 
SELECT * FROM (VALUES
  ('Head Office - Accra', 'head_office', 'Greater Accra', 'GA-105-8378'),
  ('Kumasi Regional Office', 'regional', 'Ashanti', 'AK-234-5671'),
  ('Takoradi Regional Office', 'regional', 'Western', 'WR-456-7823'),
  ('Tamale Regional Office', 'regional', 'Northern', 'NR-789-1234'),
  ('Cape Coast Regional Office', 'regional', 'Central', 'CR-345-6789')
) AS v(name, type, region, gps_code)
WHERE NOT EXISTS (
  SELECT 1 FROM locations WHERE locations.name = v.name
);

-- Insert payment terms (table already created in script 02)
INSERT INTO payment_terms (name, description, days) VALUES
  ('Immediate', 'Payment due immediately', 0),
  ('Net 7', 'Payment due within 7 days', 7),
  ('Net 14', 'Payment due within 14 days', 14),
  ('Net 30', 'Payment due within 30 days', 30),
  ('Net 60', 'Payment due within 60 days', 60),
  ('Cheque', 'Payment by cheque', 0),
  ('Bank Transfer', 'Payment by bank transfer', 0)
ON CONFLICT (name) DO NOTHING;

-- Insert chemicals (table already created in script 02)
INSERT INTO chemicals (name, unit_of_measure, rate_per_unit, category, is_active) VALUES
  ('Natural Pyrethrum', 'Liters', 120.00, 'Insecticide', true),
  ('NIMOZINE', 'Liters', 40.00, 'Insecticide', true),
  ('ANTI SNAKE CONCENTRATE', 'Liters', 99.99, 'Repellent', true),
  ('AGRO POWER', 'Liters', 83.00, 'Insecticide', true),
  ('BARAKI', 'Kg', 45.00, 'Rodenticide', true),
  ('Delta Ulv Fogger (Oil Base)', 'Liters', 0.09, 'Insecticide', true)
ON CONFLICT (name) DO NOTHING;

-- Insert ranks (table already created in script 02)
INSERT INTO ranks (name, level, is_active) VALUES
  ('Junior Officer', 1, true),
  ('Officer', 2, true),
  ('Senior Officer', 3, true),
  ('Principal Officer', 4, true),
  ('Assistant Manager', 5, true),
  ('Manager', 6, true),
  ('Senior Manager', 7, true),
  ('Director', 8, true)
ON CONFLICT (name) DO NOTHING;

-- Insert pest services (table already created in script 02)
INSERT INTO pest_services (name, category, default_rate, is_active) VALUES
  ('Insect Control (Mosquitoes, Cockroaches, Termites, Ants, Flies Etc) SPRAYING', 'Pest Control', 120.00, true),
  ('Rodent Control', 'Pest Control', 150.00, true),
  ('Fumigation Services', 'Pest Control', 200.00, true),
  ('Snake Repellent Application', 'Pest Control', 99.99, true),
  ('General Pest Inspection', 'Inspection', 50.00, true)
ON CONFLICT (name) DO NOTHING;

-- Removed marketing_categories insert since table doesn't exist

-- Removed ON CONFLICT since email is not unique in clients table
-- Insert clients (table already created in script 02)
INSERT INTO clients (name, contact_person, email, phone, address, location_id, is_active)
SELECT * FROM (VALUES
  ('Ghana Education Service', 'John Mensah', 'info@ges.gov.gh', '+233-XX-XXX-XXXX', 'Accra, Ghana', 
   (SELECT id FROM locations WHERE name = 'Head Office - Accra' LIMIT 1), true),
  ('Ministry of Health', 'Sarah Osei', 'info@moh.gov.gh', '+233-XX-XXX-XXXX', 'Accra, Ghana',
   (SELECT id FROM locations WHERE name = 'Head Office - Accra' LIMIT 1), true),
  ('Kumasi Metropolitan Assembly', 'Kwame Asante', 'info@kma.gov.gh', '+233-XX-XXX-XXXX', 'Kumasi, Ghana',
   (SELECT id FROM locations WHERE name = 'Kumasi Regional Office' LIMIT 1), true)
) AS v(name, contact_person, email, phone, address, location_id, is_active)
WHERE NOT EXISTS (
  SELECT 1 FROM clients WHERE clients.email = v.email
);

-- Insert administrator user profile
-- Note: This creates the user profile. The Supabase Auth user must be created separately.
INSERT INTO user_profiles (
  email,
  full_name,
  phone,
  role_id,
  department_id,
  location_id,
  user_type,
  is_active
) VALUES (
  'ohemengappiah@qccgh.com',
  'Ohemeng Appiah',
  '+233-XX-XXX-XXXX',
  (SELECT id FROM roles WHERE name = 'admin' LIMIT 1),
  (SELECT id FROM departments WHERE name = 'Administration' LIMIT 1),
  (SELECT id FROM locations WHERE name = 'Head Office - Accra' LIMIT 1),
  'staff',
  true
)
ON CONFLICT (email) DO UPDATE SET
  is_active = true,
  role_id = (SELECT id FROM roles WHERE name = 'admin' LIMIT 1);

-- Note: Password 'ghana' needs to be set through Supabase Auth
-- To set up authentication:
-- 1. Go to Supabase Dashboard > Authentication > Users
-- 2. Create a new user with email: ohemengappiah@qccgh.com
-- 3. Set password: ghana
-- 4. The user profile will automatically link to the auth user
