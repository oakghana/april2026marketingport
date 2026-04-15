# Row Level Security (RLS) Policies Guide

## What is RLS?

Row Level Security (RLS) is a PostgreSQL feature that Supabase uses to control access to your data. When RLS is enabled on a table, **no one can access the data** unless you create policies that explicitly allow it.

## The Problem You Encountered

You got this error:
\`\`\`
permission denied for table locations
\`\`\`

This happened because:
1. The tables were created with RLS enabled by default
2. No policies were created to allow access
3. Therefore, all access was denied (even to authenticated users)

## The Solution

Run script **08-setup-rls-policies.sql** to create proper access policies for all tables.

## Policy Structure

### Lookup Tables (Public Read)
Tables like `locations`, `departments`, `chemicals`, etc. allow:
- ✅ All authenticated users can READ
- ✅ Anonymous users can READ (for registration form)
- ❌ Only admins can WRITE

### User Profiles
- ✅ Users can read/update their own profile
- ✅ Admins can read/update all profiles
- ✅ Service role can create profiles (for registration)

### Requests (Pest, Meetings, Flights, Hotels, Cards)
- ✅ Users can create and read their own requests
- ✅ Users can update their own PENDING requests
- ✅ HODs and admins can read/update ALL requests
- ❌ Users cannot update approved/rejected requests

### Financial Data (Estimates, Invoices, Payments)
- ✅ All authenticated users can READ
- ✅ Marketing can create/update estimates
- ✅ Accounts can create/update invoices and payments
- ✅ Admins can do everything

### Audit Logs & Notifications
- ✅ Only admins can read audit logs
- ✅ Users can read/update their own notifications
- ✅ System can create audit entries and notifications

## Setup Instructions

1. **Run the cleanup script** (if needed):
   \`\`\`
   00-cleanup.sql
   \`\`\`

2. **Run the master setup script**:
   \`\`\`
   00-master-setup.sql
   \`\`\`

3. **Run the RLS policies script**:
   \`\`\`
   08-setup-rls-policies.sql
   \`\`\`

4. **Create test users**:
   - Visit `/setup-users` in your app
   - Click "Setup Test Users"

5. **Test login**:
   - Admin: ohemengappiah@qccgh.com / ghana
   - Test user: yp@gmail.com / password

## Troubleshooting

### Still getting "permission denied"?
- Make sure you ran script 08 AFTER creating the tables
- Check that you're using the correct Supabase client (authenticated)
- Verify the user is logged in (check auth.uid())

### Users can't see data they should access?
- Check the user's role and permissions in user_profiles
- Verify the policy conditions match your requirements
- Look at the RLS policy for that specific table

### Need to modify policies?
You can update policies in the Supabase Dashboard:
1. Go to Database → Policies
2. Find the table
3. Edit or create new policies

## Security Best Practices

✅ **DO:**
- Keep RLS enabled on all tables
- Use specific policies for each role
- Test policies with different user types
- Audit policy changes regularly

❌ **DON'T:**
- Disable RLS on production tables
- Use `USING (true)` for write operations
- Give service_role access in client code
- Expose sensitive data without proper policies
