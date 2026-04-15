# Remaining Setup Tasks - QCC Marketing & Accounts Tracker

This document outlines the remaining critical tasks that need to be completed to finalize the application setup.

## 📋 Task 1: Fix Payment Reminders Table Schema

**Priority:** HIGH - Required for payment reminder functionality
**Estimated Time:** 5 minutes
**Status:** Ready to execute

### Steps:

1. **Open Supabase Dashboard**
   - Navigate to your Supabase project
   - Go to the SQL Editor

2. **Run the SQL Script**
   - Open the file: `scripts/27-fix-payment-reminders-table.sql`
   - Copy the entire contents
   - Paste into Supabase SQL Editor
   - Click "Run" button

3. **Verify Success**
   - Check for the success message: `Created payment_reminders table with invoice_id type: [uuid or integer]`
   - Verify the table appears in your Tables list
   - Check that indexes were created

### What This Script Does:
- Automatically detects whether your `invoices` table uses UUID or INTEGER for IDs
- Drops and recreates the `payment_reminders` table with the correct schema
- Creates indexes for optimal query performance
- Sets up Row Level Security (RLS) policies:
  - All authenticated users can view reminders
  - Only accounts/regional-accounts/admin can create reminders
  - Only accounts/regional-accounts/admin can update reminder status

### Columns Created:
\`\`\`sql
- id (UUID or SERIAL - auto-detected)
- invoice_id (UUID or INTEGER - matches invoices table)
- reminder_type (VARCHAR) - e.g., 'before_due', 'overdue_7', 'manual'
- scheduled_for (TIMESTAMP) - When to send the reminder
- sent_at (TIMESTAMP) - When it was actually sent
- sent_by (UUID) - User who sent manual reminders
- method (VARCHAR) - 'email' (default), 'sms', 'phone'
- status (VARCHAR) - 'pending', 'sent', 'failed'
- notes (TEXT) - Additional information
- created_at, updated_at (TIMESTAMPS)
\`\`\`

---

## 🔐 Task 2: Test Login Flow with New Middleware

**Priority:** HIGH - Critical for user authentication
**Estimated Time:** 15 minutes
**Status:** Ready to test

### Background:
We've implemented a Next.js middleware (`middleware.ts`) that:
- Automatically refreshes Supabase sessions on every request
- Properly manages authentication cookies
- Prevents redirect loops between login and dashboard pages
- Handles unauthorized access gracefully

### Testing Steps:

#### A. Clear Browser Cache
\`\`\`
1. Open browser DevTools (F12)
2. Go to Application tab (Chrome) or Storage tab (Firefox)
3. Clear all cookies for localhost:3000
4. Clear localStorage
5. Close DevTools
\`\`\`

#### B. Test Password Login
\`\`\`
1. Navigate to http://localhost:3000
2. Open browser console (F12 → Console tab)
3. Enter credentials:
   - Email: ohemengappiah@qccgh.com
   - Password: ghana
4. Click "Sign In"

Expected Results:
✅ Console shows: [v0] Login attempt for: ohemengappiah@qccgh.com
✅ Console shows: [v0] Auth successful for user: [user-id]
✅ Console shows: [v0] Profile loaded successfully
✅ Toast notification: "Login Successful"
✅ Redirect to /dashboard (no loop)
✅ Dashboard loads with user data
✅ Sidebar shows "Ohemeng Appiah" or user's name
✅ No redirect back to login page

Failure Signs:
❌ Alternating GET /dashboard → GET / → GET /dashboard
❌ Console shows: "Session expired or invalid"
❌ Redirect loop after 2-3 seconds
\`\`\`

#### C. Test Session Persistence
\`\`\`
1. After successful login, stay on dashboard
2. Wait 30 seconds
3. Refresh the page (F5)

Expected Results:
✅ Dashboard reloads without redirect to login
✅ Console shows: [v0] Session check result: Session found
✅ User data persists
✅ No authentication required again

Failure Signs:
❌ Redirected back to login page
❌ Console shows: "No session"
\`\`\`

#### D. Test OTP Login (Optional)
\`\`\`
1. Logout (if logged in)
2. Click "Use OTP Instead" link
3. Enter email: ohemengappiah@qccgh.com
4. Click "Send OTP"
5. Check email for OTP code
6. Enter OTP code
7. Click "Verify"

Expected Results:
✅ OTP sent successfully
✅ Login successful
✅ Redirect to dashboard (no loop)
\`\`\`

### Console Logs to Monitor:

Look for these logs in order:
\`\`\`
[v0] AuthContext: Starting session check...
[v0] Session check result: Session found
[v0] Fetching profile for user: [user-id]
[v0] Profile fetch complete: Success
[v0] Auth state changed: SIGNED_IN Session exists
\`\`\`

### Troubleshooting:

If login still redirects in a loop:

**Check 1: Supabase Configuration**
- Verify `NEXT_PUBLIC_SUPABASE_URL` is set correctly
- Verify `NEXT_PUBLIC_SUPABASE_ANON_KEY` is set correctly
- Check Supabase project is not paused

**Check 2: Browser Settings**
- Ensure cookies are enabled
- Check if third-party cookies are blocked
- Try incognito/private browsing mode

**Check 3: Middleware**
- Restart dev server: `pnpm dev`
- Check terminal for middleware errors
- Verify `middleware.ts` was created correctly

**Check 4: Database**
- Verify user exists in `user_profiles` table
- Check user has valid `role_id`
- Verify RLS policies allow profile access

---

## ⚡ Task 3: Optimize Login Performance

**Priority:** MEDIUM - Login works but is slow
**Estimated Time:** 1-2 hours
**Status:** Investigation needed

### Current Issue:
- Login takes 30+ seconds to complete
- Profile fetching is slow
- Dashboard loads are slow

### Investigation Steps:

#### A. Check Database Query Performance
\`\`\`sql
-- Run in Supabase SQL Editor to check slow queries
SELECT 
  query,
  mean_exec_time,
  calls,
  total_exec_time
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 20;
\`\`\`

#### B. Check RLS Policy Performance
\`\`\`sql
-- Check which policies are complex
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename IN ('user_profiles', 'invoices', 'payments', 'pest_requests')
ORDER BY tablename;
\`\`\`

#### C. Add Indexes (If Missing)
\`\`\`sql
-- Essential indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON user_profiles(email);
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON user_profiles(role_id);
CREATE INDEX IF NOT EXISTS idx_invoices_client ON invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_pest_requests_location ON pest_requests(location_id);
\`\`\`

#### D. Optimize Profile Query

Current query in `/api/auth/profile`:
\`\`\`typescript
.select(`
  *,
  role:roles(id, name, display_name),
  department:departments(id, name),
  location:locations(id, name)
