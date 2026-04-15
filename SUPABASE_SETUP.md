# QCC Marketing App - Supabase Database Setup Guide

## Prerequisites
1. Supabase account and project created
2. Supabase integration connected in v0

## Setup Instructions

### Step 1: Run Database Scripts in Order

Execute the SQL scripts in the following order in your Supabase SQL Editor:

1. **01-create-users-and-roles.sql**
   - Creates core user management tables
   - Sets up roles, permissions, departments, locations
   - Establishes user hierarchy with HOD relationships

2. **02-create-lookup-tables.sql**
   - Creates lookup data tables
   - Includes chemicals, ranks, pest services, clients, payment terms

3. **03-create-request-tables.sql**
   - Creates all request types
   - Pest requests, meetings, flights, cards, hotels

4. **04-create-estimates-invoices-payments.sql**
   - Creates financial workflow tables
   - Estimates with line items
   - Invoices with line items
   - Payments with full audit trail

5. **05-create-audit-and-notifications.sql**
   - Creates audit logging system
   - Notification system
   - Approval workflow tracking

6. **06-seed-initial-data.sql**
   - Populates initial roles and permissions
   - Adds sample departments and locations
   - Seeds lookup data (chemicals, ranks, services)

### Step 2: Verify Tables Created

After running all scripts, verify in Supabase Table Editor that you have:

**Core Tables:**
- users, roles, permissions, role_permissions
- departments, locations

**Lookup Tables:**
- chemicals, ranks, pest_services, clients, payment_terms

**Request Tables:**
- pest_requests, meeting_requests, flight_requests
- card_requests, hotel_requests

**Financial Tables:**
- estimates, estimate_line_items
- invoices, invoice_line_items
- payments

**System Tables:**
- audit_log, notifications, approval_workflow

### Step 3: Set Up Row Level Security (RLS)

Enable RLS on all tables for security:

\`\`\`sql
-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE pest_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE estimates ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
-- Repeat for all tables
\`\`\`

### Step 4: Create RLS Policies

Create appropriate policies based on user roles. Example:

\`\`\`sql
-- Users can view their own data
CREATE POLICY "Users can view own data" ON users
  FOR SELECT USING (auth.uid() = id);

-- Marketing can view all pest requests
CREATE POLICY "Marketing can view pest requests" ON pest_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role_id IN (
        SELECT id FROM roles WHERE name IN ('marketing', 'marketing-head')
      )
    )
  );
\`\`\`

### Step 5: Update Application Code

Replace mock data imports with Supabase queries:

\`\`\`typescript
// Before (mock data)
import { mockEstimates } from '@/lib/mock-data'

// After (Supabase)
import { createBrowserClient } from '@supabase/ssr'
const supabase = createBrowserClient(...)
const { data: estimates } = await supabase.from('estimates').select('*')
\`\`\`

## Database Schema Overview

### User Management Flow
1. Users belong to roles
2. Roles have permissions
3. Users can be assigned to departments and locations
4. Staff users can have a head of department (HOD)

### Request Workflow
1. Staff/Marketing creates requests (pest, meeting, flight, etc.)
2. Requests go through approval workflow
3. Approved pest requests → Estimates
4. Estimates → Invoices
5. Invoices → Payments

### Financial Audit Trail
- Pest Request → Estimate → Invoice → Payment
- Each step maintains linkage via foreign keys
- All changes logged in audit_log table

## Next Steps

1. Run all 6 SQL scripts in order
2. Verify tables in Supabase dashboard
3. Set up RLS policies for security
4. Update application to use Supabase instead of mock data
5. Test the complete workflow from request to payment

## Support

If you encounter any issues:
1. Check Supabase logs for SQL errors
2. Verify all foreign key relationships
3. Ensure UUID extension is enabled
4. Check that triggers are created successfully
