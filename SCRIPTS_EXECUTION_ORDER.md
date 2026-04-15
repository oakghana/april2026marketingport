# 🚀 SQL Scripts Execution Order

## Required Scripts (Run in Supabase SQL Editor)

Execute these scripts **IN THIS EXACT ORDER** for the system to work properly:

---

### 1️⃣ **CRITICAL - Script 26: Non-Staff Pest Request Fields**
**File**: `scripts/26-add-non-client-pest-request-fields.sql`

**What it does**:
- Creates 10 new columns in `pest_requests` table
- Enables non-staff pest request functionality
- Adds columns: `requester_email`, `facility_type`, `number_of_rooms`, `custom_location_name`, `gps_latitude`, `gps_longitude`, `assigned_location_id`, `claimed_by`, `claimed_at`, `is_from_non_staff`

**Status**: 🚨 **BLOCKER** - Must run first before anything else works

---

### 2️⃣ **OPTIONAL - Script 27: Repopulate Clients**
**File**: `scripts/27-repopulate-clients-with-unique-contacts.sql`

**What it does**:
- Deletes all existing clients
- Inserts 199 clients from your list
- Each client has unique email (gmail/yahoo/company domains)
- Each client has unique Ghana mobile number

**Status**: ⚠️ Optional but recommended for data quality

---

### 3️⃣ **TEST DATA - Script 28: Sample Pest Requests and Estimates**
**File**: `scripts/28-create-sample-pest-requests-and-estimates.sql`

**What it does**:
- Inserts 2 sample pest requests into `pest_requests` table
- Inserts 2 corresponding estimates into `pest_control_estimates` table
- Provides realistic test data for marketing unit

