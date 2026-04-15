# Critical Schema Fixes - October 29, 2025

## Issues Identified and Fixed

### 1. **Departments Table Column Name Mismatch**
**Error:** `column "department_name" of relation "departments" does not exist`

**Root Cause:** 
- Database table uses `name` column
- Script 31 was trying to insert into `department_name` column
- API was correctly aliasing `name as department_name` for the response

**Fix Applied:**
- ✅ Updated `scripts/31-populate-departments.sql` to use `name` column
- ✅ Added `description` column for better documentation
- ✅ Changed `ON CONFLICT (department_name)` to `ON CONFLICT (name)`

### 2. **Pest Requests View Column Reference Error**
**Error:** `column pr.department_id does not exist` (but it actually does after Script 29)

**Root Cause:**
- Script 30 view was referencing `d.department_name` 
- Departments table has `name` not `department_name`
- Same issue with ranks table

**Fix Applied:**
- ✅ Updated Script 30 view to use `d.name as department_name`
- ✅ Updated Script 30 view to use `r.name as rank_name`
- ✅ Updated helper function to use `d.name` and `r.name`

### 3. **Contact Person Column Missing Error**
**Error:** `Could not find the 'contact_person' column of 'pest_requests' in the schema cache`

**Root Cause:**
- Script 29 adds `contact_person` column to `pest_requests` table
- Script 29 has NOT been executed yet in Supabase
- Form is trying to use a column that doesn't exist in database

**Solution:**
- **MUST RUN** `scripts/29-enhance-staff-pest-requests.sql` in Supabase SQL Editor

### 4. **API Response Format Inconsistency**
**Issue:** APIs were wrapping responses in objects unnecessarily

**Fix Applied:**
- ✅ Changed departments API from `{ departments: data }` to just `data`
- ✅ Changed ranks API from `{ ranks: data }` to just `data`
- ✅ Updated form to handle both wrapped and unwrapped responses (backwards compatible)

---

## Scripts Execution Order (CRITICAL)

### **⚠️ MUST RUN IN THIS EXACT ORDER:**

