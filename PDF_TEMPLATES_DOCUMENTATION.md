# 📄 PDF Templates Feature Summary

## Overview
Both Pest Control and Meeting Request PDFs have been completely redesigned with professional formatting.

---

## 🐛 Pest Control PDF

### Visual Features:
- ✅ **Roman Numerals for Services:** I., II., III., IV., V., VI., etc.
- ✅ **Clean Spacing:** Professional margins and section breaks
- ✅ **Department Format:** "(c) : IT Department" on one line
- ✅ **Uppercase Text:** Important labels in uppercase for emphasis
- ✅ **Signature Blocks:** Clean HOD and approval signature sections

### Designation Auto-Population (3-Level Fallback):
\`\`\`
1st Priority: custom_rank_name (user-entered during request)
     ↓ (if null)
2nd Priority: rank?.rank_name (selected rank during request)
     ↓ (if null)
3rd Priority: user profile rank (from requester's profile)
\`\`\`

### Service Display:
\`\`\`
TYPE OF PEST SERVICE REQUESTED:

I.    Bees
      Quantity: 1
      Notes: Default service added - please update

II.   CLIENT PEST (CUSTOM)
      Quantity: 1

III.  OAKK SERVICE PEST (CUSTOM)
      Quantity: 1

IV.   Bats
      Quantity: 1

V.    Cockroach Control
      Quantity: 1

VI.   Bees
      Quantity: 1
\`\`\`

**Note:** Shows both predefined services (from `pest_service_types`) and custom services

### Layout Sections:
1. **Header:** Title and request ID
2. **Requester Info:** Name, staff number, email, phone
3. **Request Details:** Date, location, purpose
4. **Department:** Single line format with label below
5. **Services:** Numbered list with Roman numerals
6. **HOD Section:** Signature blocks
7. **Approval Chain:** Properly numbered approval blocks (5, 6, 7, 8)

---

## 🤝 Meeting Request PDF

### Visual Features:
- ✅ **Color Scheme:** Professional blue (#2c5282) accents
- ✅ **Status Badges:** Color-coded status indicators
  - 🟡 Pending: Yellow (#fbbf24)
  - 🟢 Approved: Green (#10b981)
  - 🔴 Rejected: Red (#ef4444)
- ✅ **Info Boxes:** Bordered layout with light background (#f7fafc)
- ✅ **Styled Checkboxes:** ✓ shown for selected requirements
- ✅ **Modern Typography:** Clean, readable fonts with hierarchy

### Layout Design:

#### Header Section:
\`\`\`
┌─────────────────────────────────────────┐
│     MEETING REQUEST FORM                │
│     Request ID: MR-001                  │
└─────────────────────────────────────────┘
\`\`\`

#### Info Box:
\`\`\`
┌─────────────────────────────────────────┐
│ 📋 Request Information                  │
├─────────────────────────────────────────┤
│ Title: Q4 Planning Meeting              │
│ Purpose: Quarterly planning             │
│ Status: [🟢 Approved]                   │
│ Requested By: John Doe                  │
│ Department: Marketing                   │
│ Requested Date: Jan 15, 2025            │
└─────────────────────────────────────────┘
\`\`\`

#### Requirements Checkboxes:
\`\`\`
Meeting Requirements:
☑ Projector
☑ Whiteboard
☐ Refreshments
☐ Video Conferencing
\`\`\`

#### Signature Blocks:
\`\`\`
┌───────────────────────────────────────┐
│ Requester Signature:                  │
│                                       │
│ _________________  Date: _________    │
│                                       │
│ HOD Approval:                         │
│                                       │
│ _________________  Date: _________    │
└───────────────────────────────────────┘
\`\`\`

### Purpose/Agenda Section:
- Multi-line text support
- Proper word wrapping
- Styled text area with background

### Footer:
\`\`\`
Generated: January 15, 2025 at 10:30 AM
\`\`\`

---

## 🔧 Technical Implementation

### File Location:
`lib/pdf-templates.tsx`

### Functions:

#### 1. `generatePestControlPDF(request: any, user?: any)`
**Parameters:**
- `request`: Pest request object with services array
- `user`: Optional user profile for rank fallback

**Returns:** HTML string for PDF generation

**Key Features:**
- Roman numeral generation for services
- Service type detection (predefined vs custom)
- Designation fallback logic
- Professional styling with inline CSS

#### 2. `generateMeetingRequestPDF(meeting: any)`
**Parameters:**
- `meeting`: Meeting request object with all details

**Returns:** HTML string for PDF generation

**Key Features:**
- Status badge color mapping
- Checkbox rendering (✓ vs ☐)
- Info box with border and background
- Responsive layout

---

## 📊 Data Requirements

### Pest Control PDF Needs:
\`\`\`typescript
{
  id: string;
  request_id: string;
  requester_full_name: string;
  requester_staff_number: string;
  requester_email: string;
  requester_phone: string;
  created_at: string;
  location_name: string;
  purpose: string;
  custom_department_name: string; // REQUIRED - no fallback to department_id
  custom_rank_name?: string;      // Optional - has fallbacks
  pest_request_services: [        // Array of services
    {
      id: number;
      service_id?: number;
      custom_service_name?: string;
      quantity: number;
      notes?: string;
      pest_service_types?: {      // Only if service_id exists
        service_name: string;
      };
    }
  ];
  rank?: {                        // Optional - for designation fallback
    rank_name: string;
  };
}
\`\`\`

### Meeting Request PDF Needs:
\`\`\`typescript
{
  id: string;
  title: string;
  purpose: string;
  status: 'pending' | 'approved' | 'rejected';
  meeting_date?: string;
  meeting_time?: string;
  duration?: number;
  created_at: string;
  requires_projector: boolean;
  requires_whiteboard: boolean;
  requires_refreshments: boolean;
  requires_video_conferencing: boolean;
  requester: {
    full_name: string;
    email: string;
    staff_number?: string;
    rank?: {
      rank_name: string;
    };
  };
  department_data?: {
    department_name: string;
  };
}
\`\`\`

---

## 🎨 Styling Details

### Pest Control PDF Styles:
\`\`\`css
/* Container */
padding: 40px;
font-family: Arial, sans-serif;
max-width: 800px;

/* Headers */
font-size: 18px;
font-weight: bold;
text-align: center;
margin-bottom: 30px;

/* Section Labels */
font-weight: bold;
font-size: 12px;
margin-top: 20px;

/* Service Items */
margin-left: 20px;
margin-bottom: 15px;
line-height: 1.6;

/* Approval Sections */
border: 1px solid #ccc;
padding: 15px;
margin-top: 20px;
\`\`\`

### Meeting Request PDF Styles:
\`\`\`css
/* Container */
font-family: Arial, sans-serif;
max-width: 800px;
padding: 40px;

/* Headers */
color: #2c5282;
font-size: 24px;
border-bottom: 3px solid #2c5282;

/* Info Box */
border: 2px solid #2c5282;
background-color: #f7fafc;
padding: 20px;
border-radius: 8px;

/* Status Badges */
display: inline-block;
padding: 4px 12px;
border-radius: 12px;
font-size: 14px;
font-weight: bold;

/* Checkboxes */
font-size: 18px;
color: #10b981 (for checked);

/* Signature Blocks */
border: 1px solid #e2e8f0;
padding: 20px;
margin-top: 30px;
\`\`\`

---

## 🧪 Testing Checklist

### Pest Control PDF:
- [ ] All services display (no truncation)
- [ ] Roman numerals sequential (I, II, III, IV, V, VI)
- [ ] Both predefined and custom services shown
- [ ] Service quantities display
- [ ] Service notes display when present
- [ ] Designation auto-populates
- [ ] Department shows on single line
- [ ] Clean spacing and alignment
- [ ] Signature sections present

### Meeting Request PDF:
- [ ] Status badge shows correct color
- [ ] Title and purpose display
- [ ] Requester info complete
- [ ] Department name shows
- [ ] Checkboxes render correctly (✓ for selected)
- [ ] All 4 requirement options visible
- [ ] Date/time show when available
- [ ] Signature blocks formatted
- [ ] Footer timestamp present
- [ ] No layout overflow

---

## 🐛 Common Issues & Solutions

### Issue: Services not displaying
**Cause:** Missing foreign key between `pest_request_services` and `pest_service_types`
**Solution:** Execute `scripts/fix-pest-services-foreign-key.sql`

### Issue: Designation shows blank
**Cause:** All 3 fallback sources are null
**Solution:**
1. Ensure user selects rank during request submission
2. Verify user profile has rank_id set
3. Check ranks table has data

### Issue: Department showing multiple lines
**Cause:** Old PDF template version
**Solution:** Ensure using latest `lib/pdf-templates.tsx` (check for single-line format)

### Issue: Only 2 services showing instead of 6
**Cause:** `.slice(0,5)` limit in form component
**Solution:** Already fixed in `components/requests/pest-control-form-v2.tsx` line 712

### Issue: Meeting PDF no color
**Cause:** Browser/PDF viewer doesn't support inline CSS
**Solution:** Test in different browser or PDF viewer (Chrome recommended)

### Issue: Status badge wrong color
**Cause:** Status value doesn't match expected ('pending', 'approved', 'rejected')
**Solution:** Check status field in database, ensure lowercase

---

## 📱 Browser Compatibility

### Recommended:
- ✅ Chrome/Edge (best CSS support)
- ✅ Firefox (good CSS support)
- ⚠️ Safari (some CSS limitations)

### PDF Generation:
- Uses `window.print()` for browser print dialog
- CSS inline styles for PDF compatibility
- No external stylesheets (all inline)

---

## 🚀 Future Enhancements

### Potential Improvements:
1. Add company logo to header
2. QR code for request tracking
3. Page numbers for multi-page PDFs
4. Customizable color schemes
5. Digital signature integration
6. Export to actual PDF file (not just print)
7. Email PDF directly from app
8. PDF preview before generation
9. Watermark for draft versions
10. Multi-language support

---

## 📞 Support

For PDF generation issues:
1. Check browser console for errors
2. Verify data structure matches requirements
3. Test in Chrome (best CSS support)
4. Check Supabase logs for data fetch errors
5. Ensure all foreign key constraints exist

---

**Last Updated:** January 2025
**Template Version:** 2.0 (Complete Redesign)
**Maintainer:** Development Team