`)
\`\`\`

Consider optimizing to:
\`\`\`typescript
.select(`
  id,
  email,
  full_name,
  phone,
  staff_number,
  role_id,
  department_id,
  location_id,
  rank,
  user_type,
  is_active,
  roles!inner(id, name, display_name),
  departments(id, name),
  locations(id, name)
`)
\`\`\`

#### E. Implement Caching

Add Redis or in-memory caching for:
- User profiles (cache for 5 minutes)
- Lookup data (departments, locations, roles)
- Dashboard statistics

Example with simple in-memory cache:
\`\`\`typescript
const userCache = new Map()

export async function getCachedUser(userId: string) {
  const cached = userCache.get(userId)
  if (cached && Date.now() - cached.timestamp < 300000) { // 5 min
    return cached.data
  }
  
  const user = await fetchUserProfile(userId)
  userCache.set(userId, { data: user, timestamp: Date.now() })
  return user
}
\`\`\`

### Performance Targets:
- Login: < 2 seconds
- Dashboard load: < 1 second
- Profile fetch: < 500ms
- Subsequent page loads: < 300ms

---

## 📊 Success Criteria

All tasks complete when:

✅ **Payment Reminders Table**
- Table exists in Supabase
- Can create reminder records
- RLS policies work correctly
- Indexes improve query speed

✅ **Login Flow**
- No redirect loops
- Session persists after login
- Console shows successful auth logs
- User can navigate without re-authentication
- Login completes in < 5 seconds

✅ **Performance**
- Login time < 2 seconds
- Dashboard loads < 1 second
- No database timeout errors
- Smooth user experience

---

## 🆘 Getting Help

If you encounter issues:

1. **Check Console Logs**
   - Look for `[v0]` prefixed messages
   - Note any error messages
   - Check network tab for failed requests

2. **Check Supabase Logs**
   - Go to Supabase Dashboard → Logs
   - Filter by "API" or "Auth"
   - Look for errors around login time

3. **Self-Service Portal**
   - Visit: https://request.qccapps.com/
   - Submit detailed bug report with:
     - Screenshots of console errors
     - Steps to reproduce
     - Expected vs actual behavior

4. **Email Support**
   - Send to: support@qccgh.com
   - Include: User role, timestamp, error logs

---

## 📝 Notes

- The middleware implementation should resolve most authentication issues
- If login still loops, check Supabase project settings
- Performance optimization may require Supabase plan upgrade
- Keep browser console open during testing to monitor logs
- All changes have been committed to GitHub (branch: main)

---

Last Updated: October 28, 2025
Version: 1.0
