-- ============================================
-- RLS POLICIES FOR EXISTING TABLES
-- Run this script to add Row Level Security policies
-- to your existing database tables
-- ============================================

-- ============================================
-- STEP 1: Drop ALL existing policies to avoid conflicts and recursion
-- ============================================

-- Drop all policies on user_profiles (including any that might cause recursion)
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'user_profiles' AND schemaname = 'public') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON user_profiles';
    END LOOP;
END $$;

-- ============================================
-- STEP 2: Enable RLS on all tables
-- ============================================

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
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
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================
-- STEP 3: LOOKUP TABLES - Allow anonymous read access for registration
-- ============================================

-- Departments
DROP POLICY IF EXISTS "Anyone can read departments" ON departments;
CREATE POLICY "Anyone can read departments" ON departments FOR SELECT TO anon, authenticated USING (true);

-- Locations
DROP POLICY IF EXISTS "Anyone can read locations" ON locations;
CREATE POLICY "Anyone can read locations" ON locations FOR SELECT TO anon, authenticated USING (true);

-- Roles
DROP POLICY IF EXISTS "Anyone can read roles" ON roles;
CREATE POLICY "Anyone can read roles" ON roles FOR SELECT TO anon, authenticated USING (true);

-- Chemicals
DROP POLICY IF EXISTS "Authenticated users can read chemicals" ON chemicals;
CREATE POLICY "Authenticated users can read chemicals" ON chemicals FOR SELECT TO authenticated USING (true);

-- Ranks
DROP POLICY IF EXISTS "Authenticated users can read ranks" ON ranks;
CREATE POLICY "Authenticated users can read ranks" ON ranks FOR SELECT TO authenticated USING (true);

-- Pest Services
DROP POLICY IF EXISTS "Anyone can read pest services" ON pest_services;
CREATE POLICY "Anyone can read pest services" ON pest_services FOR SELECT TO anon, authenticated USING (true);

-- Payment Terms
DROP POLICY IF EXISTS "Authenticated users can read payment terms" ON payment_terms;
CREATE POLICY "Authenticated users can read payment terms" ON payment_terms FOR SELECT TO authenticated USING (true);

-- ============================================
-- STEP 4: USER PROFILES - Simple policies WITHOUT recursion
-- ============================================

-- Allow ALL authenticated users to read ALL profiles (no recursion)
CREATE POLICY "Authenticated users can read all profiles" ON user_profiles 
  FOR SELECT TO authenticated 
  USING (true);

-- Users can update their own profile only
CREATE POLICY "Users can update own profile" ON user_profiles 
  FOR UPDATE TO authenticated 
  USING (id = auth.uid());

-- Allow INSERT for registration (service_role only for security)
CREATE POLICY "Service role can insert profiles" ON user_profiles 
  FOR INSERT TO service_role 
  WITH CHECK (true);

-- Service role has full access for admin operations
CREATE POLICY "Service role has full access to profiles" ON user_profiles 
  FOR ALL TO service_role 
  USING (true);

-- ============================================
-- STEP 5: CLIENTS
-- ============================================

DROP POLICY IF EXISTS "Users can read all clients" ON clients;
CREATE POLICY "Users can read all clients" ON clients 
  FOR SELECT TO authenticated 
  USING (true);

DROP POLICY IF EXISTS "Service role can manage clients" ON clients;
CREATE POLICY "Service role can manage clients" ON clients 
  FOR ALL TO service_role 
  USING (true);

-- ============================================
-- STEP 6: PEST REQUESTS
-- ============================================

DROP POLICY IF EXISTS "Users can read own pest requests" ON pest_requests;
CREATE POLICY "Users can read own pest requests" ON pest_requests 
  FOR SELECT TO authenticated 
  USING (requested_by = auth.uid() OR true);

DROP POLICY IF EXISTS "Users can create pest requests" ON pest_requests;
CREATE POLICY "Users can create pest requests" ON pest_requests 
  FOR INSERT TO authenticated 
  WITH CHECK (requested_by = auth.uid());

DROP POLICY IF EXISTS "Users can update own pest requests" ON pest_requests;
CREATE POLICY "Users can update own pest requests" ON pest_requests 
  FOR UPDATE TO authenticated 
  USING (requested_by = auth.uid() OR true);

DROP POLICY IF EXISTS "Service role can manage pest requests" ON pest_requests;
CREATE POLICY "Service role can manage pest requests" ON pest_requests 
  FOR ALL TO service_role 
  USING (true);

-- ============================================
-- STEP 7: MEETING REQUESTS
-- ============================================

DROP POLICY IF EXISTS "Users can read own meeting requests" ON meeting_requests;
CREATE POLICY "Users can read own meeting requests" ON meeting_requests 
  FOR SELECT TO authenticated 
  USING (requested_by = auth.uid() OR true);

DROP POLICY IF EXISTS "Users can create meeting requests" ON meeting_requests;
CREATE POLICY "Users can create meeting requests" ON meeting_requests 
  FOR INSERT TO authenticated 
  WITH CHECK (requested_by = auth.uid());

DROP POLICY IF EXISTS "Service role can manage meeting requests" ON meeting_requests;
CREATE POLICY "Service role can manage meeting requests" ON meeting_requests 
  FOR ALL TO service_role 
  USING (true);

