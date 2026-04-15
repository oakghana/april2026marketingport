-- =====================================================
-- QCC Marketing App - Complete Master Setup Script
-- Run this single script to set up the entire database
-- =====================================================

-- =====================================================
-- STEP 0: THOROUGH CLEANUP
-- =====================================================

-- Disable triggers temporarily
SET session_replication_role = 'replica';

-- Drop estimates table/view safely regardless of current object type
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_views
    WHERE schemaname = 'public'
      AND viewname = 'estimates_table'
  ) THEN
    EXECUTE 'DROP VIEW IF EXISTS public.estimates_table CASCADE';
  ELSE
    EXECUTE 'DROP TABLE IF EXISTS public.estimates_table CASCADE';
  END IF;
END $$;

-- Drop all tables in reverse dependency order
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS payment_receipts CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS invoice_line_items CASCADE;
DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS estimate_line_items CASCADE;
DROP TABLE IF EXISTS estimates_table CASCADE;
DROP TABLE IF EXISTS card_requests CASCADE;
DROP TABLE IF EXISTS hotel_requests CASCADE;
DROP TABLE IF EXISTS flight_requests CASCADE;
DROP TABLE IF EXISTS meeting_requests CASCADE;
DROP TABLE IF EXISTS meetings CASCADE;
DROP TABLE IF EXISTS pest_requests CASCADE;
DROP TABLE IF EXISTS clients CASCADE;
DROP TABLE IF EXISTS payment_terms CASCADE;
DROP TABLE IF EXISTS pest_services CASCADE;
DROP TABLE IF EXISTS meeting_types CASCADE;
DROP TABLE IF EXISTS ranks CASCADE;
DROP TABLE IF EXISTS chemicals CASCADE;
DROP TABLE IF EXISTS facility_types CASCADE;
DROP TABLE IF EXISTS locations CASCADE;
DROP TABLE IF EXISTS user_profiles CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS departments CASCADE;
DROP TABLE IF EXISTS role_permissions CASCADE;
DROP TABLE IF EXISTS permissions CASCADE;
DROP TABLE IF EXISTS roles CASCADE;

-- Drop any remaining types
DROP TYPE IF EXISTS payment_terms CASCADE;
DROP TYPE IF EXISTS user_type CASCADE;
DROP TYPE IF EXISTS location_type CASCADE;
DROP TYPE IF EXISTS request_status CASCADE;

-- Re-enable triggers
SET session_replication_role = 'origin';

-- =====================================================
-- STEP 1: CREATE ROLES AND USERS TABLES
-- =====================================================