#### **STEP 1: Script 26 - Add Non-Staff Fields (REQUIRED FIRST)**
\`\`\`sql
-- File: scripts/26-add-non-client-pest-request-fields.sql
-- Adds: is_from_non_staff, assigned_location_id, facility_type, etc.
-- Status: CHECK IF ALREADY RUN - Look at your Supabase screenshot
\`\`\`
**This adds columns that Script 30 needs!**

#### **STEP 2: Script 29 - Enhance Staff Pest Requests (REQUIRED SECOND)**
\`\`\`sql
-- File: scripts/29-enhance-staff-pest-requests.sql
-- Adds: client_id, department_id, hod_name, contact_person, rank_id, requested_service_date
-- Status: NOT YET RUN (causes contact_person error)
\`\`\`
**This script MUST be run before Script 30 or the form will work!**

#### **STEP 3: Script 30 - Add Custom Input Fields (DEPENDS ON 26 & 29)**
\`\`\`sql
-- File: scripts/30-add-custom-input-fields.sql  
-- Adds: custom_client_name, custom_department_name, custom_rank_name
-- Status: FIXED - Now uses correct column names (d.name, r.name)
-- ⚠️ Will FAIL if Scripts 26 and 29 not run first!
\`\`\`

#### **STEP 4: Script 31 - Populate Departments (DATA ONLY)**
\`\`\`sql
-- File: scripts/31-populate-departments.sql
-- Inserts 41 COCOBOD departments
-- Status: FIXED - Now uses correct column (name, not department_name)
-- Can run anytime after department table exists
\`\`\`

---

## Database Schema Reference

### Departments Table (Actual Schema)
\`\`\`sql
CREATE TABLE departments (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,        -- ← Uses 'name' not 'department_name'
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
\`\`\`

### Ranks Table (Actual Schema)
\`\`\`sql
CREATE TABLE ranks (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,        -- ← Uses 'name' not 'rank_name'
  level INTEGER,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
\`\`\`

### Pest Requests Table (After Script 29)
\`\`\`sql
CREATE TABLE pest_requests (
  -- Original columns...
  client_id INTEGER REFERENCES clients(id),
  department_id INTEGER REFERENCES departments(id),
  hod_name VARCHAR(255),
  contact_person VARCHAR(255),              -- ← Added by Script 29
  rank_id INTEGER REFERENCES ranks(id),
  requested_service_date DATE,
  -- Custom input columns (Script 30)...
  custom_client_name VARCHAR(255),
  custom_department_name VARCHAR(255),
  custom_rank_name VARCHAR(255)
);
\`\`\`

---

## Files Modified

### Scripts Fixed:
1. `scripts/30-add-custom-input-fields.sql` - View now uses `d.name` and `r.name`
2. `scripts/31-populate-departments.sql` - Now inserts into `name` column with descriptions

### API Endpoints Fixed:
3. `app/api/lookup/departments/route.ts` - Returns data directly
4. `app/api/lookup/ranks/route.ts` - Returns data directly

### Frontend Fixed:
5. `components/requests/pest-control-form.tsx` - Handles both response formats

### Forms Enhanced with Custom Input:
6. `components/requests/meeting-form.tsx` - Added custom input toggles (location, meeting type, duration)
7. `components/requests/business-card-form.tsx` - Added custom input toggles (department, quantity, card type, urgency)

---

## What Works Now

✅ **Custom input toggles** added to all forms:
- Pest Request Form: Client, Department, Rank, Service Type
- Meeting Form: Location, Meeting Type, Duration  
- Business Card Form: Department, Quantity, Card Type, Urgency

✅ **Script 31** ready to populate 41 COCOBOD departments

✅ **Script 30** fixed to use correct column names

✅ **API responses** standardized and backwards compatible

---

## What Still Needs to Be Done

### **Step 1: Run Script 26 (Check if already done)**
Check your Supabase table structure. If pest_requests already has `is_from_non_staff` and `assigned_location_id` columns, skip this.

\`\`\`sql
-- In Supabase SQL Editor, run if not already done:
scripts/26-add-non-client-pest-request-fields.sql
\`\`\`

### **Step 2: Run Script 29 (URGENT - BLOCKS EVERYTHING)**
\`\`\`sql
-- In Supabase SQL Editor, run:
scripts/29-enhance-staff-pest-requests.sql
\`\`\`
This adds the `contact_person`, `department_id`, `rank_id`, `hod_name` columns.

### **Step 3: Run Script 30 (After Scripts 26 & 29)**
\`\`\`sql
-- In Supabase SQL Editor, run:
scripts/30-add-custom-input-fields.sql
\`\`\`
This adds custom input fields and updated view. **Will fail if 26 & 29 not run first!**

### **Step 4: Run Script 31 (Populate Data)**
\`\`\`sql
-- In Supabase SQL Editor, run:
scripts/31-populate-departments.sql
\`\`\`
This inserts 41 departments into the database.

### **Step 5: Test Form Submission**
1. Navigate to http://localhost:3000/dashboard/pest-requests/new
2. Fill out form (either using dropdowns OR custom input)
3. Verify submission works without errors
4. Check database to confirm data saved correctly

---

## Verification Queries

After running the scripts, verify with these queries:

### Check Departments
\`\`\`sql
SELECT id, name, description 
FROM departments 
ORDER BY name 
LIMIT 10;
\`\`\`

### Check Pest Requests Table Structure
\`\`\`sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'pest_requests' 
AND column_name IN ('contact_person', 'department_id', 'custom_department_name')
ORDER BY column_name;
\`\`\`

### Check Custom Input Data
\`\`\`sql
SELECT 
  request_number,
  client_id,
  custom_client_name,
  department_id,
  custom_department_name,
  rank_id,
  custom_rank_name
FROM pest_requests 
WHERE custom_client_name IS NOT NULL 
   OR custom_department_name IS NOT NULL 
   OR custom_rank_name IS NOT NULL;
\`\`\`

---

## Summary

**Fixed:**
- ✅ Script 31 column name issue (`name` vs `department_name`)
- ✅ Script 30 view column references (`d.name`, `r.name`)
- ✅ API response formats (direct arrays)
- ✅ Form lookup data handling (backwards compatible)
- ✅ Custom input toggles added to all forms

**Still Required:**
- ⚠️ Run Script 29 in Supabase (CRITICAL BLOCKER)
- ⚠️ Run Script 30 in Supabase (after Script 29)
- ⚠️ Run Script 31 in Supabase (populate departments)
- ⚠️ Test end-to-end form submission

---

**All fixes have been committed. Ready to execute database migrations!** 🚀
