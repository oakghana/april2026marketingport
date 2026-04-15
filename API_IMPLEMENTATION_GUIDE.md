# Missing API Endpoints Implementation Guide

## Overview
This guide provides implementation details for the API endpoints that need to be created to support the mock data removal changes.

---

## 1. HOD Reports API

### Endpoint: `GET /api/hod/reports`

**File Location:** `app/api/hod/reports/route.ts`

**Query Parameters:**
- `period` (optional): "week" | "month" | "quarter" | "year"

**Response Structure:**
\`\`\`typescript
{
  totalRequests: number,
  approvedRequests: number,
  rejectedRequests: number,
  pendingRequests: number,
  approvalRate: number,
  averageProcessingTime: number,
  requestsByType: Array<{ type: string; count: number }>,
  requestsByMonth: Array<{ month: string; count: number }>,
  staffPerformance: Array<{
    staff_name: string,
    requests: number,
    approved: number,
    pending: number,
    performance: number
  }>
}
\`\`\`

**SQL Queries Needed:**
\`\`\`sql
-- Total counts by status
SELECT 
  COUNT(*) FILTER (WHERE status = 'approved') as approved_requests,
  COUNT(*) FILTER (WHERE status = 'rejected') as rejected_requests,
  COUNT(*) FILTER (WHERE status = 'pending') as pending_requests,
  COUNT(*) as total_requests
FROM pest_requests
WHERE created_at >= [period_start_date];

-- Requests by type
SELECT 
  service_type as type, 
  COUNT(*) as count
FROM pest_requests
WHERE created_at >= [period_start_date]
GROUP BY service_type;

-- Requests by month (last 6 months)
SELECT 
  TO_CHAR(created_at, 'Mon') as month,
  COUNT(*) as count
FROM pest_requests
WHERE created_at >= NOW() - INTERVAL '6 months'
GROUP BY TO_CHAR(created_at, 'Mon'), DATE_TRUNC('month', created_at)
ORDER BY DATE_TRUNC('month', created_at) DESC;

-- Staff performance
SELECT 
  up.full_name as staff_name,
  COUNT(*) as requests,
  COUNT(*) FILTER (WHERE pr.status = 'approved') as approved,
  COUNT(*) FILTER (WHERE pr.status = 'pending') as pending,
  ROUND((COUNT(*) FILTER (WHERE pr.status = 'approved')::DECIMAL / NULLIF(COUNT(*), 0) * 100), 1) as performance
FROM pest_requests pr
JOIN user_profiles up ON pr.requested_by = up.id
WHERE pr.created_at >= [period_start_date]
GROUP BY up.full_name;
\`\`\`

---

## 2. HOD Performance API

### Endpoint: `GET /api/hod/performance`

**File Location:** `app/api/hod/performance/route.ts`

**Response Structure:**
\`\`\`typescript
{
  metrics: {
    averagePerformance: number,
    totalRequests: number,
    teamApprovalRate: number,
    topPerformer: string,
    needsAttention: number
  },
  staff: Array<{
    id: string,
    full_name: string,
    staff_number: string,
    role_display_name: string,
    department_name: string,
    location_name: string,
    requests_submitted: number,
    requests_approved: number,
    requests_pending: number,
    requests_rejected: number,
    approval_rate: number,
    average_processing_time: number,
    performance_score: number,
    trend: "up" | "down" | "stable",
    monthly_target: number,
    monthly_achieved: number,
    last_activity: string
  }>
}
\`\`\`

**SQL Queries Needed:**
\`\`\`sql
-- Staff performance with all metrics
SELECT 
  up.id,
  up.full_name,
  up.staff_number,
  up.role_display_name,
  up.department_name,
  up.location_name,
  COUNT(*) as requests_submitted,
  COUNT(*) FILTER (WHERE pr.status = 'approved') as requests_approved,
  COUNT(*) FILTER (WHERE pr.status = 'pending') as requests_pending,
  COUNT(*) FILTER (WHERE pr.status = 'rejected') as requests_rejected,
  ROUND((COUNT(*) FILTER (WHERE pr.status = 'approved')::DECIMAL / NULLIF(COUNT(*), 0) * 100), 1) as approval_rate,
  ROUND(AVG(EXTRACT(EPOCH FROM (pr.updated_at - pr.created_at)) / 3600), 1) as average_processing_time,
  -- Performance score calculation (you can adjust the formula)
  ROUND((
    (COUNT(*) FILTER (WHERE pr.status = 'approved')::DECIMAL / NULLIF(COUNT(*), 0) * 70) +
    (CASE WHEN AVG(EXTRACT(EPOCH FROM (pr.updated_at - pr.created_at)) / 3600) < 48 THEN 30 ELSE 15 END)
  ), 0) as performance_score,
  MAX(pr.created_at) as last_activity
FROM user_profiles up
LEFT JOIN pest_requests pr ON pr.requested_by = up.id
WHERE up.role_name IN ('staff', 'senior-officer', 'officer')
  AND pr.created_at >= NOW() - INTERVAL '1 month'
GROUP BY up.id, up.full_name, up.staff_number, up.role_display_name, up.department_name, up.location_name;

-- Team metrics
SELECT 
  AVG(performance_score) as average_performance,
  SUM(requests_submitted) as total_requests,
  AVG(approval_rate) as team_approval_rate,
  (SELECT full_name FROM staff_performance ORDER BY performance_score DESC LIMIT 1) as top_performer,
  COUNT(*) FILTER (WHERE performance_score < 75) as needs_attention
FROM staff_performance;
\`\`\`

---

## 3. Approvals Pending API

### Endpoint: `GET /api/approvals/pending`

**File Location:** `app/api/approvals/pending/route.ts`

**Response Structure:**
\`\`\`typescript
{
  approvals: Array<{
    id: string,
    title: string,
    type: string,
    requestedBy: string,
    department: string,
    amount: string,
    priority: string,
    date: string,
    currentLevel: string,
    description: string
  }>
}
\`\`\`

**SQL Queries Needed:**
\`\`\`sql
-- Get pending pest requests requiring approval
SELECT 
  'PEST-' || pr.id as id,
  'Pest Control - ' || COALESCE(c.name, pr.custom_location_name) as title,
  'Pest Control' as type,
  up.full_name as requestedBy,
  COALESCE(d.department_name, 'External') as department,
  'GHS 0' as amount, -- Will be populated after estimate
  pr.priority,
  pr.created_at::DATE as date,
  CASE 
    WHEN pr.status = 'pending' THEN 'HOD'
    WHEN pr.status = 'hod_approved' THEN 'Director'
    ELSE 'Unknown'
  END as currentLevel,
  pr.description
FROM pest_requests pr
JOIN user_profiles up ON pr.requested_by = up.id
LEFT JOIN clients c ON pr.client_id = c.id
LEFT JOIN departments d ON pr.department_id = d.id
WHERE pr.status IN ('pending', 'hod_approved')
ORDER BY pr.created_at DESC;

-- Similar queries for meeting, card, flight, hotel requests
-- Combine all request types into single response
\`\`\`

---

## 4. Approvals Approved API

### Endpoint: `GET /api/approvals/approved`

**File Location:** `app/api/approvals/approved/route.ts`

**Response Structure:**
\`\`\`typescript
{
  approvals: Array<{
    id: string,
    title: string,
    type: string,
    requestedBy: string,
    department: string,
    amount: string,
    priority: string,
    date: string,
    approvedBy: string,
    approvedDate: string
  }>
}
\`\`\`

**SQL Queries Needed:**
\`\`\`sql
-- Get approved requests
SELECT 
  'PEST-' || pr.id as id,
  'Pest Control - ' || COALESCE(c.name, pr.custom_location_name) as title,
  'Pest Control' as type,
  up.full_name as requestedBy,
  COALESCE(d.department_name, 'External') as department,
  COALESCE(pce.total_cost::TEXT, 'GHS 0') as amount,
  pr.priority,
  pr.created_at::DATE as date,
  'Director' as approvedBy, -- Get from approval audit log if available
  pr.updated_at::DATE as approvedDate
FROM pest_requests pr
JOIN user_profiles up ON pr.requested_by = up.id
LEFT JOIN clients c ON pr.client_id = c.id
LEFT JOIN departments d ON pr.department_id = d.id
LEFT JOIN pest_control_estimates pce ON pce.request_id = pr.id
WHERE pr.status = 'approved'
ORDER BY pr.updated_at DESC
LIMIT 20;
\`\`\`

---

## 5. Implementation Steps

### Step 1: Create Route Files
For each API endpoint, create a new route file:

\`\`\`typescript
// Example: app/api/hod/reports/route.ts
import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  const supabase = createClient()
  
  // Get query parameters
  const searchParams = request.nextUrl.searchParams
  const period = searchParams.get("period") || "month"
  
  try {
    // Calculate date range based on period
    let startDate = new Date()
    switch(period) {
      case "week":
        startDate.setDate(startDate.getDate() - 7)
        break
      case "month":
        startDate.setMonth(startDate.getMonth() - 1)
        break
      case "quarter":
        startDate.setMonth(startDate.getMonth() - 3)
        break
      case "year":
        startDate.setFullYear(startDate.getFullYear() - 1)
        break
    }
    
    // Execute queries
    // ... (use SQL queries from above)
    
    return NextResponse.json({
      totalRequests: 0,
      approvedRequests: 0,
      // ... rest of response
    })
  } catch (error) {
    console.error("Error in HOD reports:", error)
    return NextResponse.json(
      { error: "Failed to fetch reports" },
      { status: 500 }
    )
  }
}
\`\`\`

### Step 2: Test Each Endpoint
Use Postman or browser to test:
- `http://localhost:3000/api/hod/reports?period=month`
- `http://localhost:3000/api/hod/performance`
- `http://localhost:3000/api/approvals/pending`
- `http://localhost:3000/api/approvals/approved`

