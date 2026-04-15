# URGENT: Run These SQL Scripts NOW

## Execute in Supabase SQL Editor (in this exact order):

### 1. ADD-HOD-APPROVAL-COLUMNS.sql ✅ CRITICAL
Adds HOD approval columns to pest_requests, meeting_requests, card_requests
- hod_approved, hod_approval_date, hod_comments

### 2. ADD-ALL-MISSING-PEST-REQUEST-COLUMNS.sql ✅ CRITICAL
Adds ALL missing columns to pest_requests table:
- contact_person
- custom_client_name
- custom_department_name
- custom_rank_name
- hod_name
- requester_email
- facility_type
- number_of_rooms
- custom_location_name
- gps_latitude
- gps_longitude
- requested_date
- requested_service_date

---

## ✅ Code Fixes Applied (No Action Needed)

1. **Department dropdown** - Fixed to use `dept.name` instead of `dept.department_name`
2. **Rank dropdown** - Fixed to use `rank.name` instead of `rank.rank_name`
3. **Ranks API response** - Fixed to unwrap `{ranks: [...]}` format
4. **HOD dropdown** - Already correct, uses `hod.name` and `hod.department_name`

---

## ❌ DO NOT RUN
- ~~CREATE-PEST-CONTROL-ESTIMATES-VIEW.sql~~ - Not needed, table already exists
- ~~ADD-PEST-REQUEST-CONTACT-PERSON.sql~~ - Replaced by comprehensive script above

---

## After Running Scripts

1. **Stop the dev server** (Ctrl+C in terminal)
2. **Restart**: `npm run dev`
3. **Refresh browser** (Ctrl+R)
4. **Test pest request form**:
   - Department dropdown should populate
   - Rank dropdown should populate
   - HOD dropdown should populate after selecting department
   - All custom fields should save correctly

---

## Current Errors Fixed
- ✅ "Could not find the 'requested_service_date' column" → Script #2
- ✅ "Could not find the 'custom_client_name' column" → Script #2
- ✅ "Could not find the 'contact_person' column" → Script #2
- ✅ "Departments not showing" → Code fixed
- ✅ "Ranks not showing" → Code fixed
- ✅ "column pest_requests.hod_approved does not exist" → Script #1

All ready! Run the 2 scripts, restart dev server, and test! 🚀
