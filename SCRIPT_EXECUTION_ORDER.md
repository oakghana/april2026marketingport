# 🚨 SCRIPT EXECUTION QUICK REFERENCE 🚨

## Current Error You're Seeing:
\`\`\`
ERROR: column pr.department_id does not exist
ERROR: column pr.assigned_location_id does not exist
\`\`\`

## Why This Happens:
Script 30 tries to create a view that uses columns from Scripts 26 and 29, but those scripts haven't been run yet!

---

## ✅ CORRECT EXECUTION ORDER:

### 1️⃣ **Script 26** (May already be done - check first!)
\`\`\`sql
scripts/26-add-non-client-pest-request-fields.sql
\`\`\`
**Adds:** `assigned_location_id`, `is_from_non_staff`, `facility_type`, etc.

**Check if already done:**
\`\`\`sql
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'pest_requests' 
AND column_name = 'assigned_location_id';
\`\`\`
If it returns a row, Script 26 is done. Skip to Step 2.

---

### 2️⃣ **Script 29** (MUST RUN - Not done yet!)
\`\`\`sql
scripts/29-enhance-staff-pest-requests.sql
\`\`\`
**Adds:** `department_id`, `rank_id`, `contact_person`, `hod_name`, `requested_service_date`

**This is causing your "contact_person" error!**

---

### 3️⃣ **Script 30** (Run AFTER 26 & 29!)
\`\`\`sql
scripts/30-add-custom-input-fields.sql
\`\`\`
**Adds:** `custom_client_name`, `custom_department_name`, `custom_rank_name`

**Creates view that needs columns from Scripts 26 & 29!**

---

### 4️⃣ **Script 31** (Populate data - can run anytime)
\`\`\`sql
scripts/31-populate-departments.sql
\`\`\`
**Adds:** 41 COCOBOD departments to database

---

## 🎯 Your Action Plan:

1. **Check if Script 26 was run** (see query above)
   - If YES: Go to step 2
   - If NO: Run Script 26 first

2. **Run Script 29** ← START HERE if Script 26 already done
   - This fixes the `contact_person` error
   - Adds all staff form fields

3. **Run Script 30**
   - Now it will work because dependencies exist
   - Adds custom input capability

4. **Run Script 31**
   - Populates 41 departments
   - Dropdowns will now have data

5. **Test the form** at http://localhost:3000/dashboard/pest-requests/new

---

## 📋 Quick Verification After Each Script:

**After Script 26:**
\`\`\`sql
SELECT is_from_non_staff, assigned_location_id 
FROM pest_requests LIMIT 1;
\`\`\`

**After Script 29:**
\`\`\`sql
SELECT department_id, contact_person, rank_id 
FROM pest_requests LIMIT 1;
\`\`\`

**After Script 30:**
\`\`\`sql
SELECT custom_client_name, custom_department_name 
FROM pest_requests LIMIT 1;
\`\`\`

**After Script 31:**
\`\`\`sql
SELECT COUNT(*) FROM departments;
-- Should return 41 or more
\`\`\`

---

## ⚠️ Common Errors and Solutions:

### Error: `column pr.department_id does not exist`
**Solution:** Run Script 29 first, then retry Script 30

### Error: `column pr.assigned_location_id does not exist`
**Solution:** Run Script 26 first, then retry Script 30

### Error: `column "contact_person" does not exist`
**Solution:** Run Script 29 - it adds this column

### Error: `column "department_name" does not exist`
**Solution:** This is fixed now - Script 31 uses `name` column

---

## 🎉 When Everything is Done:

✅ Form will submit without errors
✅ Dropdowns will be populated with data
✅ "Enter custom" toggle will work on all fields
✅ Both staff and non-staff users can submit requests

---

**Last Updated:** October 29, 2025
**Status:** All scripts fixed and ready to run in order!