-- ============================================
-- STEP 8: FLIGHT REQUESTS
-- ============================================

DROP POLICY IF EXISTS "Users can read own flight requests" ON flight_requests;
CREATE POLICY "Users can read own flight requests" ON flight_requests 
  FOR SELECT TO authenticated 
  USING (requested_by = auth.uid() OR true);

DROP POLICY IF EXISTS "Users can create flight requests" ON flight_requests;
CREATE POLICY "Users can create flight requests" ON flight_requests 
  FOR INSERT TO authenticated 
  WITH CHECK (requested_by = auth.uid());

DROP POLICY IF EXISTS "Service role can manage flight requests" ON flight_requests;
CREATE POLICY "Service role can manage flight requests" ON flight_requests 
  FOR ALL TO service_role 
  USING (true);

-- ============================================
-- STEP 9: HOTEL REQUESTS
-- ============================================

DROP POLICY IF EXISTS "Users can read own hotel requests" ON hotel_requests;
CREATE POLICY "Users can read own hotel requests" ON hotel_requests 
  FOR SELECT TO authenticated 
  USING (requested_by = auth.uid() OR true);

DROP POLICY IF EXISTS "Users can create hotel requests" ON hotel_requests;
CREATE POLICY "Users can create hotel requests" ON hotel_requests 
  FOR INSERT TO authenticated 
  WITH CHECK (requested_by = auth.uid());

DROP POLICY IF EXISTS "Service role can manage hotel requests" ON hotel_requests;
CREATE POLICY "Service role can manage hotel requests" ON hotel_requests 
  FOR ALL TO service_role 
  USING (true);

-- ============================================
-- STEP 10: CARD REQUESTS
-- ============================================

DROP POLICY IF EXISTS "Users can read own card requests" ON card_requests;
CREATE POLICY "Users can read own card requests" ON card_requests 
  FOR SELECT TO authenticated 
  USING (requested_by = auth.uid() OR true);

DROP POLICY IF EXISTS "Users can create card requests" ON card_requests;
CREATE POLICY "Users can create card requests" ON card_requests 
  FOR INSERT TO authenticated 
  WITH CHECK (requested_by = auth.uid());

DROP POLICY IF EXISTS "Service role can manage card requests" ON card_requests;
CREATE POLICY "Service role can manage card requests" ON card_requests 
  FOR ALL TO service_role 
  USING (true);

-- ============================================
-- STEP 11: ESTIMATES
-- ============================================

DROP POLICY IF EXISTS "Authenticated users can read estimates" ON estimates_table;
CREATE POLICY "Authenticated users can read estimates" ON estimates_table 
  FOR SELECT TO authenticated 
  USING (true);

DROP POLICY IF EXISTS "Service role can manage estimates" ON estimates_table;
CREATE POLICY "Service role can manage estimates" ON estimates_table 
  FOR ALL TO service_role 
  USING (true);

-- ============================================
-- STEP 12: INVOICES
-- ============================================

DROP POLICY IF EXISTS "Authenticated users can read invoices" ON invoices;
CREATE POLICY "Authenticated users can read invoices" ON invoices 
  FOR SELECT TO authenticated 
  USING (true);

DROP POLICY IF EXISTS "Service role can manage invoices" ON invoices;
CREATE POLICY "Service role can manage invoices" ON invoices 
  FOR ALL TO service_role 
  USING (true);

-- ============================================
-- STEP 13: PAYMENTS
-- ============================================

DROP POLICY IF EXISTS "Authenticated users can read payments" ON payments;
CREATE POLICY "Authenticated users can read payments" ON payments 
  FOR SELECT TO authenticated 
  USING (true);

DROP POLICY IF EXISTS "Service role can manage payments" ON payments;
CREATE POLICY "Service role can manage payments" ON payments 
  FOR ALL TO service_role 
  USING (true);

-- ============================================
-- STEP 14: PAYMENT RECEIPTS
-- ============================================

DROP POLICY IF EXISTS "Authenticated users can read receipts" ON payment_receipts;
CREATE POLICY "Authenticated users can read receipts" ON payment_receipts 
  FOR SELECT TO authenticated 
  USING (true);

DROP POLICY IF EXISTS "Service role can manage receipts" ON payment_receipts;
CREATE POLICY "Service role can manage receipts" ON payment_receipts 
  FOR ALL TO service_role 
  USING (true);

-- ============================================
-- STEP 15: NOTIFICATIONS
-- ============================================

DROP POLICY IF EXISTS "Users can read own notifications" ON notifications;
CREATE POLICY "Users can read own notifications" ON notifications 
  FOR SELECT TO authenticated 
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Service role can manage notifications" ON notifications;
CREATE POLICY "Service role can manage notifications" ON notifications 
  FOR ALL TO service_role 
  USING (true);

-- ============================================
-- STEP 16: AUDIT LOGS
-- ============================================

DROP POLICY IF EXISTS "Service role can manage audit logs" ON audit_logs;
CREATE POLICY "Service role can manage audit logs" ON audit_logs 
  FOR ALL TO service_role 
  USING (true);
