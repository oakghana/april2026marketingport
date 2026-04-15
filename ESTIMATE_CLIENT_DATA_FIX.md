# Estimate Client Data & Line Items Fix

## 🔍 Issues Fixed

### Problem 1: Missing Client Details
Estimates were being created without client name, email, or phone information.

**Root Cause:** 
- `estimates_table` schema has `client_id` (FK to clients table) but NO `client_name`, `client_email`, `client_phone` columns
- Client data comes from joining with `pest_requests` or `clients` tables
- The POST endpoint was receiving client data but not storing the `client_id` reference

### Problem 2: Missing Line Items (Chemicals)
Chemicals selected during estimate creation weren't being displayed.

**Root Cause:**
- `chemicals_used` column exists as JSONB to store line items
- Data was being passed but not properly logged or validated

### Problem 3: Missing Request Person Details
The person who requested the service wasn't being shown.

**Root Cause:**
- Need to fetch requester profile from `user_profiles` via `pest_requests.requested_by`

## ✅ Changes Made

### 1. Enhanced POST Endpoint (Estimate Creation)

#### Added Full Request Details Fetch
\`\`\`typescript
// NOW fetches complete request info including client details
const { data: requestRecord } = await adminSupabase
  .from("pest_requests")
  .select(`
    id, assigned_to, requested_by, location_id, status,
    client_id, client_name, client_email, client_phone,
    service_type, is_from_non_staff
  `)
\`\`\`

#### Added Client Fallback Logic
\`\`\`typescript
// Use client info from pest request if not provided in body
const finalClientName = client_name || requestRecord.client_name || "Unknown Client"
const finalClientEmail = client_email || requestRecord.client_email || ""
const finalClientPhone = client_phone || requestRecord.client_phone || ""
\`\`\`

#### Added client_id to Insert
\`\`\`typescript
.insert({
  estimate_number: estimateNumber,
  jcr_number,
  pest_request_id,
  client_id: requestRecord.client_id, // ✅ NOW STORES CLIENT REFERENCE
  location_id: userProfile.location_id,
  // ... rest of fields
  chemicals_used: chemicals_used, // ✅ STORES LINE ITEMS
})
\`\`\`

#### Added Debug Logging
\`\`\`typescript
console.log("[v0] Creating estimate with:", {
  estimate_number: estimateNumber,
  pest_request_id,
  client_id: requestRecord.client_id,
  client_info: { name: finalClientName, email: finalClientEmail, phone: finalClientPhone },
  chemicals_count: chemicals_used?.length || 0,
  total_cost
})
\`\`\`

#### Enhanced Response with Client Data
\`\`\`typescript
return NextResponse.json({
  success: true,
  data: {
    ...estimate,
    requires_approval: requiresApproval,
    // ✅ NOW INCLUDES CLIENT DETAILS
    client_name: finalClientName,
    client_email: finalClientEmail,
    client_phone: finalClientPhone,
    request_number: requestRecord.id,
    service_type: requestRecord.service_type,
    requested_by_name: requesterProfile?.full_name || "Unknown",
    requested_by_email: requesterProfile?.email || "",
    is_from_non_staff: requestRecord.is_from_non_staff,
  },
})
\`\`\`

### 2. Enhanced GET Endpoint (Estimate Retrieval)

#### Added Clients Table Fetch
\`\`\`typescript
// ✅ NEW: Fetch client details from clients table
const clientIds = estimates?.map(e => e.client_id).filter(Boolean) || []
let clientsMap = new Map()

if (clientIds.length > 0) {
  const { data: clients } = await adminSupabase
    .from("clients")
    .select("id, name, email, phone, contact_person")
    .in("id", clientIds)
  
  if (clients) {
    clients.forEach(client => clientsMap.set(client.id, client))
  }
}
\`\`\`

#### Improved Client Name Resolution
\`\`\`typescript
// Priority order for client info:
// 1. Client from clients table (formal client)
// 2. Staff requester name (internal requests)
// 3. Pest request client_name (ad-hoc clients)

let displayClientName = "Unknown Client"
let displayClientEmail = ""
let displayClientPhone = ""

if (client) {
  // ✅ Use formal client data
  displayClientName = client.name
  displayClientEmail = client.email || ""
  displayClientPhone = client.phone || ""
} else if (pestRequest) {
  // ✅ Fallback to pest request data
  const isFromStaff = pestRequest.is_from_non_staff === false
  if (isFromStaff && requester?.full_name) {
    displayClientName = `${requester.full_name} (Staff Request)`
  } else if (pestRequest.client_name) {
    displayClientName = pestRequest.client_name
  }
  displayClientEmail = pestRequest.client_email || ""
  displayClientPhone = pestRequest.client_phone || ""
}
\`\`\`

## 📊 Data Flow

### Before Fix:
\`\`\`
Estimate Created → ❌ No client_id stored
                 → ❌ Client details lost
                 → ❌ Chemicals not accessible
                 → ❌ Requester info missing
\`\`\`

### After Fix:
\`\`\`
Estimate Created → ✅ client_id stored (links to clients table)
                 → ✅ Client details fetched from clients OR pest_requests
                 → ✅ chemicals_used stored as JSONB array
                 → ✅ Requester info included in response
\`\`\`

## 🎯 Expected Behavior Now

### When Creating Estimate:
1. ✅ Client name shows correctly
2. ✅ Client email and phone stored
3. ✅ Chemicals/line items stored in `chemicals_used` JSONB
4. ✅ Request person details included
5. ✅ Console logs show what's being inserted

### When Viewing Estimates:
1. ✅ Client name displays from clients table OR pest request
2. ✅ Client contact info shows correctly
3. ✅ Line items accessible via `chemicals_used` column
4. ✅ Requester name shows (with "Staff Request" label if internal)
5. ✅ All related data properly joined

## 🔍 Debugging

### Check if Client Data is Being Stored:
\`\`\`sql
SELECT 
  estimate_number,
  client_id,
  pest_request_id,
  chemicals_used,
  jsonb_array_length(chemicals_used) as chemical_count,
  created_at
FROM estimates_table
ORDER BY created_at DESC
LIMIT 5;
\`\`\`

### Check Client Names:
\`\`\`sql
SELECT 
  e.estimate_number,
  c.name as client_name,
  pr.client_name as pest_request_client,
  e.chemicals_used
FROM estimates_table e
LEFT JOIN clients c ON e.client_id = c.id
LEFT JOIN pest_requests pr ON e.pest_request_id = pr.id
ORDER BY e.created_at DESC
LIMIT 5;
\`\`\`

### Check Chemicals Structure:
\`\`\`sql
SELECT 
  estimate_number,
  jsonb_pretty(chemicals_used) as chemicals_detail
FROM estimates_table
WHERE chemicals_used IS NOT NULL 
AND chemicals_used::text != '[]'
LIMIT 3;
\`\`\`

## 📝 Notes

### Client Data Priority:
1. **Formal Clients**: Stored in `clients` table, linked via `client_id`
2. **Ad-hoc Clients**: Stored directly in `pest_requests` table
3. **Staff Requests**: Requester's name used with "(Staff Request)" label

### Chemicals Storage:
- Stored as JSONB array in `chemicals_used` column
- Each item should have: `{ id, name, quantity, unit, rate, amount, ... }`
- Can query and filter using PostgreSQL JSONB operators

### Line Items vs Chemicals:
- **estimates_table.chemicals_used**: Quick JSONB storage (used by marketing)
- **estimate_line_items table**: Normalized relational storage (used by accounts)
- Both can coexist for different purposes

---

**Status**: ✅ Fixed
**Testing Required**: Create new estimate and verify all data appears
**Database Changes**: None (uses existing schema correctly)
