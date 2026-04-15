-- Cleanup script - Run this first if you need to reset the database
-- WARNING: This will delete all data!

-- Drop views first before tables
DROP VIEW IF EXISTS estimates_table CASCADE;

-- Drop tables in reverse order of dependencies
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS payment_line_items CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS invoice_line_items CASCADE;
DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS estimate_line_items CASCADE;
DROP TABLE IF EXISTS estimates_table CASCADE;
DROP TABLE IF EXISTS hotel_requests CASCADE;
DROP TABLE IF EXISTS flight_requests CASCADE;
DROP TABLE IF EXISTS meeting_requests CASCADE;
DROP TABLE IF EXISTS card_requests CASCADE;
DROP TABLE IF EXISTS pest_request_line_items CASCADE;
DROP TABLE IF EXISTS pest_requests CASCADE;
DROP TABLE IF EXISTS business_cards CASCADE;
DROP TABLE IF EXISTS user_roles CASCADE;
-- Changed from 'users' to 'user_profiles' to match application code
DROP TABLE IF EXISTS user_profiles CASCADE;
DROP TABLE IF EXISTS departments CASCADE;
DROP TABLE IF EXISTS role_permissions CASCADE;
DROP TABLE IF EXISTS roles CASCADE;
DROP TABLE IF EXISTS permissions CASCADE;
DROP TABLE IF EXISTS clients CASCADE;
DROP TABLE IF EXISTS payment_terms CASCADE;
DROP TABLE IF EXISTS locations CASCADE;
DROP TABLE IF EXISTS marketing_categories CASCADE;
DROP TABLE IF EXISTS chemicals CASCADE;
DROP TABLE IF EXISTS pest_services CASCADE;
DROP TABLE IF EXISTS ranks CASCADE;
DROP TABLE IF EXISTS regions CASCADE;

-- Drop types (including composite types created by tables)
DROP TYPE IF EXISTS payment_terms CASCADE;
DROP TYPE IF EXISTS request_status CASCADE;
DROP TYPE IF EXISTS approval_status CASCADE;
DROP TYPE IF EXISTS payment_status CASCADE;
DROP TYPE IF EXISTS payment_method CASCADE;
DROP TYPE IF EXISTS invoice_status CASCADE;
DROP TYPE IF EXISTS user_status CASCADE;
DROP TYPE IF EXISTS notification_type CASCADE;
DROP TYPE IF EXISTS request_type CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS update_updated_at_column CASCADE;

COMMENT ON SCHEMA public IS 'Database cleaned up and ready for fresh setup';
