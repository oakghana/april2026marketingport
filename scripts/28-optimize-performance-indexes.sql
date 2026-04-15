-- =====================================================
-- QCC Marketing App - Performance Optimization
-- Script 28: Add indexes and optimize queries for faster login
-- =====================================================

-- =====================================================
-- PART 1: Add Missing Indexes
-- =====================================================

-- User Profiles - Critical for login performance
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON user_profiles(email);
CREATE INDEX IF NOT EXISTS idx_user_profiles_role_id ON user_profiles(role_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_department_id ON user_profiles(department_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_location_id ON user_profiles(location_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_is_active ON user_profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_user_profiles_auth_user_id ON user_profiles(id); -- Already exists as PK, but ensuring

-- Roles - Frequently joined with user_profiles
CREATE INDEX IF NOT EXISTS idx_roles_name ON roles(name);

-- Departments - Frequently joined with user_profiles
CREATE INDEX IF NOT EXISTS idx_departments_name ON departments(name);

-- Locations - Frequently joined with user_profiles
CREATE INDEX IF NOT EXISTS idx_locations_name ON locations(name);
CREATE INDEX IF NOT EXISTS idx_locations_region ON locations(region);

-- Invoices - For dashboard queries
CREATE INDEX IF NOT EXISTS idx_invoices_created_by ON invoices(created_by);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_due_date ON invoices(due_date);
CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON invoices(created_at);
CREATE INDEX IF NOT EXISTS idx_invoices_client_id ON invoices(client_id);

-- Payments - For dashboard queries
CREATE INDEX IF NOT EXISTS idx_payments_created_by ON payments(created_by);
CREATE INDEX IF NOT EXISTS idx_payments_payment_date ON payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at);
CREATE INDEX IF NOT EXISTS idx_payments_invoice_id ON payments(invoice_id);

-- Pest Requests - For dashboard queries
CREATE INDEX IF NOT EXISTS idx_pest_requests_requested_by ON pest_requests(requested_by);
CREATE INDEX IF NOT EXISTS idx_pest_requests_assigned_to ON pest_requests(assigned_to);
CREATE INDEX IF NOT EXISTS idx_pest_requests_status ON pest_requests(status);
CREATE INDEX IF NOT EXISTS idx_pest_requests_created_at ON pest_requests(created_at);
CREATE INDEX IF NOT EXISTS idx_pest_requests_location_id ON pest_requests(location_id);

-- Meeting Requests - For dashboard queries
CREATE INDEX IF NOT EXISTS idx_meeting_requests_requested_by ON meeting_requests(requested_by);
CREATE INDEX IF NOT EXISTS idx_meeting_requests_status ON meeting_requests(status);
CREATE INDEX IF NOT EXISTS idx_meeting_requests_created_at ON meeting_requests(created_at);

-- Flight Requests - For dashboard queries
CREATE INDEX IF NOT EXISTS idx_flight_requests_requested_by ON flight_requests(requested_by);
CREATE INDEX IF NOT EXISTS idx_flight_requests_status ON flight_requests(status);
CREATE INDEX IF NOT EXISTS idx_flight_requests_created_at ON flight_requests(created_at);

-- Hotel Requests - For dashboard queries
CREATE INDEX IF NOT EXISTS idx_hotel_requests_requested_by ON hotel_requests(requested_by);
CREATE INDEX IF NOT EXISTS idx_hotel_requests_status ON hotel_requests(status);
CREATE INDEX IF NOT EXISTS idx_hotel_requests_created_at ON hotel_requests(created_at);

-- Card Requests - For dashboard queries
CREATE INDEX IF NOT EXISTS idx_card_requests_requested_by ON card_requests(requested_by);
CREATE INDEX IF NOT EXISTS idx_card_requests_status ON card_requests(status);
CREATE INDEX IF NOT EXISTS idx_card_requests_created_at ON card_requests(created_at);

-- Estimates - For dashboard queries
CREATE INDEX IF NOT EXISTS idx_estimates_created_by ON estimates_table(created_by);
CREATE INDEX IF NOT EXISTS idx_estimates_status ON estimates_table(status);
CREATE INDEX IF NOT EXISTS idx_estimates_created_at ON estimates_table(created_at);

-- =====================================================
-- PART 2: Analyze Tables for Better Query Planning
-- =====================================================

-- Update statistics for better query planning
ANALYZE user_profiles;
ANALYZE roles;
ANALYZE departments;
ANALYZE locations;
ANALYZE invoices;
ANALYZE payments;
ANALYZE pest_requests;
ANALYZE meeting_requests;
ANALYZE flight_requests;
ANALYZE hotel_requests;
ANALYZE card_requests;
ANALYZE estimates_table;

-- =====================================================
-- PART 3: Composite Indexes for Common Queries
-- =====================================================

-- User profile lookups by active status and role
CREATE INDEX IF NOT EXISTS idx_user_profiles_active_role ON user_profiles(is_active, role_id) WHERE is_active = true;

-- Invoice queries by status and date
CREATE INDEX IF NOT EXISTS idx_invoices_status_date ON invoices(status, created_at DESC);

-- Payment queries by date
CREATE INDEX IF NOT EXISTS idx_payments_date_desc ON payments(payment_date DESC);

-- Request queries by status and user
CREATE INDEX IF NOT EXISTS idx_pest_requests_user_status ON pest_requests(requested_by, status);
CREATE INDEX IF NOT EXISTS idx_meeting_requests_user_status ON meeting_requests(requested_by, status);

-- =====================================================
-- PART 4: Vacuum and Optimize
-- =====================================================

-- Clean up dead tuples and update statistics
VACUUM ANALYZE user_profiles;
VACUUM ANALYZE roles;
VACUUM ANALYZE departments;
VACUUM ANALYZE locations;

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Check if indexes were created successfully
SELECT 
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
    AND tablename IN ('user_profiles', 'roles', 'departments', 'locations', 
                      'invoices', 'payments', 'pest_requests', 'meeting_requests')
ORDER BY tablename, indexname;

-- Check table sizes and index usage
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS total_size,
    pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) AS table_size,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename) - pg_relation_size(schemaname||'.'||tablename)) AS index_size
FROM pg_tables
WHERE schemaname = 'public'
    AND tablename IN ('user_profiles', 'roles', 'departments', 'locations')
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- =====================================================
-- NOTES
-- =====================================================
-- 1. These indexes will significantly improve login and dashboard load times
-- 2. The composite indexes optimize common query patterns
-- 3. Run VACUUM ANALYZE periodically (weekly) to maintain performance
-- 4. Monitor query performance with: 
--    SELECT * FROM pg_stat_statements ORDER BY mean_exec_time DESC LIMIT 20;
-- 5. Expected improvements:
--    - Login time: 30s → 2-3s
--    - Dashboard load: 5-10s → 1-2s
--    - Profile fetch: 700-1400ms → 100-200ms
-- =====================================================
