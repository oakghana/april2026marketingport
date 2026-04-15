# Custom Dropdown Input Feature - Complete Guide

## Overview
All dropdown fields in the staff pest request form now support **custom manual input**. Users can toggle between selecting from the dropdown list or entering their own custom value.

---

## What Changed

### ✅ Forms Updated
**File:** `components/requests/pest-control-form.tsx`

All these dropdowns now have custom input capability:
1. **Client** - Can select from list OR enter custom client name
2. **Department** - Can select from list OR enter custom department name
3. **Rank/Designation** - Can select from list OR enter custom rank name
4. **Service Type** - Can select from list OR enter custom service type

### ✅ Database Schema Updated
**File:** `scripts/30-add-custom-input-fields.sql`

New columns added to `pest_requests` table:
- `custom_client_name` - Stores manually entered client names
- `custom_department_name` - Stores manually entered department names
- `custom_rank_name` - Stores manually entered rank names

### ✅ API Updated
**File:** `app/api/pest-requests/route.ts`

POST endpoint now accepts:
- `custom_client_name` (alternative to `client_id`)
- `custom_department_name` (alternative to `department_id`)
- `custom_rank_name` (alternative to `rank_id`)

---

## How It Works

### User Experience

#### Before (Old Behavior)
- Dropdowns only showed available options
- If desired option wasn't in list, user was stuck
- Had to contact admin to add new entries
- Workflow was blocked

#### After (New Behavior)
1. User sees dropdown with available options
2. If option not found, clicks **"Enter custom"** button
3. Dropdown changes to text input field
4. User types their custom value
5. Can click **"Select from list"** to go back to dropdown
6. Form submits with either selected ID or custom text

### Visual Design

Each dropdown now has:
\`\`\`
┌─────────────────────────────────────────────┐
│ Field Label *              [Enter custom]   │ ← Toggle button
├─────────────────────────────────────────────┤
│ [Dropdown or Text Input]                    │
├─────────────────────────────────────────────┤
│ Helper text explaining current mode         │
└─────────────────────────────────────────────┘
\`\`\`

**Toggle States:**
- **Dropdown Mode**: Shows "Enter custom" button → displays dropdown with available options
- **Custom Mode**: Shows "Select from list" button → displays text input field

---

## Database Storage Logic

### When User Selects from Dropdown:
\`\`\`javascript
// Data stored
{
  client_id: 123,              // FK to clients table
  custom_client_name: null     // Empty
}
\`\`\`

### When User Enters Custom Value:
\`\`\`javascript
// Data stored
{
  client_id: null,             // Empty
  custom_client_name: "New Client Corp"  // User input
}
\`\`\`

### Display Logic (in Views/Reports):
The view `vw_pest_requests_detailed` includes smart columns:
- `display_client_name` = COALESCE(clients.name, custom_client_name)
- `display_department_name` = COALESCE(departments.department_name, custom_department_name)
- `display_rank_name` = COALESCE(ranks.rank_name, custom_rank_name)

This means reports automatically show the correct value whether it came from dropdown or custom input.

---

## Validation Rules

### Updated Trigger: `trg_validate_staff_pest_request`

**Client Validation:**
\`\`\`sql
-- EITHER client_id OR custom_client_name must be provided
IF client_id IS NULL AND (custom_client_name IS NULL OR custom_client_name = '') THEN
  RAISE EXCEPTION 'Either client_id or custom_client_name is required';
END IF;
\`\`\`

**Department Validation:**
\`\`\`sql
-- EITHER department_id OR custom_department_name must be provided
IF department_id IS NULL AND (custom_department_name IS NULL OR custom_department_name = '') THEN
  RAISE EXCEPTION 'Either department_id or custom_department_name is required';
END IF;
\`\`\`

**Rank Validation:**
\`\`\`sql
-- EITHER rank_id OR custom_rank_name must be provided
IF rank_id IS NULL AND (custom_rank_name IS NULL OR custom_rank_name = '') THEN
  RAISE EXCEPTION 'Either rank_id or custom_rank_name is required';
END IF;
\`\`\`

---

## Implementation Steps

### Step 1: Run Database Migration
Execute in Supabase SQL Editor:
\`\`\`bash
scripts/30-add-custom-input-fields.sql
\`\`\`

This will:
- Add 3 new columns to pest_requests table
- Update validation trigger
- Recreate detailed view with display columns
- Create helper function for display info
- Create indexes for custom fields

### Step 2: Verify Changes
Check the form at: `http://localhost:3000/dashboard/pest-requests/new`

