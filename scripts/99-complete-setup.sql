-- =====================================================
-- 🚨🚨🚨 WARNING: DESTRUCTIVE SCRIPT 🚨🚨🚨
-- =====================================================
-- ⚠️  THIS SCRIPT DELETES ALL DATA IN YOUR DATABASE!
-- ⚠️  ALL USERS WILL BE DELETED!
-- ⚠️  ALL REQUESTS WILL BE DELETED!
-- ⚠️  ALL ESTIMATES WILL BE DELETED!
-- ⚠️  ALL INVOICES WILL BE DELETED!
-- ⚠️  EVERYTHING WILL BE WIPED OUT!
-- =====================================================
--
-- 🔴 ONLY USE THIS FOR:
-- ✅ Fresh database setup (first time)
-- ✅ Development/testing environments
-- ✅ When you want to start over from scratch
--
-- 🔴 DO NOT USE THIS IF:
-- ❌ You have production data
-- ❌ You have existing users
-- ❌ You have any requests or estimates
-- ❌ You want to add features (use migration scripts instead)
--
-- ✅ FOR SAFE MIGRATIONS WITH DATA PRESERVATION:
-- Use: scripts/add-regional-manager-role.sql
-- Use: scripts/add-marketing-head-office-role.sql
-- Read: SAFE_MIGRATION_GUIDE.md
--
-- =====================================================
-- COMPLETE DATABASE SETUP SCRIPT
-- =====================================================
-- This script does everything in one go:
-- 1. Cleans up existing tables (DELETES ALL DATA)
-- 2. Creates all tables with proper structure
-- 3. Inserts initial lookup data
-- 4. Sets up RLS policies for security
-- 
-- Run this ONE script ONLY for fresh database setup
-- =====================================================

-- =====================================================
-- STEP 1: CLEANUP
-- =====================================================

-- Drop all existing tables in reverse dependency order
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS invoice_line_items CASCADE;
DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS estimate_line_items CASCADE;
DROP TABLE IF EXISTS estimates_table CASCADE;
DROP TABLE IF EXISTS card_requests CASCADE;
DROP TABLE IF EXISTS hotel_requests CASCADE;
DROP TABLE IF EXISTS flight_requests CASCADE;
DROP TABLE IF EXISTS meeting_requests CASCADE;
DROP TABLE IF EXISTS pest_requests CASCADE;
DROP TABLE IF EXISTS clients CASCADE;
DROP TABLE IF EXISTS payment_terms CASCADE;
DROP TABLE IF EXISTS pest_services CASCADE;
DROP TABLE IF EXISTS ranks CASCADE;
DROP TABLE IF EXISTS chemicals CASCADE;
DROP TABLE IF EXISTS user_profiles CASCADE;
DROP TABLE IF EXISTS locations CASCADE;
DROP TABLE IF EXISTS departments CASCADE;
DROP TABLE IF EXISTS roles CASCADE;

-- =====================================================
-- STEP 2: CREATE TABLES
-- =====================================================

