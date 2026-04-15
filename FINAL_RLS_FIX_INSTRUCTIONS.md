# Final RLS Fix Instructions

## The Problem
You're able to login successfully, but the app is using fallback data instead of real data from the database because RLS (Row Level Security) policies are blocking access to the `user_profiles` table.

## The Solution
Run the `12-final-rls-fix.sql` script to completely fix the RLS policies.

## Steps

### 1. Run the SQL Script
1. Open your Supabase Dashboard
2. Go to **SQL Editor**
3. Copy and paste the contents of `scripts/12-final-rls-fix.sql`
4. Click **Run**

### 2. Verify the Fix
After running the script, you should see a table showing all the policies that were created:
- `authenticated_users_read_all_profiles` on user_profiles
- `users_update_own_profile` on user_profiles
- `service_role_all_access` on user_profiles
- `authenticated_read_roles` on roles
- `anon_read_roles` on roles
- `authenticated_read_departments` on departments
- `anon_read_departments` on departments
- `authenticated_read_locations` on locations
- `anon_read_locations` on locations

### 3. Test Login
1. Go back to your app
2. Login with: **ohemengappiah@qccgh.com** / **ghana**
3. You should now see real data from the database instead of fallback data

## What This Script Does

1. **Temporarily disables RLS** to allow cleanup
2. **Drops ALL existing policies** (including problematic ones causing infinite recursion)
3. **Re-enables RLS**
4. **Creates simple, non-recursive policies** that:
   - Allow all authenticated users to read all profiles (no recursion)
   - Allow users to update their own profile
   - Allow service_role full access for admin operations
   - Allow anonymous users to read lookup tables for registration

## Why This Works

The previous policies were causing infinite recursion because they tried to query `user_profiles` to check if a user was an admin WHILE reading from `user_profiles`. This created a circular dependency.

The new policies are simple and don't query the same table they're protecting, eliminating the recursion issue.

## After Running This Script

- ✅ Login will work with real data
- ✅ User profiles will load correctly
- ✅ Dashboard will show actual user information
- ✅ Role-based features will work properly
- ✅ Registration form will be able to fetch departments and locations

## Troubleshooting

If you still see fallback data after running the script:
1. Clear your browser cache
2. Logout and login again
3. Check the browser console for any remaining errors
4. Verify the policies were created by running:
   \`\`\`sql
   SELECT tablename, policyname FROM pg_policies 
   WHERE tablename = 'user_profiles';
   \`\`\`
</parameter>