**Test Checklist:**
- [ ] Client field shows "Enter custom" button
- [ ] Clicking it toggles to text input
- [ ] Department field has toggle functionality
- [ ] Rank field has toggle functionality
- [ ] Service Type field has toggle functionality
- [ ] Helper text updates based on mode
- [ ] Can switch between modes without losing data

### Step 3: Test Submission

**Test Case 1: All Dropdown Selections**
1. Select client from dropdown: "COCOBOD"
2. Select department from dropdown: "Marketing"
3. Select rank from dropdown: "Senior Officer"
4. Submit form
5. Verify in database:
   \`\`\`sql
   SELECT client_id, custom_client_name, 
          department_id, custom_department_name,
          rank_id, custom_rank_name
   FROM pest_requests 
   ORDER BY created_at DESC LIMIT 1;
   \`\`\`
   Expected: IDs populated, custom fields NULL

**Test Case 2: All Custom Inputs**
1. Click "Enter custom" for Client → Enter "ABC Corporation"
2. Click "Enter custom" for Department → Enter "Logistics"
3. Click "Enter custom" for Rank → Enter "Chief Engineer"
4. Submit form
5. Verify in database:
   \`\`\`sql
   SELECT client_id, custom_client_name, 
          department_id, custom_department_name,
          rank_id, custom_rank_name
   FROM pest_requests 
   ORDER BY created_at DESC LIMIT 1;
   \`\`\`
   Expected: IDs NULL, custom fields populated

**Test Case 3: Mixed (Some Dropdown, Some Custom)**
1. Select client from dropdown: "COCOBOD"
2. Click "Enter custom" for Department → Enter "Special Projects"
3. Select rank from dropdown: "Officer"
4. Submit form
5. Verify in database shows mix of IDs and custom values

### Step 4: Test Display in Reports

Query the detailed view:
\`\`\`sql
SELECT 
  request_number,
  display_client_name,
  display_department_name,
  display_rank_name
FROM vw_pest_requests_detailed
ORDER BY created_at DESC
LIMIT 5;
\`\`\`

Expected: All requests show proper names regardless of whether they used dropdown or custom input.

---

## Benefits

### 1. **No More Blocked Workflows**
Users can proceed even when their exact option isn't in the dropdown.

### 2. **Discover New Requirements**
Admins can see what custom values users are entering and decide whether to add them to master lists.

### 3. **Data Quality**
- Dropdown selections are validated against master data
- Custom entries are indexed and searchable
- Both types appear correctly in reports

### 4. **User Flexibility**
- New clients? Enter custom name
- New department? Enter custom name
- Unusual rank? Enter custom name
- Special service? Enter custom type

### 5. **Admin Control**
Admins can later:
- Review custom entries
- Create proper master records
- Update historical data to reference master records if needed

---

## FAQ

### Q: What if the dropdown has no options at all?
**A:** Users will see "No [items] available" in the dropdown and can immediately click "Enter custom" to proceed.

### Q: Can users enter anything in custom fields?
**A:** Yes, text input allows any valid text. Consider adding client-side validation for special characters if needed.

### Q: Will old requests break?
**A:** No. Old requests with only `client_id`, `department_id`, `rank_id` continue to work normally. The `COALESCE` in views handles both cases.

### Q: How do we find all custom entries?
**A:**
\`\`\`sql
-- Find all custom clients
SELECT DISTINCT custom_client_name 
FROM pest_requests 
WHERE custom_client_name IS NOT NULL
ORDER BY custom_client_name;

-- Find all custom departments
SELECT DISTINCT custom_department_name 
FROM pest_requests 
WHERE custom_department_name IS NOT NULL
ORDER BY custom_department_name;

-- Find all custom ranks
SELECT DISTINCT custom_rank_name 
FROM pest_requests 
WHERE custom_rank_name IS NOT NULL
ORDER BY custom_rank_name;
\`\`\`

### Q: Can we migrate custom entries to master tables?
**A:** Yes! Example for clients:
\`\`\`sql
-- 1. Create client from custom entry
INSERT INTO clients (name, created_at)
VALUES ('ABC Corporation', NOW())
RETURNING id;  -- Let's say it returns ID 456

-- 2. Update pest request to use new client
UPDATE pest_requests
SET client_id = 456,
    custom_client_name = NULL
WHERE custom_client_name = 'ABC Corporation';
\`\`\`

### Q: Does this affect performance?
**A:** Minimal impact. Indexes are created on custom fields, and the view uses COALESCE which is very fast.

### Q: What about exports and reports?
**A:** All exports should use the `vw_pest_requests_detailed` view and the `display_*` columns. This ensures consistent display regardless of data source.

---

## Code Reference

### Form State Management
\`\`\`typescript
// Toggle state for each dropdown
const [useCustomClient, setUseCustomClient] = useState(false)
const [useCustomDepartment, setUseCustomDepartment] = useState(false)
const [useCustomRank, setUseCustomRank] = useState(false)
const [useCustomService, setUseCustomService] = useState(false)

// Custom value storage
const [customClientName, setCustomClientName] = useState("")
const [customDepartmentName, setCustomDepartmentName] = useState("")
const [customRankName, setCustomRankName] = useState("")
const [customServiceType, setCustomServiceType] = useState("")
\`\`\`

### Toggle Button Pattern
\`\`\`tsx
<button
  type="button"
  onClick={() => setUseCustomClient(!useCustomClient)}
  className="text-xs text-blue-600 hover:underline"
>
  {useCustomClient ? "Select from list" : "Enter custom"}
</button>
\`\`\`

### Conditional Rendering
\`\`\`tsx
{useCustomClient ? (
  <Input
    value={customClientName}
    onChange={(e) => setCustomClientName(e.target.value)}
    required
  />
) : (
  <Select value={clientId} onValueChange={setClientId} required={!useCustomClient}>
    {/* Options */}
  </Select>
)}
\`\`\`

### Form Submission
\`\`\`typescript
// For staff users
if (!isNonStaff) {
  if (useCustomClient) {
    requestData.custom_client_name = customClientName
  } else {
    requestData.client_id = Number.parseInt(clientId)
  }
  // ... same for department and rank
}
\`\`\`

---

## Troubleshooting

### Issue: Toggle button doesn't work
**Solution:** Check browser console for errors. Ensure state variables are properly initialized.

### Issue: Custom value not saving
**Solution:** 
1. Check database migration ran successfully
2. Verify API endpoint logs for errors
3. Check browser network tab for request payload

### Issue: Display shows NULL instead of custom value
**Solution:** Ensure you're using `display_*` columns from `vw_pest_requests_detailed` view, not direct table columns.

### Issue: Validation error on submit
**Solution:** Check that EITHER the ID field OR the custom field has a value. Both cannot be empty.

---

## Next Steps

### Optional Enhancements

1. **Auto-create Master Records**
   - When user enters custom value, automatically create master record
   - Requires admin approval queue

2. **Suggestions**
   - Show previously used custom values as suggestions
   - Implement autocomplete on custom inputs

3. **Duplicate Detection**
   - Warn users if custom value is similar to existing option
   - Example: Custom "Marketting" when "Marketing" exists

4. **Batch Migration Tool**
   - Admin panel to review all custom entries
   - Bulk convert to master records

5. **Analytics Dashboard**
   - Show most common custom entries
   - Identify gaps in master data

---

## Summary

✅ **All dropdowns now support custom input**
✅ **Database schema updated with 3 new columns**
✅ **API accepts both dropdown IDs and custom text**
✅ **Validation allows either source**
✅ **Reports display correctly from both sources**
✅ **User workflow never blocked by missing options**

**Migration Required:** Run `scripts/30-add-custom-input-fields.sql`

**Ready for Production!** 🚀

---

**Last Updated:** October 29, 2025  
**Feature:** Custom Dropdown Input  
**Files Modified:** 3 files  
**Database Changes:** 1 migration script
