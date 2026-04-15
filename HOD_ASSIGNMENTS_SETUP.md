# HOD Assignments - Complete Setup Guide

## ✅ What's Already Done

1. **Admin Page Created**: `/dashboard/admin/hod-assignments`
2. **API Endpoints Ready**: 10 endpoints for managing HOD assignments
3. **Menu Item Added**: "HOD Assignments" now appears in admin sidebar
4. **Profile API Fixed**: Foreign key ambiguity resolved

## 🔧 What You Need to Do

### Step 1: Run Database Migration (CRITICAL)

Open your Supabase SQL Editor and run this script:

**File**: `scripts/add-hod-linkage-system.sql`

This script will:
- ✅ Add `hod_id` column to `user_profiles` (staff → their HOD)
- ✅ Add `assigned_marketing_manager_id` to `user_profiles` (clients → marketing staff)
- ✅ Add `hod_id` to `departments` (each department's HOD)
- ✅ Add `marketing_manager_id` to `locations` (location marketing manager)
- ✅ Create helper functions: `get_user_hod()`, `get_location_marketing_manager()`
- ✅ Create auto-assignment trigger for new clients
- ✅ Create reporting views: `staff_with_hod`, `clients_with_marketing_manager`
- ✅ Update RLS policies for proper access control

**How to Run**:
\`\`\`sql
-- 1. Open Supabase Dashboard
-- 2. Go to SQL Editor
-- 3. Click "New Query"
-- 4. Copy entire contents of scripts/add-hod-linkage-system.sql
-- 5. Paste and click "Run"
-- 6. Wait for success messages
\`\`\`

### Step 2: Access the HOD Assignments Page

1. Login as **admin** user
2. Navigate to **Admin Menu** → **HOD Assignments**
3. You'll see 4 main sections:

#### Section 1: Department HOD Assignments
- Assign one HOD to each department (9 departments)
- Example: IT Department → John Doe (IT Manager)

#### Section 2: Location Marketing Manager Assignments  
- Assign marketing manager to each location (25 locations)
- Example: Tema Port → Jane Smith (Marketing Staff)

#### Section 3: Individual Staff → HOD Assignments
- Link each staff member to their direct supervisor
- Example: Junior Developer → Senior Developer (their HOD)

#### Section 4: Client → Marketing Manager Assignments (Override)
- By default, clients are auto-assigned to location's marketing manager
- Use this to override specific clients to different marketing staff

## 📋 How It Works

### Auto-Assignment for Clients
When a new client registers at "Tema Port":
1. System finds Tema Port's `marketing_manager_id`
2. Automatically sets client's `assigned_marketing_manager_id`
3. Marketing manager can now see this client in their dashboard

### Manual Assignment for Staff
Admin must manually assign:
1. **Department HODs** (9 assignments)
2. **Location Marketing Managers** (25 assignments)
3. **Staff to their HODs** (as needed)

## 🎯 Use Cases

### Use Case 1: Request Approvals
- Staff submits pest control request
- System finds their `hod_id` 
- Request appears in HOD's approval queue

### Use Case 2: Marketing Assignments
- Client registers at Kaase location
- System auto-assigns to Kaase marketing manager
- Marketing manager sees client in their dashboard

### Use Case 3: Reporting Hierarchy
- Director views `staff_with_hod` view
- Sees complete organizational hierarchy
- Can generate reports by department/location

## 🔍 Testing the System

### Test 1: Check Database Schema
\`\`\`sql
-- Run this in Supabase SQL Editor
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'user_profiles' 
  AND column_name IN ('hod_id', 'assigned_marketing_manager_id')
ORDER BY column_name;

-- Expected: 2 rows showing both columns exist
\`\`\`

### Test 2: Assign Department HOD
1. Go to HOD Assignments page
2. Find "IT" department
3. Select an HOD from dropdown
4. Should save successfully with toast notification

### Test 3: View Assignments
\`\`\`sql
-- Check department assignments
SELECT d.name as department, u.full_name as hod_name
FROM departments d
LEFT JOIN user_profiles u ON d.hod_id = u.id;

-- Check location assignments  
SELECT l.name as location, u.full_name as marketing_manager
FROM locations l
LEFT JOIN user_profiles u ON l.marketing_manager_id = u.id;
\`\`\`

## 📊 Database Views Available

### View 1: staff_with_hod
Shows all staff with their assigned HOD:
\`\`\`sql
SELECT * FROM staff_with_hod WHERE department = 'IT';
\`\`\`

### View 2: clients_with_marketing_manager
Shows all clients with their marketing manager:
\`\`\`sql
SELECT * FROM clients_with_marketing_manager WHERE location = 'Tema Port';
\`\`\`

## ⚠️ Important Notes

1. **Run Migration First**: The admin page won't work until you run the SQL migration
2. **HOD Role Required**: Only users with 'hod' role can be assigned as HODs
3. **Marketing Role Required**: Only users with marketing roles can be assigned as location managers
4. **Circular References**: System prevents staff from being their own HOD
5. **Cascade Delete**: If HOD is deleted, staff assignments are set to NULL (not deleted)

## 🐛 Troubleshooting

### Issue: "HOD Assignments" menu not showing
- **Solution**: Refresh browser, clear cache
- **Check**: Login as admin user (only admins see this menu)

### Issue: Dropdowns are empty
- **Solution**: Run the migration script first
- **Check**: Ensure you have users with 'hod' and marketing roles

### Issue: "Foreign key violation" error
- **Solution**: The selected HOD must exist in user_profiles table
- **Check**: Run `SELECT id, full_name FROM user_profiles WHERE role_id = (SELECT id FROM roles WHERE name = 'hod')`

### Issue: Auto-assignment not working for clients
- **Solution**: Ensure trigger was created by migration script
- **Check**: Run `SELECT * FROM pg_trigger WHERE tgname = 'auto_assign_client_to_marketing'`

## 📁 Related Files

- **Admin Page**: `app/dashboard/admin/hod-assignments/page.tsx`
- **API Endpoints**: `app/api/admin/hod-assignments/*`
- **Migration Script**: `scripts/add-hod-linkage-system.sql`
- **Documentation**: `HOD_LINKAGE_SYSTEM_GUIDE.md`
- **Quick Start**: `HOD_LINKAGE_QUICK_START.md`

## 🎉 Next Steps

1. ✅ Run `scripts/add-hod-linkage-system.sql` in Supabase
2. ✅ Login as admin
3. ✅ Navigate to Admin → HOD Assignments
4. ✅ Assign HODs to all 9 departments
5. ✅ Assign marketing managers to all 25 locations
6. ✅ Assign individual staff to their HODs
7. ✅ Test client registration to verify auto-assignment

---

**Created**: October 31, 2025  
**Status**: Ready for deployment  
**Dependencies**: Supabase database migration required