-- Roles table
CREATE TABLE roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Departments table
CREATE TABLE departments (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Locations table
CREATE TABLE locations (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  region VARCHAR(50),
  type VARCHAR(20) CHECK (type IN ('head-office', 'regional')),
  address TEXT,
  gps_code VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User profiles table
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  staff_number VARCHAR(50),
  role_id INTEGER REFERENCES roles(id),
  department_id INTEGER REFERENCES departments(id),
  location_id INTEGER REFERENCES locations(id),
  rank VARCHAR(50),
  user_type VARCHAR(20) CHECK (user_type IN ('staff', 'non-staff')),
  head_of_department_id UUID REFERENCES user_profiles(id),
  is_active BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Lookup tables
CREATE TABLE chemicals (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  category VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE ranks (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL,
  level INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE pest_services (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE payment_terms (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  days INTEGER,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE clients (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20),
  address TEXT,
  location_id INTEGER REFERENCES locations(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Request tables
CREATE TABLE pest_requests (
  id SERIAL PRIMARY KEY,
  client_id INTEGER REFERENCES clients(id),
  requested_by UUID REFERENCES user_profiles(id),
  assigned_to UUID REFERENCES user_profiles(id),
  service_type VARCHAR(100),
  description TEXT,
  status VARCHAR(20) DEFAULT 'pending',
  priority VARCHAR(20) DEFAULT 'normal',
  location_id INTEGER REFERENCES locations(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE meeting_requests (
  id SERIAL PRIMARY KEY,
  requested_by UUID REFERENCES user_profiles(id),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  agenda TEXT,
  custom_department VARCHAR(100),
  custom_rank VARCHAR(50),
  attendee_count INTEGER,
  meeting_date TIMESTAMP,
  duration_hours DECIMAL(4, 2),
  location VARCHAR(255),
  require_water BOOLEAN DEFAULT false,
  require_snack BOOLEAN DEFAULT false,
  require_chocolate BOOLEAN DEFAULT false,
  require_lunch BOOLEAN DEFAULT false,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE flight_requests (
  id SERIAL PRIMARY KEY,
  requested_by UUID REFERENCES user_profiles(id),
  departure_city VARCHAR(100),
  arrival_city VARCHAR(100),
  departure_date TIMESTAMP,
  return_date TIMESTAMP,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE hotel_requests (
  id SERIAL PRIMARY KEY,
  requested_by UUID REFERENCES user_profiles(id),
  hotel_name VARCHAR(255),
  city VARCHAR(100),
  check_in_date TIMESTAMP,
  check_out_date TIMESTAMP,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE card_requests (
  id SERIAL PRIMARY KEY,
  requested_by UUID REFERENCES user_profiles(id),
  card_type VARCHAR(50),
  purpose TEXT,
  amount DECIMAL(10, 2),
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Financial tables
CREATE TABLE estimates_table (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  estimate_number VARCHAR(50) UNIQUE NOT NULL,
  jcr_number VARCHAR(50),
  client_id INTEGER REFERENCES clients(id),
  pest_request_id INTEGER REFERENCES pest_requests(id),
  created_by UUID REFERENCES user_profiles(id),
  total_amount DECIMAL(10, 2),
  status VARCHAR(20) DEFAULT 'draft',
  valid_until DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE estimate_line_items (
  id SERIAL PRIMARY KEY,
  estimate_id UUID REFERENCES estimates_table(id) ON DELETE CASCADE,
  description TEXT,
  quantity INTEGER,
  unit_price DECIMAL(10, 2),
  total DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE invoices (
  id SERIAL PRIMARY KEY,
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  estimate_id UUID REFERENCES estimates_table(id),
  client_id INTEGER REFERENCES clients(id),
  created_by UUID REFERENCES user_profiles(id),
  total_amount DECIMAL(10, 2),
  status VARCHAR(20) DEFAULT 'pending',
  due_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE invoice_line_items (
  id SERIAL PRIMARY KEY,
  invoice_id INTEGER REFERENCES invoices(id) ON DELETE CASCADE,
  description TEXT,
  quantity INTEGER,
  unit_price DECIMAL(10, 2),
  total DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE payments (
  id SERIAL PRIMARY KEY,
  payment_number VARCHAR(50) UNIQUE NOT NULL,
  invoice_id INTEGER REFERENCES invoices(id),
  amount DECIMAL(10, 2),
  payment_method VARCHAR(50),
  payment_date DATE,
  status VARCHAR(20) DEFAULT 'pending',
  created_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Audit and notifications
CREATE TABLE audit_logs (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES user_profiles(id),
  action VARCHAR(100),
  table_name VARCHAR(100),
  record_id INTEGER,
  changes JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES user_profiles(id),
  title VARCHAR(255),
  message TEXT,
  type VARCHAR(50),
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- STEP 3: INSERT INITIAL DATA
-- =====================================================

-- Insert roles
INSERT INTO roles (name, display_name, description) VALUES
  ('admin', 'Administrator', 'Full system access'),
  ('director', 'Director', 'Executive level access'),
  ('hod', 'Head of Department', 'Department head at Head Office'),
  ('regional-manager', 'Regional Manager', 'Department head at regional branch'),
  ('marketing-head', 'Head Office Marketing Head', 'Head office marketing module head responsible for approvals and assignments'),
  ('marketing-staff-ho', 'Head Office Marketing Staff', 'Marketing staff at head office location (requires module head approval for estimates)'),
  ('marketing-head-office', 'Marketing Head Office', 'Head office marketing staff (deprecated - use marketing-staff-ho)'),
  ('marketing-regional', 'Regional Marketing', 'Regional marketing staff'),
  ('accounts', 'Accounts', 'Financial management'),
  ('regional-account', 'Regional Account', 'Regional financial staff'),
  ('staff', 'Staff', 'General staff member'),
  ('client', 'Client', 'External client');

-- Insert departments
INSERT INTO departments (name, description) VALUES
  ('Marketing', 'Marketing and sales department'),
  ('Accounts', 'Finance and accounting department'),
  ('Operations', 'Operations and logistics'),
  ('Administration', 'Administrative services'),
  ('IT', 'Information technology');

-- Insert locations
INSERT INTO locations (name, region, type) VALUES
  ('Head Office', 'Greater Accra', 'head-office'),
  ('Kumasi Branch', 'Ashanti', 'regional'),
  ('Takoradi Branch', 'Western', 'regional'),
  ('Tamale Branch', 'Northern', 'regional');

-- Insert lookup data
INSERT INTO chemicals (name, category) VALUES
  ('Permethrin', 'Insecticide'),
  ('Cypermethrin', 'Insecticide'),
  ('Fipronil', 'Termiticide'),
  ('Imidacloprid', 'Insecticide');

INSERT INTO ranks (name, level) VALUES
  ('Junior', 1),
  ('Senior', 2),
  ('Lead', 3),
  ('Manager', 4);

INSERT INTO pest_services (name, description) VALUES
  ('Termite Control', 'Termite inspection and treatment'),
  ('Rodent Control', 'Rat and mouse control'),
  ('Fumigation', 'General pest fumigation'),
  ('Bed Bug Treatment', 'Bed bug extermination');

INSERT INTO payment_terms (name, days) VALUES
  ('Net 30', 30),
  ('Net 60', 60),
  ('Due on Receipt', 0);

-- =====================================================
-- STEP 4: ENABLE RLS AND CREATE POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE chemicals ENABLE ROW LEVEL SECURITY;
ALTER TABLE ranks ENABLE ROW LEVEL SECURITY;
ALTER TABLE pest_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE pest_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE flight_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotel_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE card_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE estimates_table ENABLE ROW LEVEL SECURITY;
ALTER TABLE estimate_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- PUBLIC READ POLICIES FOR LOOKUP TABLES (for authenticated users)
CREATE POLICY "Allow authenticated users to read roles" ON roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated users to read departments" ON departments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated users to read locations" ON locations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated users to read chemicals" ON chemicals FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated users to read ranks" ON ranks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated users to read pest_services" ON pest_services FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated users to read payment_terms" ON payment_terms FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated users to read clients" ON clients FOR SELECT TO authenticated USING (true);

-- ANONYMOUS ACCESS FOR REGISTRATION (critical for registration form)
CREATE POLICY "Allow anonymous to read departments for registration" ON departments FOR SELECT TO anon USING (true);
CREATE POLICY "Allow anonymous to read locations for registration" ON locations FOR SELECT TO anon USING (true);
CREATE POLICY "Allow anonymous to read roles for registration" ON roles FOR SELECT TO anon USING (true);

-- USER PROFILES POLICIES
CREATE POLICY "Users can read own profile" ON user_profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON user_profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Service role has full access to profiles" ON user_profiles FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Allow profile creation during registration" ON user_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can read all profiles" ON user_profiles FOR SELECT TO authenticated 
  USING (EXISTS (SELECT 1 FROM user_profiles up JOIN roles r ON up.role_id = r.id WHERE up.id = auth.uid() AND r.name = 'admin'));
CREATE POLICY "Admins can update all profiles" ON user_profiles FOR UPDATE TO authenticated 
  USING (EXISTS (SELECT 1 FROM user_profiles up JOIN roles r ON up.role_id = r.id WHERE up.id = auth.uid() AND r.name = 'admin'));

-- PEST REQUESTS POLICIES
CREATE POLICY "Users can read own pest requests" ON pest_requests FOR SELECT TO authenticated USING (requested_by = auth.uid());
CREATE POLICY "Users can create pest requests" ON pest_requests FOR INSERT TO authenticated WITH CHECK (requested_by = auth.uid());
CREATE POLICY "Users can update own pending pest requests" ON pest_requests FOR UPDATE TO authenticated USING (requested_by = auth.uid() AND status = 'pending');
CREATE POLICY "HODs and admins can read all pest requests" ON pest_requests FOR SELECT TO authenticated 
  USING (EXISTS (SELECT 1 FROM user_profiles up JOIN roles r ON up.role_id = r.id WHERE up.id = auth.uid() AND r.name IN ('admin', 'director', 'hod', 'regional-manager')));
CREATE POLICY "HODs and admins can update pest requests" ON pest_requests FOR UPDATE TO authenticated 
  USING (EXISTS (SELECT 1 FROM user_profiles up JOIN roles r ON up.role_id = r.id WHERE up.id = auth.uid() AND r.name IN ('admin', 'director', 'hod', 'regional-manager')));
-- ESTIMATES POLICIES
CREATE POLICY "Users can read estimates" ON estimates_table FOR SELECT TO authenticated USING (true);
CREATE POLICY "Marketing and admins can create estimates" ON estimates_table FOR INSERT TO authenticated 
  WITH CHECK (EXISTS (SELECT 1 FROM user_profiles up JOIN roles r ON up.role_id = r.id WHERE up.id = auth.uid() AND r.name IN ('marketing-regional', 'marketing-head', 'marketing-head-office', 'marketing-staff-ho', 'admin')));
CREATE POLICY "Marketing and admins can update estimates" ON estimates_table FOR UPDATE TO authenticated 
  USING (EXISTS (SELECT 1 FROM user_profiles up JOIN roles r ON up.role_id = r.id WHERE up.id = auth.uid() AND r.name IN ('marketing-regional', 'marketing-head', 'marketing-head-office', 'marketing-staff-ho', 'admin')));
  USING (EXISTS (SELECT 1 FROM user_profiles up JOIN roles r ON up.role_id = r.id WHERE up.id = auth.uid() AND r.name IN ('marketing-regional', 'marketing-head', 'admin')));

-- INVOICES POLICIES
CREATE POLICY "Users can read invoices" ON invoices FOR SELECT TO authenticated USING (true);
CREATE POLICY "Accounts and admins can create invoices" ON invoices FOR INSERT TO authenticated 
  WITH CHECK (EXISTS (SELECT 1 FROM user_profiles up JOIN roles r ON up.role_id = r.id WHERE up.id = auth.uid() AND r.name IN ('accounts', 'regional-account', 'admin')));
CREATE POLICY "Accounts and admins can update invoices" ON invoices FOR UPDATE TO authenticated 
  USING (EXISTS (SELECT 1 FROM user_profiles up JOIN roles r ON up.role_id = r.id WHERE up.id = auth.uid() AND r.name IN ('accounts', 'regional-account', 'admin')));

-- PAYMENTS POLICIES
CREATE POLICY "Users can read payments" ON payments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Accounts and admins can create payments" ON payments FOR INSERT TO authenticated 
  WITH CHECK (EXISTS (SELECT 1 FROM user_profiles up JOIN roles r ON up.role_id = r.id WHERE up.id = auth.uid() AND r.name IN ('accounts', 'regional-account', 'admin')));
CREATE POLICY "Accounts and admins can update payments" ON payments FOR UPDATE TO authenticated 
  USING (EXISTS (SELECT 1 FROM user_profiles up JOIN roles r ON up.role_id = r.id WHERE up.id = auth.uid() AND r.name IN ('accounts', 'regional-account', 'admin')));

-- NOTIFICATIONS POLICIES
CREATE POLICY "Users can read own notifications" ON notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can update own notifications" ON notifications FOR UPDATE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "System can create notifications" ON notifications FOR INSERT TO authenticated WITH CHECK (true);

-- AUDIT LOGS POLICIES
CREATE POLICY "Admins can read audit logs" ON audit_logs FOR SELECT TO authenticated 
  USING (EXISTS (SELECT 1 FROM user_profiles up JOIN roles r ON up.role_id = r.id WHERE up.id = auth.uid() AND r.name = 'admin'));
CREATE POLICY "System can insert audit logs" ON audit_logs FOR INSERT TO authenticated WITH CHECK (true);

-- =====================================================
-- STEP 5: CREATE INDEXES FOR PERFORMANCE
-- =====================================================

CREATE INDEX idx_user_profiles_email ON user_profiles(email);
CREATE INDEX idx_user_profiles_role ON user_profiles(role_id);
CREATE INDEX idx_pest_requests_status ON pest_requests(status);
CREATE INDEX idx_pest_requests_client ON pest_requests(client_id);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_payments_invoice ON payments(invoice_id);

-- =====================================================
-- SETUP COMPLETE
-- =====================================================
-- Next steps:
-- 1. Visit /setup-users to create authentication users
-- 2. Login with: ohemengappiah@qccgh.com / ghana
-- =====================================================
