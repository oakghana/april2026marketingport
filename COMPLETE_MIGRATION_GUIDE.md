# 🚀 Complete Safe Migration Guide

## ✅ Two Safe Migrations Ready

### Migration 1: Add New Roles ⭐ PRIORITY
**Script**: `scripts/SAFE-add-new-roles.sql`
- Adds `marketing-head-office` role
- Adds `regional-manager` role
- Updates RLS policies
- **Run this FIRST**

### Migration 2: Add Ghana Locations
**Script**: `scripts/add-ghana-locations.sql`
- Adds all 16 Ghana regions
- Adds Western North & South regions
- Adds 3 major ports (Tema, Takoradi, Kaase)
- **Run this SECOND (optional)**

---

## 📋 Step-by-Step Instructions

### Step 1: Add New Roles (Required)

1. Open Supabase SQL Editor
2. Copy contents of `scripts/SAFE-add-new-roles.sql`
3. Paste and click "Run"
4. Wait ~10 seconds
5. Look for: `✅ MIGRATION COMPLETE!`

**Expected Output:**
\`\`\`
✓ Step 1 Complete: Roles added
✓ Step 2 Complete: Estimates policies updated
✓ Step 3 Complete: User profile policies updated
✓ Step 4 Complete: Request table policies updated
✅ MIGRATION COMPLETE!
✅ marketing-head-office role added
✅ regional-manager role added
✅ ALL existing data preserved
\`\`\`

### Step 2: Add Ghana Locations (Optional)

1. Open new query in Supabase SQL Editor
2. Copy contents of `scripts/add-ghana-locations.sql`
3. Paste and click "Run"
4. Wait ~5 seconds
5. Look for: `✅ GHANA LOCATIONS ADDED!`

**Expected Output:**
\`\`\`
✅ GHANA LOCATIONS ADDED!
Total Locations: 25+ (includes existing + new)
Regional Offices: 21+ (new regions)
✅ Added:
  • 16 Ghana Regions
  • 2 Western Sub-regions (North & South)
  • 3 Major Ports (Tema, Takoradi, Kaase)
✅ All existing data preserved!
\`\`\`

### Step 3: Verify (Recommended)

Run `scripts/verify-migration.sql` to confirm roles were added correctly.

---

## 📊 What Gets Added

### New Roles (2):
1. `marketing-head-office` - Head office marketing staff
2. `regional-manager` - Regional branch department heads

### New Locations (21):

**16 Ghana Regions:**
1. Greater Accra
2. Ashanti (Kumasi)
3. Western
4. Northern (Tamale)
5. Eastern (Koforidua)
6. Central (Cape Coast)
7. Volta (Ho)
8. Upper East (Bolgatanga)
9. Upper West (Wa)
10. Brong-Ahafo (Sunyani)
11. Ahafo (Goaso)
12. Bono (Sunyani)
13. Bono East (Techiman)
14. Oti (Dambai)
15. Savannah (Damongo)
16. North East (Nalerigu)

**Western Sub-regions (2):**
17. Western North (Sefwi Wiawso)
18. Western South (Sekondi-Takoradi)

**Major Ports (3):**
19. Tema Port
20. Takoradi Port
21. Kaase Port (Kumasi)

---

## 🛡️ Safety Guarantees

**Both scripts:**
- ✅ Use `INSERT ... ON CONFLICT` (no duplicates)
- ✅ Use transactions (atomic operations)
- ✅ Include verification checks
- ✅ Can run multiple times safely
- ❌ Do NOT drop tables
- ❌ Do NOT delete data

---

## ⚠️ SQL Syntax Notes

**FIXED**: Both scripts now properly use `DO $$` blocks for `RAISE NOTICE` statements.

**Before (WRONG - causes error):**
\`\`\`sql
INSERT INTO roles ...;
RAISE NOTICE 'Done'; -- ❌ ERROR: syntax error
\`\`\`

**After (CORRECT - works):**
\`\`\`sql
INSERT INTO roles ...;
DO $$
BEGIN
  RAISE NOTICE 'Done'; -- ✅ Works!
END $$;
\`\`\`

---

## 📁 Files Summary

| File | Purpose | Status |
|------|---------|--------|
| `SAFE-add-new-roles.sql` | Add 2 roles + policies | ✅ Fixed syntax |
| `add-ghana-locations.sql` | Add 21 locations | ✅ Ready |
| `verify-migration.sql` | Verify roles added | ✅ Fixed syntax |
| `MIGRATION_INSTRUCTIONS.md` | Detailed guide | ✅ Ready |

---

## 🎯 Quick Start (5 Minutes)

\`\`\`
1. Open Supabase → SQL Editor
2. Run: SAFE-add-new-roles.sql (must run first)
3. Run: add-ghana-locations.sql (optional)
4. Run: verify-migration.sql (check success)
5. Done! ✅
\`\`\`

---

## ✅ Success Checklist

After running migrations:

**Roles:**
- [ ] Total roles: 11 (was 9)
- [ ] Has `marketing-head-office`
- [ ] Has `regional-manager`
- [ ] No errors in SQL output

**Locations:**
- [ ] Total locations: 25+ (includes existing)
- [ ] All 16 regions present
- [ ] Western North & South present
- [ ] All 3 ports present
- [ ] No duplicate locations

**Data Integrity:**
- [ ] User count unchanged
- [ ] Request counts unchanged
- [ ] Estimate counts unchanged
- [ ] No data deleted

---

## 🚀 You're Ready!

1. ✅ All SQL syntax errors fixed
2. ✅ Both migration scripts ready
3. ✅ Ghana regions & ports included
4. ✅ All safety checks in place
5. ✅ Can run multiple times safely

**Just run the scripts in order and you're done!** 🎉
