# QCC Marketing App - Database Setup Instructions

## Prerequisites
- Supabase project connected to v0
- All SQL scripts in the `scripts` folder

## Setup Order

**IMPORTANT:** Run the scripts in this exact order to avoid dependency errors.

### Step 1: Clean Database (Optional)
If you're starting fresh or need to reset:
\`\`\`
Run: scripts/00-cleanup.sql
\`\`\`
⚠️ **Warning:** This will delete ALL data and tables!

### Step 2: Create Core Tables
\`\`\`
Run: scripts/01-create-users-and-roles.sql
\`\`\`
Creates: roles, permissions, role_permissions, departments, locations, user_profiles

### Step 3: Create Lookup Tables
\`\`\`
Run: scripts/02-create-lookup-tables.sql
\`\`\`
Creates: chemicals, pest_services, ranks, marketing_categories, payment_terms, clients

### Step 4: Create Request Tables
\`\`\`
Run: scripts/03-create-request-tables.sql
\`\`\`
Creates: pest_requests, meeting_requests, flight_requests, card_requests, hotel_requests

### Step 5: Create Financial Tables
\`\`\`
Run: scripts/04-create-estimates-invoices-payments.sql
\`\`\`
Creates: estimates_table, estimate_line_items, invoices, invoice_line_items, payments, payment_line_items

### Step 6: Create Audit & Notifications
\`\`\`
Run: scripts/05-create-audit-and-notifications.sql
\`\`\`
Creates: audit_logs, notifications

### Step 7: Seed Initial Data
\`\`\`
Run: scripts/06-seed-initial-data.sql
\`\`\`
Populates: roles, permissions, departments, locations, sample users, lookup data

## Verification

After running all scripts, verify the setup:

1. Check that all tables exist:
   - Go to Supabase Dashboard → Table Editor
   - You should see 25+ tables

2. Verify sample data:
   - Check `user_profiles` table for admin user (ohemengappiah@qccgh.com)
   - Check `roles` table for system roles
   - Check `chemicals`, `pest_services`, etc. for lookup data

3. Test authentication:
   - Create auth user in Supabase Dashboard → Authentication
   - Email: ohemengappiah@qccgh.com
   - Password: ghana
   - The user will automatically link to the profile created in the database

## Common Errors & Solutions

### Error: "relation does not exist"
**Solution:** You're running scripts out of order. Start from script 01.

### Error: "type already exists"
**Solution:** Run script 00-cleanup.sql first, then start from script 01.

### Error: "column does not exist"
**Solution:** The table structure doesn't match. Run cleanup and recreate.

### Error: "foreign key constraint"
**Solution:** Parent table doesn't exist yet. Check script order.

## Table Name Reference

The application uses these table names:
- `user_profiles` (not `users`)
- `estimates_table` (not `estimates` - that's a view)
- All other tables use plural snake_case names

## Next Steps

After database setup:
1. Create admin auth user in Supabase Dashboard
2. Test login at the application login page
3. Verify admin can access all modules
4. Create additional users through Admin → Users → Create User
