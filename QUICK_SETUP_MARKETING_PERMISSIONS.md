# 🚀 Quick Setup: Marketing Estimate Permission System

## Step-by-Step Installation (5 minutes)

### 1️⃣ Execute Database Migration

Open your Supabase SQL Editor and run this script:

**File**: `scripts/MARKETING_ESTIMATE_PERMISSION_SYSTEM.sql`

Or copy-paste the following in Supabase SQL Editor:

\`\`\`sql
-- Run the complete marketing permission system setup
\i scripts/MARKETING_ESTIMATE_PERMISSION_SYSTEM.sql
\`\`\`

**What this does**:
- ✅ Adds `generated_by`, `generated_at`, `is_self_assigned` columns to estimates
- ✅ Creates `can_generate_estimate()` permission check function
- ✅ Creates `assign_request_to_self()` for module head self-assignment
- ✅ Adds RLS policies for edit/delete restrictions
- ✅ Creates `hod_approval_history` view for HOD approval tracking
- ✅ Adds performance indexes for faster queries

---

### 2️⃣ Verify Installation

Run these verification queries in Supabase SQL Editor:

\`\`\`sql
-- 1. Check if functions were created
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_name IN ('can_generate_estimate', 'assign_request_to_self')
  AND routine_schema = 'public';

-- Expected: 2 rows returned

-- 2. Check if view was created
SELECT table_name 
FROM information_schema.views 
WHERE table_name = 'hod_approval_history';

-- Expected: 1 row returned

-- 3. Test permission function (replace IDs with real values)
SELECT * FROM can_generate_estimate(
  1, -- pest_request_id
  '00000000-0000-0000-0000-000000000000'::UUID -- user_id
);

-- Expected: Returns permission details

-- 4. Check indexes
SELECT indexname 
FROM pg_indexes 
WHERE tablename IN ('pest_requests', 'marketing_team_assignments')
  AND indexname LIKE 'idx_%';

-- Expected: Multiple performance indexes listed
\`\`\`

---

### 3️⃣ Restart Application

\`\`\`bash
# Stop current dev server (Ctrl+C)

# Clear Next.js cache
Remove-Item -Path ".next" -Recurse -Force -ErrorAction SilentlyContinue

# Restart dev server
npm run dev
\`\`\`

---

### 4️⃣ Test Permission System

#### Test A: Assigned Staff (Should Work)
1. Login as **head office marketing staff**
2. Navigate to a pest request **assigned to you**
3. Click **"Generate Estimate"**
4. ✅ Form should load successfully

#### Test B: Unassigned Staff (Should Block)
1. Login as **head office marketing staff**
2. Navigate to a pest request **NOT assigned to you**
3. Click **"Generate Estimate"**
4. ❌ Should see: *"You are not assigned to this request and therefore cannot generate an estimate"*

#### Test C: Module Head Self-Assignment (Should Offer Option)
1. Login as **marketing-head** or **marketing-head-office**
2. Navigate to any pest request (assigned or not)
3. Click **"Generate Estimate"**
4. If not assigned, should see **"Assign to Myself & Continue"** button
5. Click button → page reloads with form ready
6. ✅ Can now generate estimate

#### Test D: Edit Restrictions (Should Enforce)
1. Login as **regular staff member**
2. Try to edit another user's pest request
3. ❌ Should fail with permission error
4. Edit your own request → ✅ Should work

#### Test E: HOD Approval History (Should Display)
1. Login as **HOD**
2. Navigate to **Dashboard > Approval History**
3. ✅ Should see all department requests you've approved/rejected
4. Check **Pest**, **Meeting**, and **Card** tabs
5. Verify dates and decisions are correct

---

### 5️⃣ Monitor Performance

Open browser DevTools (F12) → Network tab:

- **Profile loading**: Should be < 500ms
- **Permission check**: Should be < 300ms
- **Approval history**: Should load within 1-2 seconds

If any endpoint is slow, check that performance indexes were created correctly.

---

## 🐛 Troubleshooting

### "Profile not found" Error
**Cause**: User profile missing role or location  
**Fix**: 
\`\`\`sql
-- Check user profile completeness
SELECT id, full_name, role_id, location_id 
FROM user_profiles 
WHERE id = 'YOUR-USER-ID';

-- Ensure role and location are set
\`\`\`

### Permission Function Returns Unexpected Results
**Cause**: Missing assignment in `marketing_team_assignments`  
**Fix**:
\`\`\`sql
-- Check assignments
SELECT * FROM marketing_team_assignments
WHERE pest_request_id = YOUR_REQUEST_ID;

-- If missing, assign via UI or manually insert
\`\`\`

### Self-Assignment Button Not Showing
**Cause**: User role not recognized as module head  
**Fix**:
\`\`\`sql
-- Verify exact role name
SELECT r.name 
FROM user_profiles up
JOIN roles r ON up.role_id = r.id
WHERE up.id = 'YOUR-USER-ID';

-- Should be exactly: 'marketing-head' or 'marketing-head-office'
\`\`\`

### Slow Profile Loading
**Cause**: Missing performance indexes  
**Fix**:
\`\`\`sql
-- Recreate indexes
CREATE INDEX IF NOT EXISTS idx_user_profiles_role_id ON user_profiles(role_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_user_profiles_location_role ON user_profiles(location_id, role_id) WHERE is_active = true;
\`\`\`

---

## ✅ Success Checklist

Mark each item as you verify:

- [ ] Database migration executed without errors
- [ ] All functions and views created successfully
- [ ] Performance indexes in place
- [ ] Application restarted and cache cleared
- [ ] Test A (Assigned staff) passes
- [ ] Test B (Unassigned staff) passes
- [ ] Test C (Module head self-assign) passes
- [ ] Test D (Edit restrictions) passes
- [ ] Test E (HOD approval history) passes
- [ ] No console errors in browser
- [ ] Profile loads quickly (<500ms)
- [ ] Permission checks work correctly

---

## 📋 Quick Commands Reference

\`\`\`bash
# Clear cache and restart
Remove-Item -Path ".next" -Recurse -Force; npm run dev

# Check dev server status
Get-Process | Where-Object {$_.ProcessName -like "*node*"}

# Kill stuck processes
Stop-Process -Name "node" -Force

# Test API endpoints
curl http://localhost:3000/api/user/profile-quick
curl http://localhost:3000/api/pest-requests/1/check-estimate-permission
\`\`\`

---

## 🎯 What's Next?

After successful installation:

1. **Train Staff**: Share the permission rules with marketing team
2. **Monitor Usage**: Track estimate generation patterns
3. **Gather Feedback**: Ask users about workflow efficiency
4. **Document Issues**: Report any bugs or unexpected behavior

---

## 📞 Support

If you encounter issues:

1. Check browser console for errors (F12)
2. Review Supabase logs for API errors
3. Verify all database objects were created
4. Check that Next.js server restarted cleanly

---

**Installation Time**: ~5 minutes  
**Complexity**: Low  
**Risk**: Low (non-breaking changes with fallbacks)  
**Rollback**: Drop functions and policies if needed

✅ **You're Ready!** The marketing estimate permission system is now active.
