-- =====================================================
-- Row Level Security (RLS) Policies
-- =====================================================
-- This script sets up RLS policies for all tables
-- Run this after creating all tables (master setup script)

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

-- =====================================================
-- PUBLIC READ POLICIES FOR LOOKUP TABLES
-- These tables contain reference data that all users need to read
-- =====================================================

-- Roles: Allow all authenticated users to read
CREATE POLICY "Allow authenticated users to read roles"
  ON roles FOR SELECT
  TO authenticated
  USING (true);

-- Departments: Allow all authenticated users to read
CREATE POLICY "Allow authenticated users to read departments"
  ON departments FOR SELECT
  TO authenticated
  USING (true);

-- Locations: Allow all authenticated users to read
CREATE POLICY "Allow authenticated users to read locations"
  ON locations FOR SELECT
  TO authenticated
  USING (true);

-- Chemicals: Allow all authenticated users to read
CREATE POLICY "Allow authenticated users to read chemicals"
  ON chemicals FOR SELECT
  TO authenticated
  USING (true);

-- Ranks: Allow all authenticated users to read
CREATE POLICY "Allow authenticated users to read ranks"
  ON ranks FOR SELECT
  TO authenticated
  USING (true);

-- Pest Services: Allow all authenticated users to read
CREATE POLICY "Allow authenticated users to read pest_services"
  ON pest_services FOR SELECT
  TO authenticated
  USING (true);

-- Payment Terms: Allow all authenticated users to read
CREATE POLICY "Allow authenticated users to read payment_terms"
  ON payment_terms FOR SELECT
  TO authenticated
  USING (true);

-- Clients: Allow all authenticated users to read
CREATE POLICY "Allow authenticated users to read clients"
  ON clients FOR SELECT
  TO authenticated
  USING (true);

-- =====================================================
-- ANON ACCESS FOR REGISTRATION
-- Allow anonymous users to read lookup data for registration form
-- =====================================================

CREATE POLICY "Allow anonymous to read departments for registration"
  ON departments FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow anonymous to read locations for registration"
  ON locations FOR SELECT
  TO anon
  USING (true);

-- =====================================================
-- USER PROFILES POLICIES
-- =====================================================

-- Allow users to read their own profile
CREATE POLICY "Users can read own profile"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Allow users to update their own profile
CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

-- Allow service role to insert user profiles (for registration)
CREATE POLICY "Service role can insert user profiles"
  ON user_profiles FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Allow admins to read all profiles using role check
CREATE POLICY "Admins can read all profiles"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name = 'admin'
    )
  );

-- Allow admins to update all profiles using role check
CREATE POLICY "Admins can update all profiles"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name = 'admin'
    )
  );

-- =====================================================
-- PEST REQUESTS POLICIES
-- =====================================================

-- Users can read their own requests
CREATE POLICY "Users can read own pest requests"
  ON pest_requests FOR SELECT
  TO authenticated
  USING (requested_by = auth.uid());

-- Users can create pest requests
CREATE POLICY "Users can create pest requests"
  ON pest_requests FOR INSERT
  TO authenticated
  WITH CHECK (requested_by = auth.uid());

-- Users can update their own pending requests
CREATE POLICY "Users can update own pending pest requests"
  ON pest_requests FOR UPDATE
  TO authenticated
  USING (requested_by = auth.uid() AND status = 'pending');

-- HODs, directors, and admins can read all requests using role check
CREATE POLICY "HODs and admins can read all pest requests"
  ON pest_requests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('admin', 'director', 'hod')
    )
  );

-- HODs, directors, and admins can update requests using role check
CREATE POLICY "HODs and admins can update pest requests"
  ON pest_requests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('admin', 'director', 'hod')
    )
  );

-- =====================================================
-- MEETING REQUESTS POLICIES
-- =====================================================

-- Users can read their own meeting requests
CREATE POLICY "Users can read own meeting requests"
  ON meeting_requests FOR SELECT
  TO authenticated
  USING (requested_by = auth.uid());

-- Users can create meeting requests
CREATE POLICY "Users can create meeting requests"
  ON meeting_requests FOR INSERT
  TO authenticated
  WITH CHECK (requested_by = auth.uid());

-- Users can update their own pending meeting requests
CREATE POLICY "Users can update own pending meeting requests"
  ON meeting_requests FOR UPDATE
  TO authenticated
  USING (requested_by = auth.uid() AND status = 'pending');

-- HODs, directors, and admins can read all meeting requests using role check
CREATE POLICY "HODs and admins can read all meeting requests"
  ON meeting_requests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('admin', 'director', 'hod')
    )
  );

-- HODs, directors, and admins can update meeting requests using role check
CREATE POLICY "HODs and admins can update meeting requests"
  ON meeting_requests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('admin', 'director', 'hod')
    )
  );

-- =====================================================
-- FLIGHT REQUESTS POLICIES
-- =====================================================

-- Users can read their own flight requests
CREATE POLICY "Users can read own flight requests"
  ON flight_requests FOR SELECT
  TO authenticated
  USING (requested_by = auth.uid());

-- Users can create flight requests
CREATE POLICY "Users can create flight requests"
  ON flight_requests FOR INSERT
  TO authenticated
  WITH CHECK (requested_by = auth.uid());

-- Users can update their own pending flight requests
CREATE POLICY "Users can update own pending flight requests"
  ON flight_requests FOR UPDATE
  TO authenticated
  USING (requested_by = auth.uid() AND status = 'pending');

