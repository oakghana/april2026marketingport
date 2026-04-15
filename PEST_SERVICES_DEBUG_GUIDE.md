# Pest Services Not Showing - Debugging Guide

## Issue
Pest services are not displaying in the view pages and PDFs.

## What Has Been Fixed

### 1. Logo Spacing in PDF ✅
Changed logo-to-company-name spacing from `10px` to `20px` for better visual separation.

**File:** `lib/pdf-templates.tsx` (Line 273)
\`\`\`html
<div style="margin-top: 20px;">
  <div class="company-name">QUALITY CONTROL COMPANY LIMITED</div>
</div>
\`\`\`

### 2. Added Debug Logging ✅
Added console logging to track service data flow in PDF generation.

**File:** `app/dashboard/pest-requests/[id]/page.tsx` (Lines 268-278)

## How Services Work

### Data Flow:
1. **API** (`app/api/pest-requests/[id]/route.ts`) fetches:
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

2. **View Page** displays services:
   \`\`\`typescript
   {request.services.map((service: any) => {
     const serviceName = service?.pest_services?.name || service?.custom_service_name
     return <li>{serviceName}</li>
   })}
   \`\`\`

3. **PDF Generator** receives `allServiceNames` array:
   \`\`\`typescript
   const serviceNames = request.services
     .map(service => service?.pest_services?.name || service?.custom_service_name)
     .filter(Boolean)
   \`\`\`

## Debugging Steps

### Step 1: Check Console Logs
After restart, when you view a pest request and generate PDF, check browser console for:
\`\`\`
[Pest PDF] Request services: [...]
[Pest PDF] Service: {...} Name: "..."
[Pest PDF] Service names extracted: [...]
\`\`\`

### Step 2: Verify Database Data
In Supabase SQL Editor, run:
\`\`\`sql
SELECT pr.id, pr.request_number,
       prs.id as service_link_id,
       prs.service_id,
       prs.custom_service_name,
       ps.name as service_name
FROM pest_requests pr
LEFT JOIN pest_request_services prs ON pr.id = prs.pest_request_id
LEFT JOIN pest_services ps ON prs.service_id = ps.id
WHERE pr.id = 'YOUR_REQUEST_ID_HERE'
ORDER BY prs.created_at;
\`\`\`

### Expected Results:
- `service_name` should have values like "Insect Control", "Rodent Control", etc.
- OR `custom_service_name` should have custom service names
- Each row = one service for the request

### Step 3: Check Request Creation
When creating a new pest request, verify services are saved:
1. Create pest request with 2-3 services selected
2. Check console for service submission
3. Check database immediately after creation

## Possible Causes

### Cause 1: Services Not Being Saved
- Form submits but doesn't save to `pest_request_services` table
- **Solution:** Check `app/api/pest-requests/route.ts` POST handler

### Cause 2: Services Not Being Fetched
- API doesn't include services in query
- **Solution:** Already fixed - API fetches services correctly

### Cause 3: Null/Undefined Service Names
- Service exists in database but `pest_services.name` is null
- **Solution:** Check `pest_services` table for actual service names

### Cause 4: Wrong Request ID
- Viewing wrong request or test data doesn't have services
- **Solution:** Create new request with services and test with that

## Testing Checklist

- [ ] Restart dev server
- [ ] Create NEW pest request with 2-3 services
- [ ] View the request detail page
- [ ] Verify services shown in "Requested Services" section
- [ ] Check browser console for `[Pest PDF]` logs
- [ ] Generate PDF
- [ ] Verify services appear under "TYPE OF SERVICE REQUIRED"
- [ ] Verify logo has proper spacing from company name

## Quick Test
\`\`\`sql
-- Check if any requests have services
SELECT pr.request_number, COUNT(prs.id) as service_count
FROM pest_requests pr
LEFT JOIN pest_request_services prs ON pr.id = prs.pest_request_id
GROUP BY pr.id, pr.request_number
HAVING COUNT(prs.id) > 0
ORDER BY pr.created_at DESC
LIMIT 10;
\`\`\`

If this returns 0 rows, NO requests have services saved!

---

**Next Steps:**
1. Restart dev server
2. Check console logs when viewing a request
3. Report what you see in the console
