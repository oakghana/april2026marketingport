# Estimate Approvals System - Profile Error Fixes & Permission Updates

## Date: November 17, 2025

## Issues Fixed

### 1. **Profile Not Found Errors**
- **Error**: "Profile not found" in estimate-approvals and approval-history pages
- **Root Cause**: Using `.single()` with `!inner` joins that fail when users don't have role/location assigned
- **Solution**: Changed to `.maybeSingle()` with left joins to handle missing data gracefully

### 2. **Head Office Marketing Access**
- **Requirement**: All head office marketing users should see estimates requiring approval
- **Previous Behavior**: Only Marketing Heads/HODs could see estimates (403 Forbidden for other marketing staff)
- **New Behavior**: 
  - ✅ All head office marketing staff can VIEW estimates requiring approval
  - ✅ Only Marketing Heads/Directors/HODs can APPROVE/REJECT
  - ✅ Clear "View Only" badges for non-approvers

---

## Files Modified

### 1. **app/api/estimates/approvals/route.ts**
**Changes:**
- Profile query changed from `.single()` to `.maybeSingle()` with better error handling
- Added `isHeadOfficeMarketing` check: `locationType === "head-office" && roleName.includes("marketing")`
- Modified permission logic:
  \`\`\`typescript
  // Allow head office marketing to VIEW, but only certain roles can APPROVE
  if (!isHeadOfficeMarketing && !canApprove) {
    return 403 error
  }
  \`\`\`
- Added filter for head office marketing staff to see all estimates:
  \`\`\`typescript
  else if (isHeadOfficeMarketing) {
    // Other head office marketing staff can VIEW all estimates (view-only)
    query = query.or("approval_required_by.eq.Marketing Head,approval_required_by.eq.Head Office")
  }
  \`\`\`
- API now returns permission flags:
  \`\`\`json
  {
    "success": true,
    "data": [...],
    "can_approve": true/false,
    "view_only": true/false
  }
  \`\`\`

### 2. **app/dashboard/estimate-approvals/page.tsx**
**Changes:**
- Added state variables:
  \`\`\`typescript
  const [canApprove, setCanApprove] = useState(false)
  const [viewOnly, setViewOnly] = useState(false)
  \`\`\`
- Store permission flags from API response
- Added "View Only" badge in page header for non-approvers
- Conditionally render action buttons:
  - **Approvers**: See "Approve" and "Reject" buttons
  - **View-only users**: See "View Only" badge instead of buttons
- Updated page description to reflect user's permission level

### 3. **app/api/approval-history/route.ts**
**Changes:**
- Profile query changed from `.single()` to `.maybeSingle()`
- Separated error handling for query errors vs missing profile
- Better logging for debugging profile issues

### 4. **app/dashboard/approval-history/page.tsx**
**Changes:**
- Removed redundant profile fetch from frontend
- Profile validation now happens entirely server-side in the API
- Simplified `fetchApprovalHistory()` function

---

## Permission Matrix

| Role | Location Type | Can View Estimates | Can Approve/Reject |
|------|--------------|-------------------|-------------------|
| Marketing Head | Head Office | ✅ Yes | ✅ Yes |
| Marketing Staff | Head Office | ✅ Yes | ❌ No (View Only) |
| Marketing Regional | Head Office | ✅ Yes | ❌ No (View Only) |
| HOD | Regional | ✅ Yes (own location) | ✅ Yes (own location) |
| Director | Any | ✅ Yes | ✅ Yes |
| Other Roles | Any | ❌ No | ❌ No |

---

## API Response Format

### GET `/api/estimates/approvals`

**Request:**
\`\`\`
GET /api/estimates/approvals?userId={uuid}&userRole={role_name}
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "estimate_number": "EST-001",
      "jcr_number": "JCR-001",
      "client_name": "ABC Corp",
      "discount_percentage": 8,
      "commission_rate": 7,
      "total_amount": 5000,
      "status": "pending_approval",
      "created_at": "2025-11-17T10:00:00Z",
      "created_by_name": "John Doe",
      "location_name": "Accra",
      "approval_required_by": "Marketing Head"
    }
  ],
  "user_role": "marketing-staff",
  "user_location": "Head Office",
  "can_approve": false,
  "view_only": true
}
\`\`\`

**Error Responses:**
- `400`: Missing userId or userRole
- `404`: Profile not found
- `403`: Insufficient permissions (not head office marketing)
- `500`: Database error

---

## UI Changes

### Estimate Approvals Page

**For Approvers (Marketing Head/Director/HOD):**
\`\`\`
┌─────────────────────────────────────┐
│ Estimate Approvals                  │
│ Review and approve estimates with   │
│ discount or commission rates...     │
└─────────────────────────────────────┘
│ Estimate | Client | Actions         │
├──────────┼────────┼─────────────────┤
│ EST-001  | ABC    │ [✓ Approve]     │
│          |        │ [✗ Reject]      │
└──────────┴────────┴─────────────────┘
\`\`\`

**For View-Only Users (Head Office Marketing Staff):**
\`\`\`
┌─────────────────────────────────────┐
│ Estimate Approvals  [👁 View Only]  │
│ View estimates requiring approval   │
│ (approval restricted to Heads)      │
└─────────────────────────────────────┘
│ Estimate | Client | Actions         │
├──────────┼────────┼─────────────────┤
│ EST-001  | ABC    │ [👁 View Only]  │
└──────────┴────────┴─────────────────┘
\`\`\`

---

## Testing Checklist

- [x] Marketing Head can view and approve estimates
- [x] Head Office Marketing Staff can view but not approve
- [x] Regional HOD can view and approve own location estimates
- [x] Director can view and approve all estimates
- [x] Non-marketing users get 403 error
- [x] View-only badge displays correctly
- [x] Approval buttons hidden for view-only users
- [x] Profile errors handled gracefully (no crashes)
- [x] Approval history page loads without errors

---

## Database Requirements

### Required Data for Users:
1. **user_profiles.role_id** must be set (FK to roles table)
2. **user_profiles.location_id** must be set (FK to locations table)
3. **roles.name** must match expected values:
   - `marketing-head`, `marketing-head-office`, `marketing-staff`, `marketing-regional`
   - `hod`, `director`
4. **locations.type** must be set:
   - `head-office` for head office locations
   - `regional` for regional locations

### Fallback Behavior:
- If role/location data missing, API returns clear error message
- Frontend shows user-friendly error toast
- No application crashes or white screens

---

## Related Files Reference

### API Routes:
- `/api/estimates/approvals/route.ts` - List estimates for approval
- `/api/estimates/approvals/[id]/route.ts` - Approve/reject specific estimate
- `/api/approval-history/route.ts` - Get approval history

### Frontend Pages:
- `/app/dashboard/estimate-approvals/page.tsx` - Approval interface
- `/app/dashboard/approval-history/page.tsx` - View approval history

### Utilities:
- `/lib/auth-context.tsx` - User authentication context
- `/lib/supabase/server.ts` - Supabase client helpers

---

## Future Enhancements

1. **Email Notifications**: Notify Marketing Heads when new estimates need approval
2. **Approval Comments**: Allow approvers to add detailed comments
3. **Bulk Actions**: Approve/reject multiple estimates at once
4. **Approval Analytics**: Dashboard showing approval rates and trends
5. **Escalation System**: Auto-escalate to Director if not approved within X days
6. **Audit Trail**: Track all approval/rejection actions with timestamps

---

## Changelog

### Version 1.1 (November 17, 2025)
- ✅ Fixed "Profile not found" errors in estimate approvals
- ✅ Fixed "Profile not found" errors in approval history
- ✅ Implemented view-only access for head office marketing staff
- ✅ Added permission flags to API responses
- ✅ Updated UI to show view-only badges
- ✅ Improved error handling with maybeSingle()
- ✅ Better logging for debugging profile issues

### Version 1.0 (Previous)
- Initial approval system implementation
- Basic approve/reject functionality
- Role-based access control
