# QCC Marketing App - Database Setup Instructions

## Quick Start (Recommended)

Run **ONE** script to set up everything:

\`\`\`bash
# In Supabase SQL Editor, run this single script:
scripts/99-complete-setup.sql
\`\`\`

This script will:
1. ✅ Clean up any existing tables
2. ✅ Create all tables with proper structure  
3. ✅ Insert initial lookup data (roles, departments, locations, etc.)
4. ✅ Set up Row Level Security (RLS) policies
5. ✅ Create performance indexes

## After Running the Script

1. **Create Authentication Users**
   - Visit: `https://your-app.vercel.app/setup-users`
   - Click "Setup Test Users" button
   - This creates Supabase Auth users linked to database profiles

2. **Login**
   - Email: `ohemengappiah@qccgh.com`
   - Password: `ghana`
   - Role: Administrator (full access)

## Test User Credentials

After running setup-users, you can login with:

| Email | Password | Role |
|-------|----------|------|
| ohemengappiah@qccgh.com | ghana | Administrator |
| yp@gmail.com | password | Test User |

## Troubleshooting

### "Permission denied for table X"
- **Cause**: RLS policies not applied
- **Fix**: Run the complete setup script (99-complete-setup.sql)

### "Relation does not exist"
- **Cause**: Tables not created
- **Fix**: Run the complete setup script (99-complete-setup.sql)

### "User profile not found" on login
- **Cause**: Auth user exists but no database profile
- **Fix**: Visit /setup-users and click "Setup Test Users"

### Can't access registration form dropdowns
- **Cause**: RLS policies blocking anonymous access
- **Fix**: Ensure you ran 99-complete-setup.sql (includes anon policies)

## Manual Setup (Alternative)

If you prefer to run scripts individually:

\`\`\`bash
# 1. Cleanup and create tables
scripts/00-master-setup.sql

# 2. Set up RLS policies
scripts/08-setup-rls-policies.sql

# 3. Visit /setup-users to create auth users
\`\`\`

## Verifying Setup

After running the setup script, verify in Supabase:

1. **Tables Created**: Check that all 21 tables exist
2. **RLS Enabled**: All tables should show "RLS enabled"
3. **Policies Active**: Each table should have multiple policies
4. **Data Inserted**: roles, departments, locations tables should have data

## Need Help?

If you encounter issues:
1. Check the Supabase logs for detailed error messages
2. Ensure environment variables are set correctly
3. Verify Supabase project is active and accessible
