# QCC Marketing App - Quick Start Guide

## Database Setup

### Option 1: Run Master Setup Script (Recommended)

Run **only** this one script to set up everything:

\`\`\`
scripts/00-master-setup.sql
\`\`\`

This single script will:
- Clean up any existing tables
- Create all necessary tables
- Insert initial lookup data
- Create the administrator account

### Option 2: Run Individual Scripts

If you prefer to run scripts individually, run them in this exact order:

1. `scripts/00-cleanup.sql` (optional - only if resetting)
2. `scripts/01-create-users-and-roles.sql`
3. `scripts/02-create-lookup-tables.sql`
4. `scripts/03-create-request-tables.sql`
5. `scripts/04-create-estimates-invoices-payments.sql`
6. `scripts/05-create-audit-and-notifications.sql`
7. `scripts/06-seed-initial-data.sql`

## Create Authentication Users

After running the database scripts:

1. Visit `/setup-users` in your app
2. Click "Setup Test Users" button
3. This will create Supabase Auth users linked to the database profiles

## Test Login Credentials

After setup, you can login with:

**Administrator:**
- Email: `ohemengappiah@qccgh.com`
- Password: `ghana`

**Test User:**
- Email: `yp@gmail.com`
- Password: `password`

## Troubleshooting

### "relation does not exist" errors

This means tables haven't been created yet. Run the master setup script or ensure you run scripts 01-06 in order.

### "User profile not found" login error

This means the Supabase Auth user exists but has no profile in the database. Visit `/setup-users` to link them.

### "column does not exist" errors

This means the table structure doesn't match what the code expects. Run the master setup script to recreate all tables with the correct structure.

## Next Steps

1. Run the master setup script
2. Visit `/setup-users` to create auth users
3. Login with the administrator credentials
4. Start using the application!
