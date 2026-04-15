# Completion Status UI Implementation Guide

## Overview
Add UI components for marketing staff to mark assignments as complete and for Marketing Head to approve completions.

## Database Schema (Already Added)
\`\`\`sql
-- Columns in marketing_team_assignments table:
completion_status TEXT DEFAULT 'pending' -- 'pending', 'completed', 'approved'
completed_at TIMESTAMP WITH TIME ZONE
completed_by UUID REFERENCES user_profiles(id)
approved_by UUID REFERENCES user_profiles(id)
approved_at TIMESTAMP WITH TIME ZONE
completion_notes TEXT
\`\`\`

## API Endpoints (Already Created)

### POST `/api/marketing/assignments/[id]/complete`
**Purpose**: Assigned staff marks task as completed  
**Auth**: Must be the assigned staff member  
**Body**:
\`\`\`json
{
  "completion_notes": "Estimate generated and submitted for approval"
}
\`\`\`
**Response**:
\`\`\`json
{
  "success": true,
  "assignment": { /* updated assignment */ }
}
\`\`\`

### PATCH `/api/marketing/assignments/[id]/complete`
**Purpose**: Marketing Head approves completion  
**Auth**: Must be Marketing Head  
**Response**:
\`\`\`json
{
  "success": true,
  "assignment": { /* approved assignment */ }
}
\`\`\`

## UI Components to Add

### 1. Assignment Status Badge
Shows current completion status with color coding:
- 🟡 **Pending** (Yellow) - Not yet marked complete
- 🔵 **Completed** (Blue) - Marked complete by staff, awaiting approval
- 🟢 **Approved** (Green) - Approved by Marketing Head

### 2. For Assigned Staff - "Mark as Complete" Button
**When to show**:
- User is the assigned staff member
- Assignment status is 'pending'
- Assignment exists for the current request

**UI Components**:
\`\`\`tsx
<Button onClick={() => setShowCompletionDialog(true)}>
  <CheckCircle className="mr-2 h-4 w-4" />
  Mark Assignment Complete
</Button>

<Dialog open={showCompletionDialog} onOpenChange={setShowCompletionDialog}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Mark Assignment Complete</DialogTitle>
      <DialogDescription>
        Add any notes about what was accomplished
      </DialogDescription>
    </DialogHeader>
    <div className="space-y-4">
      <Textarea
        placeholder="Describe what you completed..."
        value={completionNotes}
        onChange={(e) => setCompletionNotes(e.target.value)}
        rows={4}
      />
    </div>
    <DialogFooter>
      <Button onClick={handleMarkComplete} disabled={completing}>
        {completing ? "Submitting..." : "Mark Complete"}
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
\`\`\`

### 3. For Marketing Head - "Approve Completion" Button
**When to show**:
- User is Marketing Head
- Assignment status is 'completed' (awaiting approval)

**UI Components**:
\`\`\`tsx
<Button onClick={handleApproveCompletion}>
  <CheckCircle2 className="mr-2 h-4 w-4" />
  Approve Completion
</Button>
\`\`\`

### 4. Assignment Details Display
\`\`\`tsx
{assignments.map((assignment) => (
  <Card key={assignment.id}>
    <CardHeader>
      <div className="flex items-center justify-between">
        <CardTitle className="text-sm">
          Assigned to: {assignment.assigned_to_user?.full_name}
        </CardTitle>
        <Badge className={getCompletionStatusColor(assignment.completion_status)}>
          {assignment.completion_status === 'approved' ? '✓ Approved' 
           : assignment.completion_status === 'completed' ? '◐ Awaiting Approval'
           : '○ Pending'}
        </Badge>
      </div>
    </CardHeader>
    <CardContent>
      <div className="text-sm space-y-2">
        <p>Assigned on: {formatDate(assignment.created_at)}</p>
        {assignment.completion_notes && (
          <div className="bg-muted p-3 rounded-md">
            <p className="font-medium mb-1">Completion Notes:</p>
            <p>{assignment.completion_notes}</p>
          </div>
        )}
        {assignment.completed_at && (
          <p>Completed on: {formatDate(assignment.completed_at)}</p>
        )}
        {assignment.approved_at && (
          <p>Approved on: {formatDate(assignment.approved_at)}</p>
        )}
        
        {/* Action Buttons */}
        {assignment.completion_status === 'pending' && assignment.assigned_to === user.id && (
          <Button onClick={() => handleMarkComplete(assignment.id)} size="sm">
            Mark Complete
          </Button>
        )}
        {assignment.completion_status === 'completed' && isMarketingHead && (
          <Button onClick={() => handleApprove(assignment.id)} size="sm">
            Approve
          </Button>
        )}
      </div>
    </CardContent>
  </Card>
))}
\`\`\`

## Implementation Steps

### Step 1: Add State Variables
\`\`\`tsx
const [assignments, setAssignments] = useState<any[]>([])
const [showCompletionDialog, setShowCompletionDialog] = useState(false)
const [completionNotes, setCompletionNotes] = useState("")
const [completing, setCompleting] = useState(false)
const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(null)
\`\`\`

### Step 2: Fetch Assignments
Add to useEffect or create separate fetch function:
\`\`\`tsx
async function fetchAssignments() {
  try {
    const response = await fetch(`/api/marketing/assignments?requestType=pest&requestId=${params.id}`)
    const result = await response.json()
    if (result.success) {
      setAssignments(result.data || [])
    }
  } catch (error) {
    console.error("Error fetching assignments:", error)
  }
}
\`\`\`

### Step 3: Handle Mark Complete
\`\`\`tsx
async function handleMarkComplete(assignmentId: string) {
  setCompleting(true)
  try {
    const response = await fetch(`/api/marketing/assignments/${assignmentId}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completion_notes: completionNotes })
    })
    
    const result = await response.json()
    if (result.success) {
      toast({
        title: "Success",
        description: "Assignment marked as complete"
      })
      setShowCompletionDialog(false)
      setCompletionNotes("")
      fetchAssignments() // Refresh
    } else {
      throw new Error(result.error)
    }
  } catch (error: any) {
    toast({
      title: "Error",
      description: error.message || "Failed to mark complete",
      variant: "destructive"
    })
  } finally {
    setCompleting(false)
  }
}
\`\`\`

### Step 4: Handle Approve
\`\`\`tsx
async function handleApproveCompletion(assignmentId: string) {
  try {
    const response = await fetch(`/api/marketing/assignments/${assignmentId}/complete`, {
      method: "PATCH"
    })
    
    const result = await response.json()
    if (result.success) {
      toast({
        title: "Success",
        description: "Assignment completion approved"
      })
      fetchAssignments() // Refresh
    } else {
      throw new Error(result.error)
    }
  } catch (error: any) {
    toast({
      title: "Error",
      description: error.message || "Failed to approve",
      variant: "destructive"
    })
  }
}
\`\`\`

## Pages to Update

1. **Pest Requests**: `app/dashboard/pest-requests/[id]/page.tsx`
2. **Meeting Requests**: `app/dashboard/marketing/meetings/[id]/page.tsx`
3. **Card Requests**: `app/dashboard/card-requests/[id]/page.tsx`
4. **Flight Requests**: `app/dashboard/marketing/flights/[id]/page.tsx` (if exists)
5. **Hotel Requests**: `app/dashboard/marketing/hotels/[id]/page.tsx` (if exists)

## Helper Functions

\`\`\`tsx
function getCompletionStatusColor(status: string) {
  switch (status) {
    case 'approved':
      return "bg-green-500/10 text-green-700"
    case 'completed':
      return "bg-blue-500/10 text-blue-700"
    case 'pending':
    default:
      return "bg-yellow-500/10 text-yellow-700"
  }
}

function getCompletionStatusText(status: string) {
  switch (status) {
    case 'approved':
      return "✓ Approved"
    case 'completed':
      return "◐ Awaiting Approval"
    case 'pending':
    default:
      return "○ Pending"
  }
}
\`\`\`

## Email Notifications (Future Enhancement)

When assignment is completed:
- Email to Marketing Head: "Assignment completed by [Staff Name]"
- Subject: "Assignment Completion - [Request Type] #[ID]"

When assignment is approved:
- Email to Assigned Staff: "Your completed assignment has been approved"
- Subject: "Assignment Approved - [Request Type] #[ID]"

## Testing Checklist

- [ ] Assigned staff can see "Mark Complete" button
- [ ] Completion dialog opens with textarea for notes
- [ ] POST to complete endpoint works
- [ ] Status changes from pending → completed
- [ ] Marketing Head sees "Approve" button
- [ ] PATCH to approve endpoint works  
- [ ] Status changes from completed → approved
- [ ] Completion dates are recorded
- [ ] Notes are saved and displayed
- [ ] Non-assigned staff cannot mark complete
- [ ] Non-Marketing Head cannot approve
