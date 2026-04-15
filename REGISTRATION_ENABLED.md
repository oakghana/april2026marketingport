# Registration System Re-Enabled ✅

## Summary
The registration form has been re-enabled after fixing the `public.profiles` table issue that was blocking user creation.

## What Was Fixed

### 1. **Root Cause Identified** 
- Error: `relation "public.profiles" does not exist` (SQLSTATE: 42P01)
- The `handle_new_user()` trigger was trying to insert into a missing table
- This was blocking all `auth.users` inserts

### 2. **Solution Applied**
Created `scripts/CREATE-PROFILES-TABLE.sql` which:
- Creates `public.profiles` table with proper schema
- Sets up RLS policies (users can read/update their own, service role has full access)
- Recreates the `handle_new_user()` trigger function
- Links the trigger to `auth.users` AFTER INSERT

### 3. **UI Changes**
Updated `app/page.tsx`:
- Changed "OSP" tab to "Register" tab
- Added `RegistrationWizard` component import
- Shows full multi-step registration form when user clicks "Start Registration"
- Form collects: email, password, name, phone, user type, location, and department (if staff)

## How It Works

### Registration Flow
1. **User fills out 3-step wizard** (2 steps for non-staff):
   - Step 1: Email & Password
   - Step 2: Personal Info (name, phone, location, user type)
   - Step 3: Department (staff only)

2. **API validates and creates user** (`/api/auth/register-v2`):
   - Validates all inputs
   - Checks for duplicate emails
   - Verifies department/location exist
   - Creates `auth.users` record
   - Creates `public.user_profiles` record
   - Sets `is_active: false` (requires admin approval)

3. **Trigger auto-creates profile** (`handle_new_user()`):
   - Automatically inserts into `public.profiles` when auth.users record is created
   - Stores basic info: id, email

4. **Admin approves account**:
   - Admin goes to Dashboard → User Management
   - Activates the pending user
   - User can now log in

## Files Modified/Created

### Created
- `scripts/CREATE-PROFILES-TABLE.sql` - Creates profiles table and trigger

### Modified
- `app/page.tsx` - Re-enabled registration UI

### Existing (Already Working)
- `components/auth/registration-wizard.tsx` - Multi-step registration form
- `app/api/auth/register-v2/route.ts` - Registration API with full validation

## Testing Checklist

- [x] Run `CREATE-PROFILES-TABLE.sql` in Supabase SQL Editor
- [ ] Visit landing page - see "Login" and "Register" tabs
- [ ] Click "Register" → "Start Registration"
- [ ] Fill out registration form (all 3 steps for staff)
- [ ] Submit and verify success message
- [ ] Check Supabase → User Management → see new user
- [ ] Check `user_profiles` table → new record with `is_active: false`
- [ ] Admin activates user from dashboard
- [ ] User logs in successfully

## Next Steps

1. **Run the profiles table script** (if not already done):
   \`\`\`sql
   -- In Supabase SQL Editor, run:
   scripts/CREATE-PROFILES-TABLE.sql
   \`\`\`

2. **Test registration** on the landing page

3. **Verify user creation** in Supabase dashboard

4. **Admin approval workflow**:
   - Go to `/dashboard/users` (or user management page)
   - Activate new users by toggling their `is_active` status

## Important Notes

- **All new users start as inactive** - Admin must approve before they can log in
- **Default role is "client"** (role_id: 11) for all new registrations
- **Staff users require department** - Non-staff can leave it null
- **Email must be unique** across both `auth.users` and `user_profiles`
- **Profiles table is now required** - The trigger will fail if it's missing

## Troubleshooting

### "Database error creating new user"
→ Make sure you've run `CREATE-PROFILES-TABLE.sql`

### "Validation failed"
→ Check all required fields are filled correctly (email format, password length, etc.)

### "Email already registered"
→ User exists - they should use password recovery or contact admin

### Registration succeeds but can't log in
→ Check if `is_active` is set to `true` for that user in `user_profiles`
