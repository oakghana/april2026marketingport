# 🛡️ SAFE DATABASE MIGRATION GUIDE

## ⚠️ CRITICAL: Understanding Script Types

Your database contains **PRODUCTION DATA** that must be protected. This guide helps you identify which scripts are safe to run.

---

## 🔴 DANGEROUS SCRIPTS - DO NOT RUN ON PRODUCTION!

These scripts **DELETE ALL DATA** and are ONLY for fresh database setup:

### ❌ `99-complete-setup.sql`
\`\`\`sql
-- Contains DROP TABLE statements:
DROP TABLE IF EXISTS user_profiles CASCADE;
DROP TABLE IF EXISTS pest_requests CASCADE;
DROP TABLE IF EXISTS meeting_requests CASCADE;
DROP TABLE IF EXISTS card_requests CASCADE;
DROP TABLE IF EXISTS estimates_table CASCADE;
-- ... and 16 more tables
\`\`\`
**Result**: 🔥 **DELETES EVERYTHING** - All users, all requests, all estimates, all invoices!

### ❌ `00-master-setup.sql`
\`\`\`sql
-- Same as above - full database reset
\`\`\`
**Result**: 🔥 **DELETES EVERYTHING**

### ❌ `scripts/00-cleanup.sql`
\`\`\`sql
-- Cleanup script - drops all tables
\`\`\`
**Result**: 🔥 **DELETES EVERYTHING**

---

## ✅ SAFE MIGRATION SCRIPTS - OK FOR PRODUCTION

These scripts **PRESERVE ALL DATA** and only add new features:

### ✅ `add-regional-manager-role.sql` (RECOMMENDED)
\`\`\`sql
-- Adds new role (no data loss)
INSERT INTO roles ... ON CONFLICT DO UPDATE;

-- Updates policies only (no data loss)
DROP POLICY ... -- Only drops policy, not table
CREATE POLICY ... -- Creates new policy
\`\`\`

**What it does:**
- ✅ Adds `regional-manager` role
- ✅ Updates RLS security policies
- ✅ Enables regional managers to work with marketing staff
- ❌ Does NOT delete any tables
- ❌ Does NOT delete any user data
- ❌ Does NOT delete any request data

**Safe to run**: ✅ YES - Run on production database

### ✅ `add-marketing-head-office-role.sql`
\`\`\`sql
-- Adds marketing-head-office role
INSERT INTO roles ... ON CONFLICT DO UPDATE;
\`\`\`
**Safe to run**: ✅ YES

### ✅ `08-add-hod-approval-fields.sql`
\`\`\`sql
-- Adds columns with ADD COLUMN IF NOT EXISTS
ALTER TABLE pest_requests ADD COLUMN IF NOT EXISTS ...;
\`\`\`
**Safe to run**: ✅ YES

---

## 📊 Quick Reference Table

| Script Name | Deletes Data? | Safe for Production? | Purpose |
|-------------|---------------|---------------------|---------|
| `99-complete-setup.sql` | ❌ YES - ALL DATA | ❌ NO | Fresh database only |
| `00-master-setup.sql` | ❌ YES - ALL DATA | ❌ NO | Fresh database only |
| `00-cleanup.sql` | ❌ YES - ALL DATA | ❌ NO | Cleanup only |
| `add-regional-manager-role.sql` | ✅ NO | ✅ YES | **Use this!** |
| `add-marketing-head-office-role.sql` | ✅ NO | ✅ YES | Add role |
| `08-add-hod-approval-fields.sql` | ✅ NO | ✅ YES | Add columns |
| `create-admin-user.sql` | ✅ NO | ✅ YES | Create user |

---

## 🎯 What You Should Do Now

### Step 1: Run the SAFE Migration Script
\`\`\`sql
-- In Supabase SQL Editor, run:
-- File: scripts/add-regional-manager-role.sql

-- This will:
-- ✅ Add regional-manager role
-- ✅ Update policies for regional managers to work with marketing staff
-- ✅ Preserve ALL existing data
\`\`\`

### Step 2: Update Existing Branch HODs (Optional)
\`\`\`sql
-- Convert existing HODs at regional branches to Regional Managers
-- Only run this if you have HODs currently assigned to branches

UPDATE user_profiles 
SET role_id = (SELECT id FROM roles WHERE name = 'regional-manager')
WHERE role_id = (SELECT id FROM roles WHERE name = 'hod')
AND location_id IN (
  SELECT id FROM locations WHERE type = 'regional'
);

-- Check what will change first:
SELECT 
  up.full_name,
  up.email,
  l.name as location,
  l.type as location_type,
  r.name as current_role
FROM user_profiles up
JOIN roles r ON up.role_id = r.id
JOIN locations l ON up.location_id = l.id
WHERE r.name = 'hod' 
AND l.type = 'regional';
\`\`\`

---

## 🔍 How to Identify Safe Scripts

### Safe Script Patterns:
\`\`\`sql
-- ✅ SAFE: Adds data without conflict
INSERT INTO ... ON CONFLICT DO UPDATE;

-- ✅ SAFE: Adds columns if they don't exist
ALTER TABLE ... ADD COLUMN IF NOT EXISTS ...;

-- ✅ SAFE: Drops and recreates policies (not tables)
DROP POLICY IF EXISTS ... ON table_name;
CREATE POLICY ... ON table_name ...;

-- ✅ SAFE: Creates functions
CREATE OR REPLACE FUNCTION ...;
\`\`\`

### Dangerous Script Patterns:
\`\`\`sql
-- ❌ DANGEROUS: Deletes all table data
DROP TABLE IF EXISTS user_profiles CASCADE;
DROP TABLE IF EXISTS pest_requests CASCADE;

-- ❌ DANGEROUS: Deletes specific records
DELETE FROM user_profiles WHERE ...;
TRUNCATE TABLE pest_requests;

-- ❌ DANGEROUS: Removes columns
ALTER TABLE ... DROP COLUMN ...;
\`\`\`

---

## 🚨 Emergency: I Ran the Wrong Script!

If you accidentally ran `99-complete-setup.sql` or another destructive script:

### Immediate Actions:
1. **Stop everything** - Don't run any more commands
2. **Check Supabase backups** - Go to Supabase Dashboard → Database → Backups
3. **Restore from backup** - Use the most recent backup before the deletion
4. **Contact Supabase support** if no backup exists

### Prevention:
- ✅ Always read script headers before running
- ✅ Look for "DROP TABLE" or "DELETE FROM" statements
- ✅ Test on a staging database first
- ✅ Create manual backup before running migrations
- ✅ Use safe migration scripts like `add-regional-manager-role.sql`

---

## 📝 Regional Manager + Marketing Staff Workflow

After running the safe migration script:

### How Regional Managers Work with Marketing Staff:

\`\`\`
SCENARIO: Pest Control Request at Kumasi Branch

1. Client makes pest control request
   ↓
2. Regional Manager (Kumasi) receives notification
   ↓
3. Regional Manager assigns to Marketing Regional Staff (Kumasi)
   ↓
4. Marketing Staff creates estimate
   ↓
5. Regional Manager reviews and approves estimate
   ↓
6. Estimate sent to client
\`\`\`

### What Regional Managers Can Do:
- ✅ View all pest requests at their branch
- ✅ View estimates created by marketing-regional staff at their branch
- ✅ Approve estimates from marketing staff
- ✅ Update estimates (e.g., adjust pricing with approval)
- ✅ Work with marketing-regional, marketing-head-office staff
- ❌ Cannot see other branches' data

---

## ✅ Verification Checklist

After running `add-regional-manager-role.sql`:

\`\`\`sql
-- 1. Verify role was added
SELECT * FROM roles WHERE name = 'regional-manager';
-- Should return: regional-manager | Regional Manager | Department head at regional branch

-- 2. Check existing HODs at branches
SELECT 
  up.full_name,
  r.name as role,
  l.name as location,
  l.type as location_type
FROM user_profiles up
JOIN roles r ON up.role_id = r.id
JOIN locations l ON up.location_id = l.id
WHERE r.name IN ('hod', 'regional-manager')
ORDER BY l.type, l.name;

-- 3. Verify no data was lost
SELECT 
  (SELECT COUNT(*) FROM user_profiles) as total_users,
  (SELECT COUNT(*) FROM pest_requests) as total_pest_requests,
  (SELECT COUNT(*) FROM estimates_table) as total_estimates,
  (SELECT COUNT(*) FROM meeting_requests) as total_meetings;
\`\`\`

---

## 📞 Support & Questions

**Q: Can I run `add-regional-manager-role.sql` multiple times?**
A: Yes! It's idempotent - safe to run multiple times without issues.

**Q: Will this affect existing users?**
A: No automatic changes to users. You manually decide which HODs to convert to regional managers.

**Q: What if I have no regional branches yet?**
A: Still safe to run - adds the role for future use.

**Q: Can I revert this?**
A: Yes - simply don't convert any users to regional-manager role. The HOD role still works as before.

---

## 🎉 Summary

- ❌ **Never run** `99-complete-setup.sql` on production (deletes everything)
- ✅ **Always use** `add-regional-manager-role.sql` for migrations (safe)
- ✅ Regional managers can now work with regional marketing staff
- ✅ All existing data is preserved
- ✅ No users affected until you manually update them

**Ready to migrate?** Run `add-regional-manager-role.sql` in your Supabase SQL Editor! 🚀