**Sample 1 - Staff Request**:
\`\`\`
Request Number: PR-STAFF-[DATE]-001
Client: COCOBOD Head Office
Service: General Disinfestation
Priority: Medium
Estimate: GHS 1,850.00
Status: Pending approval
\`\`\`

**Sample 2 - Non-Staff Request**:
\`\`\`
Request Number: PR-NONSTAFF-[DATE]-001
Email: kwame.mensah@gmail.com
Service: Termite Control
Priority: High (Urgent)
Facility: Residential (8 rooms)
Location: Mensah Family Residence, East Legon
GPS: 5.6437, -0.1682
Estimate: GHS 4,500.00
Status: Pending claim & approval
\`\`\`

**Status**: ✅ Ready to run (requires Script 26 first)

---

## How to Execute

### Step 1: Open Supabase SQL Editor
1. Go to https://supabase.com/dashboard
2. Select project: `finalmarketingapp27oct25`
3. Click **SQL Editor** in left sidebar
4. Click **New Query**

### Step 2: Run Script 26 (REQUIRED)
1. Open file: `scripts/26-add-non-client-pest-request-fields.sql`
2. Copy entire contents
3. Paste into Supabase SQL Editor
4. Click **Run** (or press Ctrl+Enter)
5. Wait for success message
6. Verify columns created:
   \`\`\`sql
   SELECT column_name FROM information_schema.columns 
   WHERE table_name = 'pest_requests' 
   AND column_name IN ('assigned_location_id', 'claimed_by', 'is_from_non_staff');
   \`\`\`

### Step 3: Run Script 27 (OPTIONAL)
1. Open file: `scripts/27-repopulate-clients-with-unique-contacts.sql`
2. Copy entire contents
3. Paste into Supabase SQL Editor
4. Click **Run**
5. Verify: `SELECT COUNT(*) FROM clients;` should return 199

### Step 4: Run Script 28 (TEST DATA)
1. Open file: `scripts/28-create-sample-pest-requests-and-estimates.sql`
2. Copy entire contents
3. Paste into Supabase SQL Editor
4. Click **Run**
5. Look for success messages in output
6. Verify data created:
   \`\`\`sql
   -- Check staff request
   SELECT * FROM pest_requests WHERE request_number LIKE 'PR-STAFF-%';
   
   -- Check non-staff request
   SELECT * FROM pest_requests WHERE request_number LIKE 'PR-NONSTAFF-%';
   
   -- Check estimates
   SELECT * FROM pest_control_estimates WHERE estimate_number LIKE 'EST-%';
   \`\`\`

---

## After Running All Scripts

### What You Can Test:

**✅ Non-Staff User Workflow**:
1. Login as non-staff user
2. Create new pest request
3. Fill email, facility type, rooms, GPS
4. Submit successfully (no more column errors!)

**✅ Regional Marketing Workflow**:
1. Login as marketing-regional
2. See badge notification for unclaimed requests
3. View non-staff request: PR-NONSTAFF-[DATE]-001
4. Claim request for processing
5. Review estimate: EST-NONSTAFF-[DATE]-001
6. Approve estimate
7. Create invoice

**✅ Staff User Workflow**:
1. Login as staff user
2. View staff request: PR-STAFF-[DATE]-001
3. Review estimate: EST-STAFF-[DATE]-001
4. Approve and process

**✅ Head Office Marketing**:
1. View all requests (both staff and non-staff)
2. See claimed requests
3. Release claims if needed
4. Override approvals

---

## Verification Queries

After running all scripts, verify everything worked:

\`\`\`sql
-- 1. Check new columns exist
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'pest_requests' 
AND column_name IN (
  'requester_email', 'facility_type', 'number_of_rooms',
  'custom_location_name', 'gps_latitude', 'gps_longitude',
  'assigned_location_id', 'claimed_by', 'claimed_at', 'is_from_non_staff'
);
-- Should return 10 rows

-- 2. Check clients repopulated
SELECT COUNT(*) as total_clients FROM clients;
-- Should return 199

-- 3. Check sample requests created
SELECT 
  request_number,
  service_type,
  priority,
  is_from_non_staff,
  requester_email,
  custom_location_name
FROM pest_requests 
WHERE request_number LIKE 'PR-%' 
ORDER BY created_at DESC 
LIMIT 5;
-- Should show at least 2 test requests

-- 4. Check estimates created
SELECT 
  estimate_number,
  service_type,
  total_amount,
  status,
  valid_until
FROM pest_control_estimates 
WHERE estimate_number LIKE 'EST-%' 
ORDER BY created_at DESC 
LIMIT 5;
-- Should show at least 2 test estimates

-- 5. Check full workflow data
SELECT 
  pr.request_number,
  pr.service_type,
  pr.is_from_non_staff,
  pr.requester_email,
  c.name as client_name,
  pce.estimate_number,
  pce.total_amount
FROM pest_requests pr
LEFT JOIN clients c ON pr.client_id = c.id
LEFT JOIN pest_control_estimates pce ON pr.id = pce.request_id
WHERE pr.request_number LIKE 'PR-%'
ORDER BY pr.created_at DESC;
-- Should show complete request + estimate relationships
\`\`\`

---

## Troubleshooting

### If Script 26 Fails:
- Check if columns already exist: `\d pest_requests`
- If yes, script already ran successfully
- If error mentions FK constraints, verify `locations` and `user_profiles` tables exist

### If Script 27 Fails:
- Check if DELETE permission on clients table
- Verify no FK constraints blocking deletion
- Can skip this script and keep existing clients

### If Script 28 Fails:
- **Most common**: Script 26 not run yet (columns missing)
- Check if test users exist in `user_profiles`
- Check if test clients exist (COCOBOD Head Office)
- Check if locations exist (Greater Accra regional)
- Script uses dynamic lookups, so should work with your existing data

---

## Summary

| Script | Status | Purpose | Required? |
|--------|--------|---------|-----------|
| Script 26 | 🚨 BLOCKER | Create non-staff columns | ✅ YES |
| Script 27 | ⚠️ Optional | Fresh client data | 🤔 Recommended |
| Script 28 | ✅ Ready | Test pest requests | 🎯 For testing |

**Next Steps**:
1. ✅ Run Script 26 (fixes the column error)
2. ✅ Run Script 27 (optional - clean client data)
3. ✅ Run Script 28 (creates test requests for simulation)
4. 🎉 Test the application!

**After Running Scripts**:
- Non-staff pest requests will work
- You'll have 2 test requests with estimates to work with
- Marketing unit can practice approval workflows
- Can proceed to registration page development