-- HODs, directors, and admins can read all flight requests using role check
CREATE POLICY "HODs and admins can read all flight requests"
  ON flight_requests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('admin', 'director', 'hod')
    )
  );

-- HODs, directors, and admins can update flight requests using role check
CREATE POLICY "HODs and admins can update flight requests"
  ON flight_requests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('admin', 'director', 'hod')
    )
  );

-- =====================================================
-- HOTEL REQUESTS POLICIES
-- =====================================================

-- Users can read their own hotel requests
CREATE POLICY "Users can read own hotel requests"
  ON hotel_requests FOR SELECT
  TO authenticated
  USING (requested_by = auth.uid());

-- Users can create hotel requests
CREATE POLICY "Users can create hotel requests"
  ON hotel_requests FOR INSERT
  TO authenticated
  WITH CHECK (requested_by = auth.uid());

-- Users can update their own pending hotel requests
CREATE POLICY "Users can update own pending hotel requests"
  ON hotel_requests FOR UPDATE
  TO authenticated
  USING (requested_by = auth.uid() AND status = 'pending');

-- HODs, directors, and admins can read all hotel requests using role check
CREATE POLICY "HODs and admins can read all hotel requests"
  ON hotel_requests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('admin', 'director', 'hod')
    )
  );

-- HODs, directors, and admins can update hotel requests using role check
CREATE POLICY "HODs and admins can update hotel requests"
  ON hotel_requests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('admin', 'director', 'hod')
    )
  );

-- =====================================================
-- CARD REQUESTS POLICIES
-- =====================================================

-- Users can read their own card requests
CREATE POLICY "Users can read own card requests"
  ON card_requests FOR SELECT
  TO authenticated
  USING (requested_by = auth.uid());

-- Users can create card requests
CREATE POLICY "Users can create card requests"
  ON card_requests FOR INSERT
  TO authenticated
  WITH CHECK (requested_by = auth.uid());

-- Users can update their own pending card requests
CREATE POLICY "Users can update own pending card requests"
  ON card_requests FOR UPDATE
  TO authenticated
  USING (requested_by = auth.uid() AND status = 'pending');

-- HODs, directors, and admins can read all card requests using role check
CREATE POLICY "HODs and admins can read all card requests"
  ON card_requests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('admin', 'director', 'hod')
    )
  );

-- HODs, directors, and admins can update card requests using role check
CREATE POLICY "HODs and admins can update card requests"
  ON card_requests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('admin', 'director', 'hod')
    )
  );

-- =====================================================
-- ESTIMATES POLICIES
-- =====================================================

-- Users can read estimates
CREATE POLICY "Users can read estimates"
  ON estimates_table FOR SELECT
  TO authenticated
  USING (true);

-- Marketing and admins can create estimates using role check
CREATE POLICY "Marketing and admins can create estimates"
  ON estimates_table FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('marketing-regional', 'marketing-head', 'admin')
    )
  );

-- Marketing and admins can update estimates using role check
CREATE POLICY "Marketing and admins can update estimates"
  ON estimates_table FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('marketing-regional', 'marketing-head', 'admin')
    )
  );

-- =====================================================
-- ESTIMATE LINE ITEMS POLICIES
-- =====================================================

CREATE POLICY "Users can read estimate line items"
  ON estimate_line_items FOR SELECT
  TO authenticated
  USING (true);

-- Marketing and admins can manage estimate line items using role check
CREATE POLICY "Marketing and admins can manage estimate line items"
  ON estimate_line_items FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('marketing-regional', 'marketing-head', 'admin')
    )
  );

-- =====================================================
-- INVOICES POLICIES
-- =====================================================

CREATE POLICY "Users can read invoices"
  ON invoices FOR SELECT
  TO authenticated
  USING (true);

-- Accounts and admins can create invoices using role check
CREATE POLICY "Accounts and admins can create invoices"
  ON invoices FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('accounts', 'regional-account', 'admin')
    )
  );

-- Accounts and admins can update invoices using role check
CREATE POLICY "Accounts and admins can update invoices"
  ON invoices FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('accounts', 'regional-account', 'admin')
    )
  );

-- =====================================================
-- INVOICE LINE ITEMS POLICIES
-- =====================================================

CREATE POLICY "Users can read invoice line items"
  ON invoice_line_items FOR SELECT
  TO authenticated
  USING (true);

-- Accounts and admins can manage invoice line items using role check
CREATE POLICY "Accounts and admins can manage invoice line items"
  ON invoice_line_items FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('accounts', 'regional-account', 'admin')
    )
  );

-- =====================================================
-- PAYMENTS POLICIES
-- =====================================================

CREATE POLICY "Users can read payments"
  ON payments FOR SELECT
  TO authenticated
  USING (true);

-- Accounts and admins can create payments using role check
CREATE POLICY "Accounts and admins can create payments"
  ON payments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('accounts', 'regional-account', 'admin')
    )
  );

-- Accounts and admins can update payments using role check
CREATE POLICY "Accounts and admins can update payments"
  ON payments FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name IN ('accounts', 'regional-account', 'admin')
    )
  );

-- =====================================================
-- AUDIT LOGS POLICIES
-- =====================================================

-- Admins can read audit logs using role check
CREATE POLICY "Admins can read audit logs"
  ON audit_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid() AND r.name = 'admin'
    )
  );

CREATE POLICY "System can insert audit logs"
  ON audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- =====================================================
-- NOTIFICATIONS POLICIES
-- =====================================================

-- Users can read own notifications
CREATE POLICY "Users can read own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users can update own notifications
CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

-- System can create notifications
CREATE POLICY "System can create notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);