-- Create roles table
CREATE TABLE roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create permissions table
CREATE TABLE permissions (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create role_permissions junction table
CREATE TABLE role_permissions (
  role_id INTEGER REFERENCES roles(id) ON DELETE CASCADE,
  permission_id INTEGER REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

-- Create departments table
CREATE TABLE departments (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create locations table
CREATE TABLE locations (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  type VARCHAR(50) CHECK (type IN ('head_office', 'regional', 'branch')),
  region VARCHAR(100),
  gps_code VARCHAR(50),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create user_profiles table
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  staff_number VARCHAR(50),
  role_id INTEGER REFERENCES roles(id),
  department_id INTEGER REFERENCES departments(id),
  location_id INTEGER REFERENCES locations(id),
  rank VARCHAR(100),
  user_type VARCHAR(20) CHECK (user_type IN ('staff', 'non-staff')) DEFAULT 'staff',
  head_of_department_id UUID REFERENCES user_profiles(id),
  is_active BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Link departments to their designated HOD after user_profiles exists
ALTER TABLE departments
  ADD COLUMN IF NOT EXISTS hod_id UUID REFERENCES user_profiles(id);

-- =====================================================
-- STEP 2: CREATE LOOKUP TABLES
-- =====================================================

CREATE TABLE chemicals (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) UNIQUE NOT NULL,
  unit_of_measure VARCHAR(50),
  rate_per_unit DECIMAL(10, 2),
  category VARCHAR(100),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE ranks (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  level INTEGER,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE pest_services (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  category VARCHAR(100),
  default_rate DECIMAL(10, 2),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE facility_types (
  id SERIAL PRIMARY KEY,
  facility_name VARCHAR(150) UNIQUE NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE payment_terms (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  days INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE meeting_types (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE clients (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  contact_person VARCHAR(255),
  email VARCHAR(255),
  phone VARCHAR(20),
  address TEXT,
  location_id INTEGER REFERENCES locations(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- STEP 3: CREATE REQUEST TABLES
-- =====================================================

CREATE TABLE pest_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number VARCHAR(50) UNIQUE NOT NULL,
  client_id INTEGER REFERENCES clients(id),
  client_name VARCHAR(255),
  client_contact VARCHAR(255),
  client_phone VARCHAR(20),
  client_email VARCHAR(255),
  service_location TEXT,
  pest_service_id INTEGER REFERENCES pest_services(id),
  service_description TEXT,
  requested_by UUID REFERENCES user_profiles(id),
  assigned_to UUID REFERENCES user_profiles(id),
  status VARCHAR(50) DEFAULT 'pending',
  priority VARCHAR(20) DEFAULT 'normal',
  scheduled_date DATE,
  completed_date DATE,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE meeting_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number VARCHAR(50) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  meeting_date TIMESTAMPTZ NOT NULL,
  duration_hours DECIMAL(4,2),
  location TEXT,
  location_id INTEGER REFERENCES locations(id),
  custom_location VARCHAR(255),
  meeting_type_id INTEGER REFERENCES meeting_types(id),
  custom_meeting_type VARCHAR(100),
  custom_department TEXT,
  department_id INTEGER REFERENCES departments(id),
  requested_by UUID REFERENCES user_profiles(id),
  rank_id INTEGER REFERENCES ranks(id),
  custom_rank TEXT,
  attendees TEXT[],
  attendee_count INTEGER,
  estimated_cost DECIMAL(10, 2),
  agenda TEXT,
  special_requirements TEXT,
  status VARCHAR(50) DEFAULT 'pending',
  notes TEXT,
  hod_id UUID REFERENCES user_profiles(id),
  hod_approved BOOLEAN,
  hod_approval_date TIMESTAMPTZ,
  hod_comments TEXT,
  marketing_approved BOOLEAN DEFAULT false,
  marketing_approval_date TIMESTAMPTZ,
  assigned_to UUID REFERENCES user_profiles(id),
  assigned_at TIMESTAMPTZ,
  assignment_notes TEXT,
  require_water BOOLEAN DEFAULT false,
  require_snack BOOLEAN DEFAULT false,
  require_chocolate BOOLEAN DEFAULT false,
  require_lunch BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE flight_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number VARCHAR(50) UNIQUE NOT NULL,
  passenger_name VARCHAR(255) NOT NULL,
  departure_city VARCHAR(100),
  arrival_city VARCHAR(100),
  departure_date DATE,
  return_date DATE,
  flight_class VARCHAR(50),
  requested_by UUID REFERENCES user_profiles(id),
  status VARCHAR(50) DEFAULT 'pending',
  estimated_cost DECIMAL(10, 2),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE hotel_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number VARCHAR(50) UNIQUE NOT NULL,
  guest_name VARCHAR(255) NOT NULL,
  hotel_name VARCHAR(255),
  city VARCHAR(100),
  check_in_date DATE,
  check_out_date DATE,
  room_type VARCHAR(50),
  requested_by UUID REFERENCES user_profiles(id),
  status VARCHAR(50) DEFAULT 'pending',
  estimated_cost DECIMAL(10, 2),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE card_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number VARCHAR(50) UNIQUE NOT NULL,
  card_type VARCHAR(100) NOT NULL,
  purpose TEXT,
  requested_amount DECIMAL(10, 2),
  requested_by UUID REFERENCES user_profiles(id),
  status VARCHAR(50) DEFAULT 'pending',
  approved_amount DECIMAL(10, 2),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- STEP 4: CREATE FINANCIAL TABLES
-- =====================================================

CREATE TABLE estimates_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  estimate_number VARCHAR(50) UNIQUE NOT NULL,
  pest_request_id UUID REFERENCES pest_requests(id),
  client_id INTEGER REFERENCES clients(id),
  client_name VARCHAR(255),
  service_description TEXT,
  subtotal DECIMAL(10, 2) DEFAULT 0,
  tax_amount DECIMAL(10, 2) DEFAULT 0,
  total_amount DECIMAL(10, 2) DEFAULT 0,
  status VARCHAR(50) DEFAULT 'draft',
  valid_until DATE,
  prepared_by UUID REFERENCES user_profiles(id),
  approved_by UUID REFERENCES user_profiles(id),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE estimate_line_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  estimate_id UUID REFERENCES estimates_table(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  quantity DECIMAL(10, 2) DEFAULT 1,
  unit_price DECIMAL(10, 2) DEFAULT 0,
  total DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  estimate_id UUID REFERENCES estimates_table(id),
  pest_request_id UUID REFERENCES pest_requests(id),
  client_id INTEGER REFERENCES clients(id),
  client_name VARCHAR(255),
  invoice_date DATE DEFAULT CURRENT_DATE,
  due_date DATE,
  payment_terms_id INTEGER REFERENCES payment_terms(id),
  subtotal DECIMAL(10, 2) DEFAULT 0,
  tax_amount DECIMAL(10, 2) DEFAULT 0,
  total_amount DECIMAL(10, 2) DEFAULT 0,
  amount_paid DECIMAL(10, 2) DEFAULT 0,
  balance_due DECIMAL(10, 2) DEFAULT 0,
  status VARCHAR(50) DEFAULT 'unpaid',
  prepared_by UUID REFERENCES user_profiles(id),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE invoice_line_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  quantity DECIMAL(10, 2) DEFAULT 1,
  unit_price DECIMAL(10, 2) DEFAULT 0,
  total DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_number VARCHAR(50) UNIQUE NOT NULL,
  invoice_id UUID REFERENCES invoices(id),
  client_id INTEGER REFERENCES clients(id),
  payment_date DATE DEFAULT CURRENT_DATE,
  amount DECIMAL(10, 2) NOT NULL,
  payment_method VARCHAR(50),
  reference_number VARCHAR(100),
  status VARCHAR(50) DEFAULT 'completed',
  received_by UUID REFERENCES user_profiles(id),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE payment_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_number VARCHAR(50) UNIQUE NOT NULL,
  payment_id UUID REFERENCES payments(id),
  issued_date DATE DEFAULT CURRENT_DATE,
  issued_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- STEP 5: CREATE AUDIT AND NOTIFICATION TABLES
-- =====================================================

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES user_profiles(id),
  action VARCHAR(100) NOT NULL,
  table_name VARCHAR(100),
  record_id VARCHAR(100),
  old_values JSONB,
  new_values JSONB,
  ip_address VARCHAR(50),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES user_profiles(id),
  title VARCHAR(255) NOT NULL,
  message TEXT,
  type VARCHAR(50) DEFAULT 'info',
  is_read BOOLEAN DEFAULT false,
  link VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- STEP 6: CREATE INDEXES FOR PERFORMANCE
-- =====================================================

CREATE INDEX idx_pest_requests_status ON pest_requests(status);
CREATE INDEX idx_pest_requests_client ON pest_requests(client_id);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_client ON invoices(client_id);
CREATE INDEX idx_payments_invoice ON payments(invoice_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_user_profiles_email ON user_profiles(email);
CREATE INDEX idx_user_profiles_role ON user_profiles(role_id);
CREATE INDEX idx_meeting_requests_location_id ON meeting_requests(location_id);
CREATE INDEX idx_meeting_requests_meeting_type_id ON meeting_requests(meeting_type_id);
CREATE INDEX idx_meeting_requests_department_id ON meeting_requests(department_id);
CREATE INDEX idx_meeting_requests_hod_id ON meeting_requests(hod_id);
CREATE INDEX idx_meeting_requests_hod_approved ON meeting_requests(hod_approved) WHERE hod_approved IS NOT TRUE;
CREATE INDEX idx_meeting_requests_assigned_to ON meeting_requests(assigned_to);
CREATE INDEX idx_meeting_requests_meeting_date ON meeting_requests(meeting_date);

-- =====================================================
-- STEP 7: INSERT INITIAL DATA
-- =====================================================

-- Keep the canonical role list aligned with lib/roles.ts and route-permissions.ts
INSERT INTO roles (name, display_name, description) VALUES
  ('admin', 'Administrator', 'System administrator with full access'),
  ('director', 'Director', 'Executive director with approval authority'),
  ('hod', 'Head of Department', 'Department head with approval authority'),
  ('regional-manager', 'Regional Manager', 'Regional department head / branch HOD'),
  ('marketing-head', 'Head Office Marketing Head', 'Head office marketing lead with approval authority'),
  ('marketing-head-office', 'Marketing Head Office', 'Legacy head office marketing role (kept for compatibility)'),
  ('marketing-staff-ho', 'Head Office Marketing Staff', 'Head office marketing staff requiring module head approval'),
  ('marketing-staff', 'Marketing Staff', 'General marketing staff member'),
  ('marketing-regional', 'Marketing Regional', 'Legacy regional marketing role name'),
  ('regional-marketing', 'Regional Marketing', 'Regional marketing staff with location scope'),
  ('accounts', 'Accounts', 'Accounts department staff'),
  ('accounts-head-office', 'Head Office Accounts', 'Head office finance controllers'),
  ('accounts-staff', 'Accounts Staff', 'Accounts support personnel'),
  ('regional-account', 'Regional Account', 'Legacy regional accounts role name'),
  ('regional-accounts', 'Regional Accounts', 'Regional accounts and finance team'),
  ('staff', 'Staff User', 'General staff member'),
  ('non-staff', 'Non-Staff User', 'External/non-staff requester'),
  ('client', 'Client', 'Legacy client role (use non-staff)')
ON CONFLICT (name) DO NOTHING;

-- Insert departments
INSERT INTO departments (name, description) VALUES
  ('Marketing', 'Marketing Department'),
  ('Accounts', 'Accounts Department'),
  ('Operations', 'Operations Department'),
  ('Administration', 'Administration Department'),
  ('IT', 'Information Technology Department');

-- Insert locations
INSERT INTO locations (name, type, region, gps_code) VALUES
  ('Head Office - Accra', 'head_office', 'Greater Accra', 'GA-105-8378'),
  ('Kumasi Regional Office', 'regional', 'Ashanti', 'AK-234-5671'),
  ('Takoradi Regional Office', 'regional', 'Western', 'WR-456-7823'),
  ('Tamale Regional Office', 'regional', 'Northern', 'NR-789-1234'),
  ('Cape Coast Regional Office', 'regional', 'Central', 'CR-345-6789');

-- Insert payment terms
INSERT INTO payment_terms (name, description, days) VALUES
  ('Immediate', 'Payment due immediately', 0),
  ('Net 7', 'Payment due within 7 days', 7),
  ('Net 14', 'Payment due within 14 days', 14),
  ('Net 30', 'Payment due within 30 days', 30),
  ('Net 60', 'Payment due within 60 days', 60),
  ('Cheque', 'Payment by cheque', 0),
  ('Bank Transfer', 'Payment by bank transfer', 0);

-- Insert meeting types
INSERT INTO meeting_types (name, description) VALUES
  ('Strategy Session', 'Strategic planning and decision-making meetings'),
  ('Client Meeting', 'Meetings with clients or stakeholders'),
  ('Team Meeting', 'Internal team discussions and updates'),
  ('Training', 'Training sessions and workshops'),
  ('Review Meeting', 'Performance or project review meetings'),
  ('Other', 'Other types of meetings')
ON CONFLICT (name) DO NOTHING;

-- Insert chemicals
INSERT INTO chemicals (name, unit_of_measure, rate_per_unit, category, is_active) VALUES
  ('Natural Pyrethrum', 'Liters', 120.00, 'Insecticide', true),
  ('NIMOZINE', 'Liters', 40.00, 'Insecticide', true),
  ('ANTI SNAKE CONCENTRATE', 'Liters', 99.99, 'Repellent', true),
  ('AGRO POWER', 'Liters', 83.00, 'Insecticide', true),
  ('BARAKI', 'Kg', 45.00, 'Rodenticide', true),
  ('Delta Ulv Fogger (Oil Base)', 'Liters', 0.09, 'Insecticide', true);

-- Insert ranks
INSERT INTO ranks (name, level, is_active) VALUES
  ('Junior Officer', 1, true),
  ('Officer', 2, true),
  ('Senior Officer', 3, true),
  ('Principal Officer', 4, true),
  ('Assistant Manager', 5, true),
  ('Manager', 6, true),
  ('Senior Manager', 7, true),
  ('Director', 8, true);

-- Insert pest services
INSERT INTO pest_services (name, category, default_rate, is_active) VALUES
  ('Insect Control (Mosquitoes, Cockroaches, Termites, Ants, Flies Etc) SPRAYING', 'Pest Control', 120.00, true),
  ('Rodent Control', 'Pest Control', 150.00, true),
  ('Fumigation Services', 'Pest Control', 200.00, true),
  ('Snake Repellent Application', 'Pest Control', 99.99, true),
  ('General Pest Inspection', 'Inspection', 50.00, true);

-- Insert test administrator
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
);

-- =====================================================
-- SETUP COMPLETE
-- =====================================================
-- Next steps:
-- 1. Run script 08-setup-rls-policies.sql to enable Row Level Security
-- 2. Visit /setup-users to create Supabase Auth users
-- 3. Login with: ohemengappiah@qccgh.com / ghana
-- =====================================================
