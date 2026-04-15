# 🚀 SAFE MIGRATION: Step-by-Step Instructions

## ✅ This Migration is 100% Safe
- ✅ NO data deletion
- ✅ NO table drops
- ✅ Only adds new roles and updates policies
- ✅ Takes ~10 seconds
- ✅ Can be run multiple times safely

---

## 📋 What Gets Added

### New Role 1: marketing-head-office
- **Who**: Head office marketing staff
- **Purpose**: Receive task assignments from marketing-head
- **Can do**: Create estimates, work on assigned tasks

### New Role 2: regional-manager
- **Who**: Department heads at regional branches
- **Purpose**: Manage branch operations, work with marketing staff
- **Can do**: View all requests at branch, approve estimates, collaborate with marketing

---

## 🎯 Step-by-Step Guide

### Step 1: Open Supabase SQL Editor
1. Go to https://supabase.com/dashboard
2. Select your project
3. Click **"SQL Editor"** (left sidebar)
4. Click **"New Query"** button

### Step 2: Run the Migration Script
1. Open file: `scripts/SAFE-add-new-roles.sql`
2. Copy **entire contents** (Ctrl+A, Ctrl+C)
3. Paste into Supabase SQL Editor (Ctrl+V)
4. Click **"Run"** button (bottom right)
5. Wait ~10 seconds for completion

### Step 3: Verify Success
Look for this message at the bottom of the output:
\`\`\`
✅ MIGRATION COMPLETE!
✅ marketing-head-office role added
✅ regional-manager role added
✅ All RLS policies updated
✅ ALL existing data preserved
\`\`\`

### Step 4: Run Verification Script (Optional but Recommended)
1. Open file: `scripts/verify-migration.sql`
2. Copy entire contents
3. Paste into new SQL Editor query
4. Click **"Run"**
5. Check that it shows:
   - Total Roles: 11
   - Has marketing-head-office: 1
   - Has regional-manager: 1
   - ✅ PERFECT! Migration successful!

---

## 📊 What to Expect

### Before Migration:
\`\`\`
Roles in database: 9
- admin
- director
- hod
- marketing-head
- marketing-regional
- accounts
- regional-account
- staff
- client
\`\`\`

### After Migration:
\`\`\`
Roles in database: 11
- admin
- director
- hod
- regional-manager ⭐ NEW
- marketing-head
- marketing-head-office ⭐ NEW
- marketing-regional
- accounts
- regional-account
- staff
- client
\`\`\`

### Your Data:
\`\`\`
✅ user_profiles: Same count as before
✅ pest_requests: Same count as before
✅ meeting_requests: Same count as before
✅ card_requests: Same count as before
✅ estimates_table: Same count as before
✅ invoices: Same count as before
✅ payments: Same count as before
\`\`\`

---

## 🔄 Optional: Convert Existing Branch HODs

If you have HODs currently assigned to regional branches (Kumasi, Takoradi, Tamale), you can convert them to regional-manager role.

### Check First:
\`\`\`sql
-- See which HODs are at regional branches
SELECT 
  up.full_name,
  up.email,
  l.name as location,
  l.type
FROM user_profiles up
JOIN roles r ON up.role_id = r.id
JOIN locations l ON up.location_id = l.id
WHERE r.name = 'hod' 
AND l.type = 'regional';
\`\`\`

### Convert Them:
\`\`\`sql
-- Convert HODs at branches to regional-manager
UPDATE user_profiles 
SET role_id = (SELECT id FROM roles WHERE name = 'regional-manager')
WHERE role_id = (SELECT id FROM roles WHERE name = 'hod')
AND location_id IN (SELECT id FROM locations WHERE type = 'regional');
\`\`\`

---

## ⚠️ Troubleshooting

### Problem: "relation does not exist"
**Solution**: Make sure you've run the initial database setup. This migration requires existing tables.

### Problem: "role already exists"
**Solution**: This is fine! The script uses `ON CONFLICT DO UPDATE`, so it's safe to run multiple times.

### Problem: No output in SQL Editor
**Solution**: Scroll down in the output panel. Success messages appear at the bottom.

### Problem: Want to undo migration
**Solution**: 
\`\`\`sql
-- Remove the roles (only if NO users are assigned to them)
DELETE FROM roles WHERE name IN ('marketing-head-office', 'regional-manager');
\`\`\`
Then restart your application.

---

## ✅ Success Checklist

After running the migration, verify:

- [ ] No error messages in SQL Editor output
- [ ] See "✅ MIGRATION COMPLETE!" message
- [ ] Roles table shows 11 total roles
- [ ] User count unchanged
- [ ] Request counts unchanged
- [ ] Estimate counts unchanged
- [ ] Can login to application normally
- [ ] No 500 errors in application

---

## 📞 Need Help?

**Q: How long does this take?**
A: About 10 seconds for the migration script to run.

**Q: Can I run this on production?**
A: Yes! It's 100% safe - no data deletion.

**Q: Can I run it multiple times?**
A: Yes! It's idempotent (safe to repeat).

**Q: Will users be logged out?**
A: No, existing sessions remain active.

**Q: Do I need to restart my app?**
A: No, changes take effect immediately.

---

## 🎉 You're Done!

After successful migration:
1. ✅ Two new roles are available
2. ✅ Admin can assign these roles to users
3. ✅ Regional managers can work with marketing staff
4. ✅ Marketing-head can assign tasks to marketing-head-office staff
5. ✅ All existing data intact

**Ready to migrate? Open `scripts/SAFE-add-new-roles.sql` and let's go!** 🚀
