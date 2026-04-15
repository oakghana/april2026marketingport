# 🚀 Database Scripts Execution Guide

## ⚠️ CRITICAL: These scripts MUST be run in Supabase SQL Editor

Your application is running perfectly, but **form submissions are failing** because the database is missing required columns and tables.

---

## 📋 Scripts to Run (In Order)

### 1️⃣ Script 33: Populate Ranks ⚡ Priority: Medium
**File:** `scripts/33-populate-ranks-cocobod.sql`

**What it does:**
- Adds 45 COCOBOD organizational positions to the ranks table
- Includes: Director, Managing Director, Officers, Managers, Board positions, etc.

**Impact:**
- Ranks dropdown will show all available positions
- Users can select their job title when creating pest requests

**Status:** Ready to run ✅

---

### 2️⃣ Script 34: Add Columns & Services Table 🔴 **CRITICAL**
**File:** `scripts/34-add-pest-requests-columns-and-services-table.sql`

**What it does:**
- Adds 16 missing columns to `pest_requests` table:
  - `contact_person` (BLOCKING CURRENT ERROR)
  - `department_id`, `rank_id`, `hod_name`
  - `custom_client_name`, `custom_department_name`, `custom_rank_name`
  - `requested_service_date`
  - Non-staff fields: `requester_email`, `facility_type`, `number_of_rooms`
  - GPS fields: `gps_latitude`, `gps_longitude`
  - `custom_location_name`, `assigned_location_id`, `assigned_to`
  
- Creates `pest_request_services` junction table:
  - Enables multiple services per request (up to 20)
  - Tracks service quantity and notes
  - Supports custom service names

- Sets up RLS policies for security

**Impact:**
- **FIXES THE CURRENT ERROR:** `Could not find the 'contact_person' column`
- Enables multiple service selection
- Enables custom service entries
- Form submissions will work!

**Status:** Ready to run ✅ **MUST RUN THIS FIRST**

---

## 🎯 How to Execute

### Step 1: Access Supabase
1. Go to: https://supabase.com/dashboard
2. Sign in to your account
3. Select project: **llwbwxwqcjgbwsbabbjt** (QCC Marketing App)

### Step 2: Open SQL Editor
1. Click **SQL Editor** in the left sidebar
2. Click **New Query** button

### Step 3: Run Script 34 (CRITICAL)
1. Open file: `scripts/34-add-pest-requests-columns-and-services-table.sql`
2. **Copy ALL 255 lines** (entire script)
3. Paste into Supabase SQL Editor
4. Click **Run** button (or press `Ctrl+Enter`)
5. Wait for success message (should take 2-3 seconds)
6. Verify output shows:
   \`\`\`
   ✓ pest_requests table now has X columns
   ✓ pest_request_services table created
   ✓ Current services entries: 0
   \`\`\`

### Step 4: Run Script 33 (Ranks)
1. Open file: `scripts/33-populate-ranks-cocobod.sql`
2. **Copy ALL lines** (entire script)
3. Create new query in Supabase SQL Editor
4. Paste and click **Run**
5. Verify output shows:
   \`\`\`
   ✓ Total ranks in table: 45
   \`\`\`

---

## ✅ Verification Steps

### After Running Scripts:

1. **Check Tables Created:**
   \`\`\`sql
   SELECT COUNT(*) FROM pest_request_services;  -- Should return 0
   SELECT COUNT(*) FROM ranks;                   -- Should return 45
   \`\`\`

2. **Check Columns Added:**
   \`\`\`sql
   SELECT column_name 
   FROM information_schema.columns 
   WHERE table_name = 'pest_requests' 
   ORDER BY ordinal_position;
   \`\`\`

3. **Test API Endpoints:**
   - Ranks: http://localhost:3000/api/lookup/ranks
   - Should return 45 ranks with names and levels

4. **Test Form:**
   - Go to: http://localhost:3000/dashboard/pest-requests/new
   - Select multiple services using checkboxes
   - Add a custom service
   - Fill out all fields
   - Click Submit
   - **Should succeed!** ✅

---

## 🐛 Current Error (Will be Fixed)

**Error Message:**
\`\`\`
"Could not find the 'contact_person' column of 'pest_requests' in the schema cache"
\`\`\`

**Why it happens:**
- The form tries to save `contact_person` field
- Column doesn't exist in database yet
- Script 34 adds this column

**After running Script 34:**
- ✅ Column will exist
- ✅ Form submission will work
- ✅ Multiple services will save correctly

---

## 📊 What You'll Be Able to Do After

### Multi-Service Selection:
- ✅ Check multiple services at once (up to 20)
- ✅ Add custom services not in the list
- ✅ Configure quantity for each service (1-999)
- ✅ Add notes for each service
- ✅ Visual service counter: "5 / 20 selected"
- ✅ Color-coded feedback (primary when selected)

### Enhanced Data Tracking:
- ✅ Contact person name
- ✅ Department and rank
- ✅ Head of Department name
- ✅ Requested service date
- ✅ Custom names for client/department/rank
- ✅ GPS coordinates for non-staff users
- ✅ Facility type and room count

---

## 🆘 Troubleshooting

### If Script Fails:

**Error: "relation pest_requests does not exist"**
- Your database setup may be incomplete
- Run master setup scripts first: `scripts/00-master-setup.sql`

**Error: "column already exists"**
- Script is idempotent (safe to run multiple times)
- It checks if columns exist before adding
- This is actually OK - just means column was already added

**Error: "permission denied"**
- Make sure you're logged in as database owner
- Check that you have SUPERUSER or table owner permissions

### If Form Still Fails After Running Scripts:

1. **Clear Supabase cache:**
   - In Supabase Dashboard → Project Settings → API
   - Click "Reload Schema Cache" button

2. **Restart dev server:**
   \`\`\`powershell
   Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force
   npm run dev
   \`\`\`

3. **Check if columns were actually added:**
   \`\`\`sql
   SELECT column_name 
   FROM information_schema.columns 
   WHERE table_name = 'pest_requests' 
   AND column_name = 'contact_person';
   \`\`\`
   Should return 1 row.

---

## 📞 Need Help?

If you encounter any issues:
1. Copy the exact error message from Supabase
2. Check which line number the error occurs at
3. Share the error and I can help debug

---

## ✨ Summary

**Right Now:**
- 🟢 App is running at http://localhost:3000
- 🟢 All API endpoints working (200 responses)
- 🟢 Form UI is complete and beautiful
- 🔴 Form submission fails due to missing database columns

**After Running Scripts:**
- 🟢 All columns exist
- 🟢 Junction table ready for multiple services
- 🟢 Form submissions work perfectly
- 🟢 Can select up to 20 services per request
- 🟢 Custom services supported
- 🟢 Full data tracking enabled

**Time to Complete:** ~5 minutes

**Let's fix this!** 🚀
