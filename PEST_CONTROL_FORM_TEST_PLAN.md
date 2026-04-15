# 🧪 Pest Control Form - Comprehensive Test Plan

## 📋 Overview

This document provides detailed test cases for the redesigned Pest Control Request form with multi-service selection capability.

**Test Environment:**
- URL: http://localhost:3000/dashboard/pest-requests/new
- Dev Server: Running on port 3000
- Database: Supabase (after running Scripts 33 & 34)

---

## ✅ Prerequisites

Before testing, ensure:
- [ ] Script 34 executed in Supabase (adds columns & creates pest_request_services table)
- [ ] Script 33 executed in Supabase (populates 45 ranks)
- [ ] Dev server running (`npm run dev`)
- [ ] Logged in as staff user (for full form access)

**Verify Prerequisites:**
\`\`\`sql
-- Check columns exist
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'pest_requests' 
AND column_name IN ('contact_person', 'department_id', 'rank_id');
-- Should return 3 rows

-- Check junction table exists
SELECT COUNT(*) FROM pest_request_services;
-- Should return 0 (table exists but empty)

-- Check ranks populated
SELECT COUNT(*) FROM ranks;
-- Should return 45
\`\`\`

---

## 🎯 Test Cases

### Test Suite 1: Multi-Select Service Selection ✅

#### TC1.1: Select Single Service via Checkbox
**Steps:**
1. Navigate to form: http://localhost:3000/dashboard/pest-requests/new
2. Scroll to "Available Pest Control Services" section
3. Click checkbox next to any service (e.g., "Cockroach Control")
4. Observe service counter

**Expected Results:**
- ✅ Checkbox becomes checked with primary color highlight
- ✅ Card shows primary border and background tint
- ✅ "✓ Selected" text appears below service name
- ✅ Service counter shows "1 / 20 selected"
- ✅ Service appears in "Selected Services Configuration" section below
- ✅ Service has numbered badge (1)

**Validation:**
- Counter badge color: primary (not gray)
- Configuration section visible
- Quantity defaults to 1

---

#### TC1.2: Select Multiple Services (5-10)
**Steps:**
1. Click checkboxes for 7 different services
2. Observe each selection
3. Check counter updates

**Expected Results:**
- ✅ All 7 services show as selected (checkmark, border, background)
- ✅ Counter shows "7 / 20 selected"
- ✅ Configuration section shows all 7 services with badges (1-7)
- ✅ Each service has quantity input (default: 1) and notes textarea

**Test Data:**
- Cockroach Control
- Rat Control
- Termite Control
- Bedbug Control
- Mosquito Control
- Ant Control
- Spider Control

---

#### TC1.3: Deselect Service
**Steps:**
1. With 7 services selected, uncheck one service (e.g., Spider Control)
2. Observe changes

**Expected Results:**
- ✅ Checkbox becomes unchecked
- ✅ Card loses highlight and border
- ✅ "✓ Selected" text disappears
- ✅ Counter updates to "6 / 20 selected"
- ✅ Service removed from configuration section
- ✅ Remaining services renumbered (1-6)

---

#### TC1.4: Select Maximum Services (20)
**Steps:**
1. Click checkboxes for 20 different services
2. Try to click 21st service

**Expected Results:**
- ✅ Counter shows "20 / 20 selected" in RED background
- ✅ Cannot select more services (checkbox remains unchecked)
- ✅ Toast notification: "Maximum Reached - You can add up to 20 services per request"
- ✅ All 20 services show in configuration section

---

#### TC1.5: Select All Then Clear
**Steps:**
1. Select 5 services
2. Uncheck all 5 services one by one
3. Observe counter

**Expected Results:**
- ✅ After clearing all: Counter shows "0 / 20 selected" in GRAY
- ✅ Configuration section disappears
- ✅ All checkboxes unchecked

---

### Test Suite 2: Custom Service Addition ⭐

#### TC2.1: Add Single Custom Service
**Steps:**
1. Below checkbox grid, locate amber-bordered "Can't find your service?" section
2. Click "Add Custom Service" button
3. Input field appears
4. Enter: "Snake Removal"
5. Click "Add" button (or press Enter)

**Expected Results:**
- ✅ Toast notification: "Custom Service Added - 'Snake Removal' has been added to your request"
- ✅ Counter increments to "1 / 20 selected"
- ✅ Custom service appears in configuration section
- ✅ Service shows "Custom" or amber badge indicator
- ✅ Input field clears and collapses
- ✅ Has quantity (default: 1) and notes inputs

---

#### TC2.2: Add Custom Service with Empty Name
**Steps:**
1. Click "Add Custom Service"
2. Leave input empty or enter only spaces
3. Click "Add"

**Expected Results:**
- ✅ Toast notification (destructive): "Service Name Required - Please enter a service name"
- ✅ Custom service NOT added
- ✅ Counter remains unchanged

---

#### TC2.3: Add Multiple Custom Services
**Steps:**
1. Add custom service: "Scorpion Control"
2. Add custom service: "Wasp Nest Removal"
3. Add custom service: "Flea Treatment"

**Expected Results:**
- ✅ All 3 custom services appear in configuration section
- ✅ Counter shows "3 / 20 selected"
- ✅ Each has unique ID and can be configured independently

---

#### TC2.4: Mix Standard and Custom Services
**Steps:**
1. Select 3 standard services via checkboxes
2. Add 2 custom services
3. Observe counter

**Expected Results:**
- ✅ Counter shows "5 / 20 selected"
- ✅ Configuration section shows all 5 services
- ✅ Visual distinction between standard (green?) and custom (amber?)
- ✅ All services can be configured (quantity, notes)

---

#### TC2.5: Custom Service Respects 20 Limit
**Steps:**
1. Select 20 standard services
2. Try to add custom service

**Expected Results:**
- ✅ Toast notification: "Maximum Reached - You can add up to 20 services per request"
- ✅ Custom service NOT added
- ✅ Counter remains "20 / 20 selected"

---

### Test Suite 3: Service Configuration 🔧

#### TC3.1: Update Service Quantity
**Steps:**
1. Select service "Cockroach Control"
2. In configuration section, click "+" button 5 times
3. Observe quantity field

**Expected Results:**
- ✅ Quantity increases to 6
- ✅ Number input shows 6
- ✅ Can also type directly into input

**Validation:**
- Min: 1 (cannot go below)
- Max: 999 (reasonable limit)
- "-" button disabled at quantity 1

---

#### TC3.2: Add Notes to Service
**Steps:**
1. Select service "Rat Control"
2. In notes textarea, enter: "Focus on warehouse area, severe infestation reported near loading dock"
3. Observe character count (if implemented)

**Expected Results:**
- ✅ Text entered successfully
- ✅ Notes saved in component state
- ✅ Placeholder text disappears

---

#### TC3.3: Configure Multiple Services Independently
**Steps:**
1. Select 3 services: Cockroach, Rat, Termite
2. Set quantities: 2, 5, 3 respectively
3. Add different notes to each
4. Verify each maintains its own state

**Expected Results:**
- ✅ Each service has independent quantity
- ✅ Each service has independent notes
- ✅ Changing one doesn't affect others

---

#### TC3.4: Remove Service via Configuration Section
**Steps:**
1. Select 4 services
2. In configuration section, click X button on 2nd service
3. Observe changes

**Expected Results:**
- ✅ Service removed from configuration
- ✅ Checkbox in selection area becomes unchecked
- ✅ Counter decrements: "3 / 20 selected"
- ✅ Remaining services renumbered (1, 2, 3)

**Edge Case:**
- Try to remove last remaining service
- Should show validation: "At least one service is required"

---

### Test Suite 4: Form Submission 🚀

#### TC4.1: Submit with Single Service
**Steps:**
1. Fill all required fields:
   - Client: Select from dropdown
   - Location: Select from dropdown
   - Department: Select from dropdown
   - Rank: Select from dropdown
   - Contact Person: "John Doe"
   - HOD Name: "Jane Smith"
   - Requested Date: Tomorrow's date
   - Priority: "High"
   - Description: "Urgent pest control needed"
2. Select 1 service: "Cockroach Control", Quantity: 2, Notes: "Kitchen area"
3. Click Submit

**Expected Results:**
- ✅ Loading state shows
- ✅ API POST to `/api/pest-requests` with data
- ✅ Success toast: "Request submitted successfully"
- ✅ Redirect to requests list or dashboard
- ✅ No console errors

**Database Verification:**
\`\`\`sql
-- Check pest_requests table
SELECT id, requested_by, description, priority, contact_person, department_id, rank_id
FROM pest_requests
ORDER BY created_at DESC
LIMIT 1;
-- Should show new record

-- Check pest_request_services table
SELECT prs.*, ps.service_name
FROM pest_request_services prs
LEFT JOIN pest_services ps ON prs.service_id = ps.id
WHERE prs.pest_request_id = (SELECT MAX(id) FROM pest_requests);
-- Should show 1 service with quantity 2 and notes
\`\`\`

---

#### TC4.2: Submit with Multiple Services (7)
**Steps:**
1. Fill all required fields
2. Select 7 services with varying quantities:
   - Cockroach: 2, "Kitchen"
   - Rat: 5, "Warehouse"
   - Termite: 3, "Foundation"
   - Bedbug: 1, "Dormitory"
   - Mosquito: 10, "Outdoor areas"
   - Ant: 4, "Office pantry"
   - Spider: 2, "Storage rooms"
3. Submit

**Expected Results:**
- ✅ Success submission
- ✅ Database shows 7 records in pest_request_services
- ✅ Each service has correct quantity and notes

**Database Verification:**
\`\`\`sql
SELECT prs.quantity, prs.notes, ps.service_name, prs.custom_service_name
FROM pest_request_services prs
LEFT JOIN pest_services ps ON prs.service_id = ps.id
WHERE prs.pest_request_id = [REQUEST_ID]
ORDER BY prs.id;
-- Should return 7 rows with correct data
\`\`\`

---

#### TC4.3: Submit with Custom Services Only
**Steps:**
1. Fill required fields
2. Add 3 custom services:
   - "Snake Removal", Quantity: 1, Notes: "Garden area"
   - "Scorpion Control", Quantity: 2, Notes: "Desert perimeter"
   - "Bird Nest Removal", Quantity: 5, Notes: "Building eaves"
3. Submit

**Expected Results:**
- ✅ Success submission
- ✅ Database shows 3 records with custom_service_name populated
- ✅ service_id is NULL for custom services

**Database Verification:**
\`\`\`sql
SELECT service_id, custom_service_name, quantity, notes
FROM pest_request_services
WHERE pest_request_id = [REQUEST_ID];
-- Should show NULL service_id, populated custom_service_name
\`\`\`

---

#### TC4.4: Submit with Mixed Standard & Custom (10 total)
**Steps:**
1. Select 6 standard services
2. Add 4 custom services
3. Configure all 10 with quantities and notes
4. Submit

**Expected Results:**
- ✅ Success submission
- ✅ Database shows 10 records
- ✅ 6 records have service_id populated
- ✅ 4 records have custom_service_name populated
- ✅ All have correct quantities and notes

---

#### TC4.5: Submit with Maximum Services (20)
**Steps:**
1. Select 15 standard services
2. Add 5 custom services
3. Configure all with data
4. Submit

**Expected Results:**
- ✅ Form accepts submission
- ✅ Database stores all 20 services
- ✅ No errors or truncation
- ✅ Performance acceptable (<3 seconds)

---

#### TC4.6: Validation - Submit with No Services
**Steps:**
1. Fill all other required fields
2. Leave no services selected
3. Try to submit

**Expected Results:**
- ✅ Form validation prevents submission
- ✅ Toast error: "Please select at least one service"
- ✅ No API call made
- ✅ Form remains on page

---

#### TC4.7: Validation - Submit with Empty Required Fields
**Steps:**
1. Select services
2. Leave Contact Person empty
3. Try to submit

**Expected Results:**
- ✅ HTML5 validation prevents submission
- ✅ Browser shows error: "Please fill out this field"
- ✅ Focus moves to empty field

**Test for each required field:**
- Client (or custom client name)
- Location
- Department (or custom department)
- Rank (or custom rank)
- Contact Person
- HOD Name
- Requested Date
- Priority
- Description

---

### Test Suite 5: Dropdown Population 📊

#### TC5.1: Verify Clients Dropdown
**Steps:**
1. Click Client dropdown
2. Observe options

**Expected Results:**
- ✅ Dropdown shows list of clients
- ✅ API call: `GET /api/lookup/clients` returns 200
- ✅ Minimum 785 clients (based on previous data)
- ✅ Clients sorted alphabetically by name
- ✅ Can search/filter clients

**Console Check:**
\`\`\`javascript
console.log("Clients loaded:", clientsArray.length)
\`\`\`

---

#### TC5.2: Verify Locations Dropdown
**Expected Results:**
- ✅ Shows all Ghana cocoa regions
- ✅ API call: `GET /api/lookup/locations` returns 200
- ✅ Locations grouped by region
- ✅ Format: "Location Name - Region"

---

#### TC5.3: Verify Departments Dropdown
**Expected Results:**
- ✅ Shows department list
- ✅ API call: `GET /api/lookup/departments` returns 200
- ✅ After Script 33: Shows multiple departments
- ✅ Each has department_name field

---

#### TC5.4: Verify Ranks Dropdown
**Expected Results:**
- ✅ Shows 45 COCOBOD ranks (after Script 33)
- ✅ API call: `GET /api/lookup/ranks` returns 200
- ✅ Includes: Director, Managing Director, Officers, Managers, etc.
- ✅ Sorted by level or alphabetically

**Verification Query:**
\`\`\`sql
SELECT COUNT(*) FROM ranks;
-- Should return 45
\`\`\`

---

#### TC5.5: Verify Service Types Checkbox Grid
**Expected Results:**
- ✅ Shows all available pest services
- ✅ API call: `GET /api/lookup/service-types` returns 200
- ✅ Minimum 20+ services displayed
- ✅ Grid layout (2-3 columns responsive)
- ✅ Each service has checkbox

**Sample Services:**
- Cockroach Control
- Rat Control
- Termite Control
- Bedbug Control
- Mosquito Control
- Ant Control
- etc.

---

### Test Suite 6: Boundary Conditions & Edge Cases 🔬

#### TC6.1: Rapid Selection/Deselection
**Steps:**
1. Rapidly click 10 checkboxes on/off multiple times
2. Observe counter and configuration section

**Expected Results:**
- ✅ Counter updates correctly without lag
- ✅ No duplicate services in configuration
- ✅ No "orphaned" services
- ✅ State remains consistent

---

#### TC6.2: Special Characters in Custom Service
**Steps:**
1. Add custom service: "Bee & Wasp Removal (Urgent!)"
2. Submit

**Expected Results:**
- ✅ Special characters (&, (), !) accepted
- ✅ Data saved correctly in database
- ✅ No SQL injection or encoding issues

---

#### TC6.3: Very Long Custom Service Name
**Steps:**
1. Add custom service with 300 characters
2. Try to submit

**Expected Results:**
- ✅ Either truncated to VARCHAR(255) limit
- ✅ Or validation prevents entry beyond limit
- ✅ User informed of character limit

---

#### TC6.4: Very Long Notes (>1000 characters)
**Steps:**
1. Enter 2000 characters in notes field
2. Submit

**Expected Results:**
- ✅ TEXT field accepts long input
- ✅ No truncation or data loss
- ✅ Textarea scrollable

---

#### TC6.5: Submit Same Request Twice Quickly
**Steps:**
1. Fill form with 5 services
2. Click Submit
3. Immediately click Submit again (double-click)

**Expected Results:**
- ✅ Button disabled after first click (loading state)
- ✅ Only 1 request created in database
- ✅ No duplicate records

---

#### TC6.6: Browser Refresh During Selection
**Steps:**
1. Select 10 services, configure them
2. Refresh browser (F5)

**Expected Results:**
- ✅ Form resets (expected behavior)
- ✅ No crash or errors
- ✅ User can start over

**Enhancement:** Consider localStorage to preserve draft

---

#### TC6.7: Navigate Away and Return
**Steps:**
1. Select services, fill form
2. Navigate to another page
3. Use browser back button

**Expected Results:**
- ✅ Form state lost (expected)
- ✅ Or: State preserved if implemented

---

### Test Suite 7: UI/UX Validation 🎨

#### TC7.1: Responsive Design - Mobile View
**Steps:**
1. Open DevTools, set to iPhone 12 (390x844)
2. Test all form interactions

**Expected Results:**
- ✅ Checkbox grid stacks to 1-2 columns
- ✅ Service counter visible at top
- ✅ Configuration section readable
- ✅ Buttons touch-friendly (min 44x44px)
- ✅ No horizontal scroll

---

#### TC7.2: Responsive Design - Tablet View
**Steps:**
1. Set viewport to iPad (768x1024)
2. Test interactions

**Expected Results:**
- ✅ Checkbox grid shows 2 columns
- ✅ Layout balanced and readable
- ✅ Touch interactions work

---

#### TC7.3: Color Contrast & Accessibility
**Steps:**
1. Use browser accessibility tools
2. Check color contrast ratios

**Expected Results:**
- ✅ Text meets WCAG AA standards (4.5:1)
- ✅ Selected checkboxes clearly visible
- ✅ Focus indicators present on tab navigation

---

#### TC7.4: Keyboard Navigation
**Steps:**
1. Use Tab key to navigate through form
2. Use Space to toggle checkboxes
3. Use Enter to submit

**Expected Results:**
- ✅ All interactive elements accessible via keyboard
- ✅ Focus order logical (top to bottom)
- ✅ Space toggles checkbox
- ✅ Enter submits form (when on submit button)

---

### Test Suite 8: Performance Testing ⚡

#### TC8.1: Initial Page Load Time
**Metric:** Time from navigation to fully interactive

**Expected Results:**
- ✅ Page loads in <3 seconds
- ✅ All API calls complete in <5 seconds total
- ✅ No blocking JavaScript

**Measure:**
\`\`\`javascript
// In browser console
performance.measure('pageLoad', 'navigationStart', 'loadEventEnd')
\`\`\`

---

#### TC8.2: Service Selection Performance
**Steps:**
1. Select 20 services rapidly
2. Observe UI responsiveness

**Expected Results:**
- ✅ No noticeable lag (<100ms per click)
- ✅ Counter updates smoothly
- ✅ Configuration section renders without jank

---

#### TC8.3: Form Submission Time
**Metric:** Time from click Submit to success response

**Expected Results:**
- ✅ Standard request (5 services): <2 seconds
- ✅ Maximum request (20 services): <3 seconds
- ✅ Loading indicator shows during wait

---

### Test Suite 9: Error Handling 🚨

#### TC9.1: Network Error During Submission
**Steps:**
1. Open DevTools → Network tab
2. Set to "Offline"
3. Try to submit form

**Expected Results:**
- ✅ Toast error: "Network error - please check your connection"
- ✅ Form remains filled (data not lost)
- ✅ User can retry after reconnecting

---

#### TC9.2: API Returns 500 Error
**Steps:**
1. Simulate server error (stop Supabase temporarily)
2. Submit form

**Expected Results:**
- ✅ Toast error: "Server error - please try again"
- ✅ Error logged to console
- ✅ Form remains usable

---

#### TC9.3: Database Constraint Violation
**Steps:**
1. Try to create request with invalid foreign key
2. Submit

**Expected Results:**
- ✅ API catches error
- ✅ User-friendly error message shown
- ✅ Technical error logged

---

## 📊 Test Data

### Sample Test Users
\`\`\`sql
-- Staff User (Full Access)
Email: staff@test.com
Role: staff

-- HOD User
Email: hod@test.com
Role: hod

-- Admin User
Email: admin@test.com
Role: admin
\`\`\`

### Sample Pest Services for Testing
1. Cockroach Control
2. Rat Control
3. Termite Control
4. Bedbug Control
5. Mosquito Control
6. Ant Control
7. Spider Control
8. Lizard Control
9. Wasp Control
10. Flea Control

### Sample Custom Services
- Snake Removal
- Scorpion Control
- Bird Nest Removal
- Bat Exclusion
- Centipede Control

---

## ✅ Success Criteria

### Must Pass (Critical):
- ✅ All form fields populate from database
- ✅ Checkbox multi-select works (1-20 services)
- ✅ Custom services can be added
- ✅ Form submission creates correct database records
- ✅ pest_request_services junction table populated
- ✅ No data loss or corruption
- ✅ Responsive on mobile, tablet, desktop

### Should Pass (High Priority):
- ✅ Form validation prevents invalid submissions
- ✅ User-friendly error messages
- ✅ Loading states during async operations
- ✅ Service counter accurate
- ✅ Visual distinction between selected/unselected

### Nice to Have (Medium Priority):
- ✅ Keyboard navigation works perfectly
- ✅ Smooth animations and transitions
- ✅ Performance under 3 seconds
- ✅ No console errors or warnings

---

## 🐛 Bug Tracking Template

**Bug ID:** [AUTO-INCREMENT]
**Title:** [Descriptive title]
**Severity:** Critical | High | Medium | Low
**Test Case:** TC X.X
**Steps to Reproduce:**
1. 
2. 
3. 

**Expected Result:**

**Actual Result:**

**Screenshots/Video:**

**Environment:**
- Browser: Chrome 119
- OS: Windows 11
- Screen: 1920x1080

**Console Errors:**
\`\`\`
[Paste any errors]
\`\`\`

---

## 📝 Test Execution Log

| Test Case | Status | Date | Tester | Notes |
|-----------|--------|------|--------|-------|
| TC1.1 | ⏳ Pending | - | - | - |
| TC1.2 | ⏳ Pending | - | - | - |
| TC1.3 | ⏳ Pending | - | - | - |
| ... | | | | |

**Legend:**
- ✅ Pass
- ❌ Fail
- ⚠️ Warning
- ⏳ Pending
- 🔄 Retest

---

## 🚀 Ready to Test!

**Before starting:**
1. ✅ Run Script 34 in Supabase
2. ✅ Run Script 33 in Supabase
3. ✅ Dev server running
4. ✅ Logged in as test user
5. ✅ Browser DevTools open

**Start with:** Test Suite 5 (Dropdown Population) to verify database scripts worked.

**Then:** Test Suite 1 (Multi-Select) to verify core functionality.

**Finally:** Test Suite 4 (Form Submission) to verify end-to-end flow.

Good luck! 🎉
