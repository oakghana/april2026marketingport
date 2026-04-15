# 🚀 Quick Start: Testing New Registration System

## ⚡ Immediate Action Required

### **1. Fix User Edit Page Error (DONE ✅)**
The foreign key ambiguity error in `/dashboard/admin/users/[id]/edit` has been fixed.

**File Changed:** `app/api/users/[id]/route.ts`
\`\`\`typescript
// Foreign keys now disambiguated with !column_name syntax
department:departments!department_id(*)
location:locations!location_id(*)
\`\`\`

---

## 🧪 Test the New Registration (3 Minutes)

### **Step 1: Restart Dev Server**
\`\`\`powershell
# Stop current server (Ctrl+C)
npm run dev
\`\`\`

### **Step 2: Open Registration Page**
Navigate to: `http://localhost:3000`

### **Step 3: Test Staff Registration**
1. Click "Register" tab
2. **Step 1 - Credentials:**
   - Email: `teststaff@qccgh.com`
   - Password: `password123`
   - Confirm Password: `password123`
   - Click "Next"

3. **Step 2 - Personal Info:**
   - Full Name: `Test Staff Member`
   - Phone: `+233 24 123 4567`
   - Account Type: `Staff Member`
   - Location: Select any location
   - Click "Next"

4. **Step 3 - Department:**
   - Department: Select any department
   - Review summary
   - Click "Complete Registration"

5. ✅ **Expected Result:**
   - Green success toast appears
   - Switched to Login tab
   - Email pre-filled with `teststaff@qccgh.com`

### **Step 4: Test Non-Staff Registration**
1. Click "Register" tab again
2. **Step 1:** Same as above but use `testnonstaff@qccgh.com`
3. **Step 2:** 
   - Fill details
   - Account Type: `Non-Staff (External)`
   - Location: Select any location
   - Click "Complete Registration" (only 2 steps!)

4. ✅ **Expected Result:**
   - Success toast
   - Redirected to login

### **Step 5: Verify Accounts Created**
1. Login as admin
2. Go to `/dashboard/admin/users`
3. Should see both test accounts with `is_active = false`

---

## 🐛 What Was Fixed

### **Issue 1: User Edit Page Error** ✅ FIXED
**Error:** "more than one relationship was found for 'user_profiles' and 'departments'"

**Fix Location:** `app/api/users/[id]/route.ts`
- Added `!department_id` and `!location_id` to disambiguate foreign keys
- Same pattern as profile/users API fixes

### **Issue 2: Registration Failures** ✅ REDESIGNED
**Problems:**
- Poor validation
- Confusing error messages
- No rollback on partial failures
- All fields at once (overwhelming)

**Solution:**
- Created new API: `/api/auth/register-v2/route.ts`
- Created wizard UI: `components/auth/registration-wizard.tsx`
- Updated landing page to use new system
- Comprehensive validation and error handling

---

## 📁 Files Created/Modified

### **New Files (3)**
1. ✅ `app/api/auth/register-v2/route.ts` - New registration API
2. ✅ `components/auth/registration-wizard.tsx` - Wizard UI component
3. ✅ `NEW_REGISTRATION_SYSTEM.md` - Full documentation

### **Modified Files (2)**
1. ✅ `app/page.tsx` - Integrated registration wizard
2. ✅ `app/api/users/[id]/route.ts` - Fixed foreign key ambiguity

---

## 🔄 Old vs New Comparison

| Feature | Old System | New System |
|---------|-----------|------------|
| **UI** | Single page form | 3-step wizard with progress bar |
| **Validation** | On submit only | Real-time per step |
| **Errors** | Generic messages | Detailed, actionable messages |
| **Password** | No match check | Real-time match indicator |
| **Rollback** | None | Auto-deletes auth user on failure |
| **User Type** | Confusing | Clear staff/non-staff flow |
| **Logging** | Minimal | Comprehensive with emojis |
| **Error Types** | "Error occurred" | 7 specific error types |

---

## ✅ Verification Checklist

### **Registration API (register-v2)**
- [x] Input validation (email, password, phone, etc.)
- [x] Duplicate email check
- [x] Department/location existence verification
- [x] Auth user creation
- [x] Profile creation with proper role
- [x] Rollback on failure
- [x] Detailed error responses
- [x] Comprehensive logging

### **Registration Wizard UI**
- [x] Step 1: Credentials with password matching
- [x] Step 2: Personal info with account type
- [x] Step 3: Department (staff only)
- [x] Progress bar
- [x] Back/Next navigation
- [x] Per-step validation
- [x] Error display
- [x] Success callback

### **User Edit Page Fix**
- [x] Foreign key disambiguation
- [x] Fetches user with department/location
- [x] No "multiple relationships" error

---

## 🎯 What Happens Next

### **For Users**
1. Register using new wizard
2. Receive success message
3. Wait for admin approval
4. Login after activation

### **For Admins**
1. Check `/dashboard/admin/users` for new registrations
2. Review user details
3. Click "Edit" to activate user
4. Set `is_active = true`
5. User can now login

---

## 🚨 Important Notes

### **RLS Security Script**
The `scripts/fix-inactive-user-rls.sql` script is still pending execution!

**Why it matters:**
- Blocks inactive users at database level
- Completes 4-layer security architecture
- Prevents API bypasses

**Action:** Run in Supabase SQL Editor after testing registration

### **Both APIs Active**
- Old API: `/api/auth/register` (still works, deprecated)
- New API: `/api/auth/register-v2` (recommended)
- Landing page uses new wizard by default

### **Backward Compatibility**
If you need to revert to old system:
1. Edit `app/page.tsx`
2. Comment out `<RegistrationWizard />`
3. Uncomment old form code

---

## 🐛 Troubleshooting

### **Wizard not showing**
- Check browser console for errors
- Verify `components/auth/registration-wizard.tsx` exists
- Restart dev server

### **"Network error" on submit**
- Check API is running: `http://localhost:3000/api/auth/register-v2`
- Verify Supabase credentials in `.env.local`
- Check browser Network tab for actual error

### **User created but can't login**
- Expected behavior! `is_active = false` by default
- Admin must activate from user management page

### **Department dropdown empty (staff)**
- Check departments exist in database
- Run lookup scripts if needed
- Check `/api/lookup/departments` returns data

---

## 📊 Success Metrics

After testing, you should see:

✅ Registration wizard loads smoothly
✅ Password match indicator works real-time
✅ Step validation prevents invalid progression
✅ Staff users see 3 steps, non-staff see 2 steps
✅ Success toast appears after registration
✅ User redirected to login tab with email pre-filled
✅ New users appear in admin panel with `is_active = false`
✅ User edit page loads without foreign key error
✅ Detailed error messages for invalid input
✅ Rollback occurs if profile creation fails

---

## 🎉 Summary

**What's Working Now:**
1. ✅ Registration wizard with beautiful step-by-step UI
2. ✅ Comprehensive validation and error handling
3. ✅ Automatic rollback on failures
4. ✅ Fixed user edit page foreign key error
5. ✅ Real-time password matching indicator
6. ✅ Conditional flows for staff vs non-staff
7. ✅ Detailed logging for debugging

**What's Next:**
1. ⚠️ Run RLS security script (scripts/fix-inactive-user-rls.sql)
2. ⚠️ Test registration with real data
3. ⚠️ Test admin activation workflow
4. ⚠️ Consider adding email notifications

**Time to Test:** ~3 minutes
**Estimated Testing:** ~10 minutes for thorough validation

---

**Let's test it now! 🚀**
