# 🎯 QUICK START: Safe Regional Manager Migration

## ⚡ 3-Minute Setup (No Data Loss)

### Step 1: Open Supabase SQL Editor
\`\`\`
1. Go to: https://supabase.com/dashboard
2. Select your project
3. Click "SQL Editor" (left sidebar)
4. Click "New Query"
\`\`\`

### Step 2: Copy & Run Safe Script
\`\`\`
1. Open: scripts/add-regional-manager-role.sql
2. Copy entire contents
3. Paste into Supabase SQL Editor
4. Click "Run" button
5. Wait ~5 seconds
\`\`\`

### Step 3: Verify Success
Look for these messages in the output:
\`\`\`
✓ Regional Manager role added/updated
✓ RLS policies updated to include regional-manager
✅ Works with regional marketing staff on pest estimates
✅ MIGRATION COMPLETE - All existing data preserved!
\`\`\`

### Step 4: Check Data Intact (Optional)
Run this query to verify no data was lost:
\`\`\`sql
SELECT 
  (SELECT COUNT(*) FROM user_profiles) as total_users,
  (SELECT COUNT(*) FROM pest_requests) as total_requests,
  (SELECT COUNT(*) FROM estimates_table) as total_estimates,
  (SELECT COUNT(*) FROM roles WHERE name = 'regional-manager') as new_role;
\`\`\`

Expected result:
- total_users: Your existing count (unchanged)
- total_requests: Your existing count (unchanged)
- total_estimates: Your existing count (unchanged)
- new_role: 1 (the new role)

---

## ✅ Done! 

Regional managers can now:
- ✅ Work with marketing staff on pest estimates
- ✅ View requests at their branch
- ✅ Approve estimates from marketing staff
- ✅ Collaborate on pest control issues

**All your existing data is safe!** 🎉

---

## 📖 Need More Info?

Read these guides:
- `SAFE_MIGRATION_GUIDE.md` - Complete safety guide
- `REGIONAL_MANAGER_SAFE_UPDATE.md` - Detailed update info
- `HOD_REGIONAL_MANAGER_GUIDE.md` - Role workflows

---

## ⚠️ Important Reminders

❌ **DO NOT RUN** these scripts on production:
- `99-complete-setup.sql` (deletes everything)
- `00-master-setup.sql` (deletes everything)

✅ **ONLY RUN** this script:
- `add-regional-manager-role.sql` (safe migration)
