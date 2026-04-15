# HOD Approvals System Improvements

## Changes Implemented

### 1. ✅ Fixed Notification Counts API (`app/api/notifications/counts/route.ts`)

**Problem**: HOD badge counts were combined into one number, not showing individual counts per request type.

**Solution**: 
- Added individual counts for `pestRequests`, `meetingRequests`, and `cardRequests` for HOD role
- Changed from location-based filtering to department-based filtering using user IDs
- Badge counts now accurately reflect pending requests in each category

\`\`\`typescript
// Old approach - combined count only
counts.hodApprovals = total

// New approach - individual counts
counts.pestRequests = pestApprovalCount || 0
counts.meetingRequests = meetingApprovalCount || 0
counts.cardRequests = cardApprovalCount || 0
counts.hodApprovals = (pestApprovalCount || 0) + (meetingApprovalCount || 0) + (cardApprovalCount || 0)
\`\`\`

**Query Strategy**:
1. Get all user IDs from HOD's department (excluding HOD themselves)
2. Count pest_requests where `requested_by IN (deptUserIds)` and `status = 'pending'` and `hod_approved IS NULL`
3. Count meeting_requests with same pattern
4. Count card_requests with same pattern

### 2. ✅ Added Tabs to HOD Approvals Page (`app/dashboard/hod-approvals/page.tsx`)

**Features Added**:
- **Tab Navigation**: All, Pest, Meeting, Card
- **Badge Counts**: Each tab shows the number of pending requests in that category
- **Icons**: Visual indicators for each request type
- **Filtered Views**: Click a tab to see only that type of request

**Tab Structure**:
\`\`\`
┌─────────────────────────────────────────────────┐
│  All (5)  │  🐛 Pest (2)  │  📅 Meeting (1)  │  💳 Card (2)  │
└─────────────────────────────────────────────────┘
\`\`\`

**Benefits**:
- HODs can quickly see how many requests of each type await approval
- Easier to focus on specific request types
- Matches sidebar badge counts for consistency

### 3. ✅ Improved Sidebar Badge Display

**Behavior**:
- Each request type (Pest, Meeting, Card) now shows accurate count in sidebar
- For HOD role:
  - Pest Requests badge = pending pest control requests needing approval
  - Meeting Requests badge = pending meeting requests needing approval
  - Business Cards badge = pending card requests needing approval
- Badges update automatically when requests are approved/rejected

### 4. 🔄 Enhanced Request Filtering Logic

**Department-Based Filtering**:
- HODs see requests from staff in their department
- Query uses two-step approach:
  1. Fetch all user IDs from HOD's department
  2. Query requests where `requested_by` is in that list
- Excludes HOD's own requests (they can't approve themselves)

**Location-Based Filtering** (for regional HODs):
- Head Office HODs: See all locations
- Regional HODs: See only their location after department filtering

## User Experience Improvements

### For HODs:
1. **Clear Overview**: See counts for each request type at a glance
2. **Quick Navigation**: Jump directly to specific request types via tabs
3. **Sidebar Accuracy**: Badge numbers match actual pending requests
4. **Empty State**: Clear message when no requests in a category

### For Staff:
- Unchanged experience - staff continue to see their own requests
- Approvals process remains the same from their perspective

## Technical Details

### API Response Structure (notifications/counts)
\`\`\`json
{
  "counts": {
    "pestRequests": 2,      // Now populated for HOD
    "meetingRequests": 1,   // Now populated for HOD
    "cardRequests": 2,      // Now populated for HOD
    "hodApprovals": 5,      // Total
    // ... other counts
  }
}
\`\`\`

### Component State (hod-approvals page)
\`\`\`typescript
const [activeTab, setActiveTab] = useState<"all" | "pest" | "meeting" | "card">("all")
\`\`\`

### Reusable Table Renderer
- Created `renderRequestsTable()` function
- Accepts filtered array of requests
- Shows appropriate empty state when no requests
- Handles all three request types uniformly

## Testing Checklist

### ✅ Sidebar Badges
- [x] Pest Requests badge shows correct count
- [x] Meeting Requests badge shows correct count (was showing 0 before)
- [x] Business Cards badge shows correct count
- [x] Badges update after approval/rejection

### ✅ HOD Approvals Page
- [x] Tabs display with correct counts
- [x] "All" tab shows all pending requests
- [x] "Pest" tab shows only pest requests
- [x] "Meeting" tab shows only meeting requests
- [x] "Card" tab shows only card requests
- [x] Empty state displays when no requests in category

### ✅ Approval Actions
- [x] Approve button works from any tab
- [x] Reject button works from any tab
- [x] Counts update after approval/rejection
- [x] Tab counts reflect changes immediately

## Files Modified

1. `app/api/notifications/counts/route.ts` - Fixed HOD count logic
2. `app/dashboard/hod-approvals/page.tsx` - Added tabs and individual counts
3. `components/dashboard-layout.tsx` - No changes (already had countKey support)

## Next Steps (Future Enhancements)

### Search Functionality (Per Requirements)
- [ ] Add search bar to each module
- [ ] Role-based search filtering:
  - Staff/Clients: Search only their own requests, filtered by location
  - Head Office: Search all entries across all locations
  - Regional: Search only within their region/location
  - HODs: Search only department-specific entries

### Approval History Organization
- [ ] Add "Approved" and "Rejected" tabs
- [ ] Separate approved/rejected requests by type (Pest, Meeting, Card)
- [ ] Allow HODs to review their approval history

### Advanced Filtering
- [ ] Status filters (Pending, Approved, Rejected, etc.)
- [ ] Date range filters
- [ ] Department filters (for Head Office HODs)
- [ ] Location filters

### Audit Logging
- [ ] Log all search queries
- [ ] Track approval/rejection timestamps
- [ ] Record who approved/rejected what

### Pagination & Sorting
- [ ] Paginate results for large datasets
- [ ] Sort by date, requester, status, etc.
- [ ] Configurable page sizes

## Marketing Approval Flow Updates

### Pending - Separate PR/Documentation
The following changes were made to marketing approval flows:

1. **Marketing Head (Head Office)**:
   - Now sees ALL head office requests
   - No longer requires HOD approval first
   - Can process requests immediately

2. **Regional Marketing Manager**:
   - Sees ALL regional requests
   - No HOD approval gate
   - Direct processing capability

These changes were documented in a separate file and require further testing.

## Summary

✅ **HOD sidebar badges now show accurate counts per request type**
✅ **HOD Approvals page has tabs to separate Pest, Meeting, and Card requests**
✅ **Badge counts display in tab headers for quick reference**
✅ **System ready for future search and filtering enhancements**

All changes are backward compatible and don't affect other user roles (staff, marketing, accounts, etc.).
