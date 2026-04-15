# Pest Services & PDF Fixes - November 1, 2025

## Issues Addressed

1. **Pest services not populating in view pages and PDFs**
2. **Logo spacing in PDF needs more space between logo and company name**

---

## Fixes Applied

### Fix 1: Increased Logo Spacing
**File:** `lib/pdf-templates.tsx` (Line 273)

**Changed:** `margin-top: 10px` → `margin-top: 20px`

**Before:**
\`\`\`html
<div style="margin-top: 10px;">
  <div class="company-name">QUALITY CONTROL COMPANY LIMITED</div>
</div>
\`\`\`

**After:**
\`\`\`html
<div style="margin-top: 20px;">
  <div class="company-name">QUALITY CONTROL COMPANY LIMITED</div>
</div>
\`\`\`

**Result:** More professional spacing between logo and company name.

---

### Fix 2: Added Debug Logging for Services
**File:** `app/dashboard/pest-requests/[id]/page.tsx` (Lines 268-278)

**Added comprehensive console logging:**
\`\`\`typescript
console.log("[Pest PDF] Request services:", request.services)

const serviceNames: string[] = Array.isArray(request.services)
  ? request.services
      .map((service: any) => {
        const name = service?.pest_services?.name || service?.custom_service_name || ""
        console.log("[Pest PDF] Service:", service, "Name:", name)
        return name
      })
      .filter(Boolean)
  : []

console.log("[Pest PDF] Service names extracted:", serviceNames)
\`\`\`

**Result:** Can now see exactly what services data looks like and why it might not be displaying.

---

## How to Debug Services Issue

### Step 1: Restart Dev Server
\`\`\`powershell
# Stop current server (Ctrl+C)
npm run dev
\`\`\`

### Step 2: View a Pest Request
1. Go to `/dashboard/pest-requests`
2. Click on any request
3. Open browser console (F12)
4. Look for these logs:
   \`\`\`
   [Pest PDF] Request services: [...]
   [Pest PDF] Service: {...} Name: "..."
   [Pest PDF] Service names extracted: [...]
   \`\`\`

### Step 3: Generate PDF
1. Click "Print" or "Download" button
2. Check if services appear in the PDF

### Step 4: Check Database
Run this in Supabase SQL Editor:
\`\`\`sql
-- Find requests with services
SELECT pr.request_number, 
       COUNT(prs.id) as service_count,
       STRING_AGG(COALESCE(ps.name, prs.custom_service_name), ', ') as services
FROM pest_requests pr
LEFT JOIN pest_request_services prs ON pr.id = prs.pest_request_id
LEFT JOIN pest_services ps ON prs.service_id = ps.id
GROUP BY pr.id, pr.request_number
HAVING COUNT(prs.id) > 0
ORDER BY pr.created_at DESC
LIMIT 10;
\`\`\`

**Expected:** Should show requests with their service counts and names.

---

## Architecture Review

### Services Are Stored in Join Table

**Tables:**
- `pest_requests` - Main request data
- `pest_services` - Lookup table of service types (Insect Control, Rodent Control, etc.)
- `pest_request_services` - **JOIN TABLE** linking requests to services

**Schema:**
\`\`\`sql
pest_request_services (
  id UUID PRIMARY KEY,
  pest_request_id UUID -> pest_requests.id,
  service_id UUID -> pest_services.id,
  custom_service_name TEXT,  -- For custom services not in lookup
  quantity INTEGER,
  notes TEXT,
  created_at TIMESTAMP
)
\`\`\`

### API Fetches Correctly ✅

**File:** `app/api/pest-requests/[id]/route.ts` (Line 35)

\`\`\`typescript
supabase.from("pest_request_services").select(`
  id,
  service_id,
  custom_service_name,
  quantity,
  notes,
  pest_services(id, name)
`).eq("pest_request_id", id)
\`\`\`

Returns array like:
\`\`\`json
[
  {
    "id": "abc123",
    "service_id": "service-uuid",
    "pest_services": { "name": "Insect Control" },
    "custom_service_name": null,
    "quantity": 1
  }
]
\`\`\`

### View Page Displays Correctly ✅

**File:** `app/dashboard/pest-requests/[id]/page.tsx` (Lines 493-520)

\`\`\`typescript
{Array.isArray(request.services) && request.services.length > 0 && (
  <ul>
    {request.services.map((service: any) => {
      const serviceName = service?.pest_services?.name || service?.custom_service_name
      return <li key={service.id}>{serviceName}</li>
    })}
  </ul>
)}
\`\`\`

### PDF Generation Uses allServiceNames ✅

**File:** `lib/pdf-templates.tsx` (Lines 63-64)

\`\`\`typescript
if (data.allServiceNames && data.allServiceNames.length > 0) {
  servicesList = data.allServiceNames
}
\`\`\`

---

## Possible Root Causes

### Scenario A: No Services in Database
- Pest requests created but services not saved to `pest_request_services` table
- **Check:** Query database as shown above
- **Fix:** Debug pest request creation API

### Scenario B: Services Exist But Names Are Null
- `pest_services` table missing service names
- OR custom services with empty `custom_service_name`
- **Check:** `SELECT * FROM pest_services`
- **Fix:** Populate pest_services table or fix form validation

### Scenario C: API Not Returning Services
- Services exist but API query has issue
- **Check:** Browser network tab, look at API response
- **Fix:** Already verified API query is correct

### Scenario D: Testing Old Data
- Viewing requests created before services were implemented
- **Check:** Create NEW request with services
- **Test:** With brand new request

---

## Testing Plan

### Test 1: Create New Request
1. Go to `/dashboard/pest-requests/new`
2. Fill in all fields
3. Select 2-3 services (e.g., Insect Control, Rodent Control)
4. Submit
5. Note the request ID

### Test 2: View Request
1. Go to the request you just created
2. Check if services appear in "Requested Services" section
3. Open console - check for `[Pest PDF]` logs

### Test 3: Generate PDF
1. Click "Print" or "Download"
2. Verify services appear under "TYPE OF SERVICE REQUIRED"
3. Verify logo spacing looks good

### Test 4: Database Verification
\`\`\`sql
SELECT * FROM pest_request_services 
WHERE pest_request_id = 'YOUR_NEW_REQUEST_ID'
\`\`\`

Should return rows with service_id or custom_service_name populated.

---

## Files Modified

1. **lib/pdf-templates.tsx** - Increased logo spacing from 10px to 20px
2. **app/dashboard/pest-requests/[id]/page.tsx** - Added debug logging for services

---

## Next Steps

1. **Restart dev server** - Required for changes to take effect
2. **Open browser console** - To see debug logs
3. **Create new pest request** - With services selected
4. **View the request** - Check console logs
5. **Generate PDF** - Verify services display
6. **Report findings** - Share console output if services still don't show

---

## Console Output to Look For

### If Services Are Working:
\`\`\`
[Pest PDF] Request services: Array(3)
[Pest PDF] Service: {id: "abc", pest_services: {name: "Insect Control"}} Name: "Insect Control"
[Pest PDF] Service: {id: "def", pest_services: {name: "Rodent Control"}} Name: "Rodent Control"
[Pest PDF] Service names extracted: ["Insect Control", "Rodent Control"]
\`\`\`

### If Services Are NOT Working:
\`\`\`
[Pest PDF] Request services: []
[Pest PDF] Service names extracted: []
\`\`\`
OR
\`\`\`
[Pest PDF] Request services: Array(3)
[Pest PDF] Service: {id: "abc", pest_services: null} Name: ""
[Pest PDF] Service names extracted: []
\`\`\`

The console output will tell us exactly where the problem is!