### Step 3: Verify Lookup Endpoints Exist
Check these files exist and return proper data:
- `app/api/lookup/departments/route.ts`
- `app/api/lookup/ranks/route.ts`
- `app/api/lookup/clients/route.ts`

---

## 6. Quick Verification Commands

### Check if departments table exists:
\`\`\`sql
SELECT * FROM departments LIMIT 5;
\`\`\`

### Check if ranks table exists:
\`\`\`sql
SELECT * FROM ranks LIMIT 5;
\`\`\`

### Check if clients table has data:
\`\`\`sql
SELECT COUNT(*) FROM clients;
\`\`\`

### Test pest requests with new columns:
\`\`\`sql
SELECT 
  id, request_number, client_id, department_id, 
  hod_name, contact_person, rank_id, requested_service_date
FROM pest_requests
WHERE is_from_non_staff = false
LIMIT 5;
\`\`\`

---

## 7. Error Handling

All API endpoints should:
1. Check authentication (user must be logged in)
2. Check authorization (user must have appropriate role)
3. Return proper HTTP status codes
4. Include descriptive error messages
5. Log errors to console for debugging

Example error handling:
\`\`\`typescript
try {
  // API logic
} catch (error) {
  console.error("API Error:", error)
  return NextResponse.json(
    { 
      success: false, 
      error: error instanceof Error ? error.message : "Unknown error" 
    },
    { status: 500 }
  )
}
\`\`\`

---

## 8. Priority Order

Implement in this order for maximum impact:

1. **HIGH PRIORITY:**
   - `/api/lookup/departments` (needed for staff form)
   - `/api/lookup/ranks` (needed for staff form)
   - `/api/pest-requests` (update to accept new fields)

2. **MEDIUM PRIORITY:**
   - `/api/approvals/pending` (needed for approvals page)
   - `/api/approvals/approved` (needed for approvals page)

3. **LOWER PRIORITY:**
   - `/api/hod/reports` (analytics/reporting)
   - `/api/hod/performance` (analytics/reporting)

---

**Document Last Updated:** January 2025
