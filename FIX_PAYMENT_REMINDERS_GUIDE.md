# Fix Payment Reminders RLS Issue - Quick Guide

## Problem
You're seeing the error: **"Database permissions not configured. Please run RLS setup scripts in Supabase."**

This happens because the database doesn't have Row Level Security (RLS) policies configured for the `invoices` and `payments` tables.

## Solution - Run SQL Script in Supabase

### Step 1: Open Supabase SQL Editor
1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your project (the one with URL: `llwbwxwqcjgbwsbabbjt.supabase.co`)
3. Click on the **SQL Editor** icon in the left sidebar (looks like `</>`)

### Step 2: Run the Fix Script
1. Click **"New query"** button in the SQL Editor
2. Open the file: `scripts/26-fix-payment-reminders-rls.sql` from this project
3. Copy the **entire contents** of that file
4. Paste it into the Supabase SQL Editor
5. Click the **"Run"** button (or press Ctrl+Enter / Cmd+Enter)

### Step 3: Verify Success
You should see a success message at the bottom of the SQL Editor showing:
- ✅ Payment reminders RLS policies have been successfully configured!
- A table listing all the policies that were created

### Step 4: Test the Application
1. Go back to your application: http://localhost:3000/dashboard/payment-reminders
2. Refresh the page (F5 or Ctrl+R)
3. The error should be gone and the page should load correctly!

## What This Script Does

The script creates Row Level Security policies that:
- ✅ Allow authenticated staff users to read and manage invoices
- ✅ Allow authenticated staff users to read and manage payments
- ✅ Allow all users to read client information
- ✅ Allow staff to read pest control estimates
- ✅ Ensures the service role (used by your API) has full access

## Alternative: Run Complete Setup

If you prefer to set up ALL RLS policies at once (not just payment reminders), you can run:
- `scripts/25-comprehensive-rls-setup.sql` - This sets up RLS for all tables in the system

## Troubleshooting

### If you get "function is_staff() already exists" error:
This is fine! It means the function was already created. The script will just update it.

### If you get "policy already exists" errors:
This is also fine! The script uses `DROP POLICY IF EXISTS` to remove old policies before creating new ones.

### If the page still shows an error after running the script:
1. Make sure you're logged in as a staff user (not "non-staff")
2. Clear your browser cache and refresh
3. Check the browser console (F12) for any new error messages
4. Make sure you ran the script in the correct Supabase project

## Need More Help?

If you're still having issues, please provide:
1. Screenshot of the Supabase SQL Editor after running the script
2. Any error messages from the SQL Editor
3. Your user's role (check in the top-right corner of the dashboard)
