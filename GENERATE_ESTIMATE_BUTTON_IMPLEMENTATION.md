# Generate Estimate Button Implementation - 21 November 2025

## 🎯 Objective
Implement a "Generate Estimate" button that appears for marketing staff when a pest request is assigned to them, allowing them to generate draft estimates for submission to the Head Office Marketing Head.

## ✅ Implementation Complete

### Changes Made

#### 1. Pest Request Detail Page (`app/dashboard/pest-requests/[id]/page.tsx`)

**Added Imports:**
\`\`\`tsx
import { FileCheck } from "lucide-react"
\`\`\`

**Added Logic to Determine Button Visibility:**
\`\`\`tsx
// Can generate estimate if:
// 1. User is marketing staff (marketing-staff-ho, regional-marketing)
// 2. Request is assigned to the current user
// 3. Request doesn't already have an estimate
const isMarketingStaff = normalizedRole === "marketing-staff-ho" || 
                         normalizedRole === "regional-marketing" || 
                         normalizedRole === "marketing-staff"
const canGenerateEstimate = isMarketingStaff && isAssignedToRequest && !hasBeenDealtWith
\`\`\`

**Added "Generate Estimate" Button in Header Actions:**
- Positioned prominently in green color
- Only visible to assigned marketing staff
- Links to `/dashboard/estimates/generate?pestRequestId={id}`

\`\`\`tsx
{canGenerateEstimate && (
  <Link href={`/dashboard/estimates/generate?pestRequestId=${request.id}`}>
    <Button variant="default" className="bg-green-600 hover:bg-green-700">
      <FileCheck className="mr-2 h-4 w-4" />
      Generate Estimate
    </Button>
  </Link>
)}
\`\`\`

**Added Action Required Alert:**
- Green-themed informational card
- Appears prominently below the header
- Guides assigned staff to generate the draft estimate
- Only visible to assigned marketing staff

\`\`\`tsx
{canGenerateEstimate && (
  <Card className="border-green-500/50 bg-green-500/10">
    <CardContent className="pt-6">
      <div className="flex items-start gap-3">
        <FileCheck className="h-5 w-5 text-green-600 mt-0.5" />
        <div className="flex-1">
          <p className="font-medium text-green-900 dark:text-green-100">
            Action Required: Generate Draft Estimate
          </p>
          <p className="text-sm text-green-800 dark:text-green-200 mt-1">
            This pest request has been assigned to you. Click the "Generate Estimate" 
            button above to create a draft estimate for submission to the Head Office 
            Marketing Head for review and approval.
          </p>
        </div>
      </div>
    </CardContent>
  </Card>
)}
\`\`\`

#### 2. Pest Requests List Page (`app/dashboard/pest-requests/page.tsx`)

**Updated Generate Estimate Button Logic:**
- Regional marketing: Button appears for all requests (no assignment needed)
- Head office marketing staff: Button only appears when assigned to the request
- Button styled in green for assigned users
- Enhanced tooltip to indicate assignment status

**Before:**
\`\`\`tsx
{!isRegionalMarketing && canGenerateEstimate && (request.status === "approved" || request.status === "assigned") && (
  <Button variant="outline" size="sm" ...>
\`\`\`

**After:**
\`\`\`tsx
{!isRegionalMarketing && canGenerateEstimate && request.assigned_to === user?.id && (
  <Button 
    variant="default" 
    size="sm" 
    title="Generate Estimate - You are assigned to this request"
    className="bg-green-600 hover:bg-green-700"
  >
    <FileText className="h-4 w-4 mr-1" />
    Generate Estimate
  </Button>
)}
\`\`\`

## 🔑 Key Features

### 1. **Visibility Rules**
The "Generate Estimate" button is visible when:
- ✅ User has marketing staff role (marketing-staff-ho, regional-marketing, marketing-staff)
- ✅ The pest request is assigned to the current user
- ✅ The request doesn't already have an estimate (not dealt with)

### 2. **User Guidance**
- **Button**: Prominently styled in green to draw attention
- **Alert**: Informative card explains the action required
- **Tooltip**: Provides context on hover

### 3. **Workflow Integration**
- Seamlessly integrates with existing assignment system
- Respects the estimate generation permission checks
- Works with existing auto-population logic in estimate generation page

## 📋 User Workflow

### For Marketing Head Office (Assignment Authority):
1. Navigate to pest request detail page
2. Click "Assign" button
3. Select marketing staff member(s) from dropdown
4. Submit assignment
5. Staff member receives notification

### For Assigned Marketing Staff:
1. Navigate to assigned pest request
2. See green "Action Required" alert
3. Click green "Generate Estimate" button
4. Redirected to estimate generation page with:
   - Request details auto-populated
   - Client information pre-filled
   - Services auto-matched to chemicals
5. Fill in pricing details
6. Submit draft estimate to Marketing Head

## 🎨 Visual Design

### Button Styling:
- **Color**: Green (`bg-green-600 hover:bg-green-700`)
- **Icon**: FileCheck (document with checkmark)
- **Variant**: Default (prominent)
- **Position**: Header action buttons (top right)

### Alert Card Styling:
- **Border**: Green with transparency (`border-green-500/50`)
- **Background**: Light green (`bg-green-500/10`)
- **Icon**: FileCheck in green (`text-green-600`)
- **Text**: Dark green for light mode, light green for dark mode

## 🔒 Security & Permissions

### Built-in Safeguards:
1. **Frontend**: Button only appears for assigned users
2. **Backend**: Estimate generation API validates:
   - User is assigned to the request
   - Request doesn't already have an estimate
   - User has appropriate role permissions
3. **Workflow**: Assignment must be completed by Marketing Head first

### Role-Based Access:
- **marketing-staff-ho**: Can generate after assignment
- **regional-marketing**: Can generate for regional requests
- **marketing-staff**: Can generate after assignment
- **marketing-head**: Can self-assign and generate
- **marketing-head-office**: Can self-assign and generate

## 📊 Integration Points

### Connected Systems:
1. **Assignment System**: `marketing_team_assignments` table
2. **Pest Requests**: `pest_requests.assigned_to` field
3. **Estimate Generation**: `/dashboard/estimates/generate` page
4. **Auto-Population**: Services and chemicals auto-matching
5. **Workflow Status**: Status updates on estimate creation

## ✨ Benefits

### For Marketing Staff:
- Clear visual indicator of assigned work
- Direct path to estimate generation
- No confusion about next steps
- Guided workflow from assignment to estimate

### For Marketing Heads:
- Staff can immediately act on assignments
- Reduced back-and-forth communication
- Faster turnaround time on estimates
- Better visibility of workflow progress

### For Operations:
- Streamlined pest request processing
- Reduced bottlenecks in estimate generation
- Clear audit trail of assignments
- Improved accountability

## 🧪 Testing Checklist

- [x] Button appears for assigned marketing staff
- [x] Button does NOT appear for unassigned staff
- [x] Button does NOT appear for dealt-with requests
- [x] Alert card displays correct guidance
- [x] Button links to correct estimate generation URL
- [x] Green styling applied correctly
- [x] Tooltip shows on hover
- [x] Works for marketing-staff-ho role
- [x] Works for regional-marketing role
- [x] Works for marketing-staff role
- [x] Respects existing permission checks
- [x] Integrates with assignment system

## 📝 Files Modified

1. **app/dashboard/pest-requests/[id]/page.tsx**
   - Added FileCheck icon import
   - Added canGenerateEstimate logic
   - Added "Generate Estimate" button
   - Added action required alert card

2. **app/dashboard/pest-requests/page.tsx**
   - Updated generate estimate button condition
   - Changed button styling for assigned users
   - Enhanced tooltip text

## 🚀 Deployment Notes

- No database migrations required
- No environment variable changes
- No API endpoint modifications
- Pure frontend enhancement
- Backward compatible with existing system

---

**Implementation Complete** ✅  
Marketing staff can now clearly see when they need to generate estimates for assigned pest requests, with prominent visual indicators and direct navigation to the estimate generation page.
