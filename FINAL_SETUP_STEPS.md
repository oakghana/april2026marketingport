# Final Setup Steps

Your database tables already exist! You just need to add RLS policies and create auth users.

## Step 1: Add RLS Policies (Required)

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Navigate to: **SQL Editor**
3. Copy and paste the contents of `scripts/10-add-rls-policies-only.sql`
4. Click **Run** to execute the script

This will add Row Level Security policies to your existing tables without dropping or modifying any data.

## Step 2: Create Admin Accounts (Required)

After running the RLS script:

1. Visit: `/create-admin` in your app
2. Click **"Create Admin Accounts"**
3. This will create two test accounts:
   - **Admin**: ohemengappiah@qccgh.com / ghana
   - **Marketing**: yp@gmail.com / password

## Step 3: Login

1. Go to the homepage: `/`
2. Login with either account
3. You're ready to use the app!

## Troubleshooting

If you still see permission errors:
- Make sure you ran the RLS script (Step 1) completely
- Check the Supabase SQL Editor for any error messages
- Try refreshing the page after running the script

If login fails:
- Make sure you completed Step 2 (create admin accounts)
- Check that the accounts were created successfully
- Try the other account if one doesn't work
