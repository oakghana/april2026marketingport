# Complete CRUD Operations Guide
**All Request Modules - Pest Control, Flight, Hotel, Meeting, and Card Requests**

## 📋 Overview

All request modules now have **complete CRUD operations** with:
- ✅ Create (POST)
- ✅ Read (GET list and GET by ID)
- ✅ Update (PATCH)
- ✅ Delete (soft delete)
- ✅ Report Generation (CSV export)
- ✅ Bulk Operations (delete, update status, export)
- ✅ Role-Based Access Control

---

## 🔐 Role-Based Access Control

### Access Levels

| Role | View Requests | Create | Edit Own | Edit All | Delete | Reports | Bulk Ops |
|------|--------------|--------|----------|----------|--------|---------|----------|
| **Admin** | All | ✅ | ✅ | ✅ | ✅ | All | ✅ |
| **Director** | All | ✅ | ✅ | ✅ | ✅ | All | ✅ |
| **HOD** | All | ✅ | ✅ | ✅ | ✅ | All | ✅ |
| **Marketing Head Office** | All | ✅ | ✅ | ✅ | ❌ | All | ❌ |
| **Marketing Regional** | Own Location | ✅ | ✅ | Own Location | ❌ | Own Location | ❌ |
| **Staff** | Own Requests | ✅ | ✅ | ❌ | ❌ | Own | ❌ |
| **Non-Staff** | Own Requests | ✅ | ✅ | ❌ | ❌ | Own | ❌ |

---

## 🔄 CRUD Operations by Module

### 1️⃣ Pest Requests

#### **CREATE** - POST `/api/pest-requests`
\`\`\`typescript
// Request Body
{
  "requested_by": "user-uuid",
  "client_id": 123,
  "location_id": 456,
  "description": "Pest control needed in warehouse",
  "priority": "high",
  "status": "pending",
  "department_id": 5,
  "rank_id": 12,
  "contact_person": "John Doe",
  "hod_name": "Jane Smith",
  "requested_service_date": "2025-11-15",
  "services": [
    {
      "service_id": 1,
      "quantity": 2,
      "notes": "Focus on storage areas"
    },
    {
      "custom_service_name": "Termite inspection",
      "quantity": 1,
      "notes": "Comprehensive inspection needed"
    }
  ]
}

// Response
{
  "success": true,
  "data": { /* created request object */ }
}
\`\`\`

#### **READ LIST** - GET `/api/pest-requests`
\`\`\`
GET /api/pest-requests?userId=xxx&userRole=staff

Response:
{
  "success": true,
  "data": [
    {
      "id": 1,
      "status": "pending",
      "priority": "high",
      "client": { "name": "ABC Corp", "email": "..." },
      "location": { "name": "Accra Warehouse", "region": "Greater Accra" },
      "services": [ /* array of services */ ],
      "estimates": [ /* array of estimates */ ]
    }
  ]
}
\`\`\`

#### **READ SINGLE** - GET `/api/pest-requests/[id]`
\`\`\`
GET /api/pest-requests/123

Response:
{
  "success": true,
  "data": {
    "id": 123,
    "status": "approved",
    "client": { /* full client details */ },
    "location": { /* full location details */ },
    "department": { /* department details */ },
    "rank": { /* rank details */ },
    "requested_by_user": { /* user profile */ },
    "assigned_to_user": { /* marketing user profile */ },
    "services": [
      {
        "id": 1,
        "service_id": 5,
        "pest_services": { "name": "Cockroach Control", "category": "pest" },
        "quantity": 2,
        "notes": "Focus on kitchen area"
      }
    ],
    "estimates": [ /* related estimates */ ]
  }
}
\`\`\`

#### **UPDATE** - PATCH `/api/pest-requests/[id]`
\`\`\`typescript
// Request Body (partial update)
{
  "status": "in-progress",
  "assigned_to": "marketing-user-uuid",
  "priority": "urgent",
  "services": [
    {
      "service_id": 1,
      "quantity": 3,
      "notes": "Updated quantity"
    }
  ]
}

// Response
{
  "success": true,
  "data": { /* updated request */ }
}
\`\`\`

#### **DELETE** - DELETE `/api/pest-requests/[id]`
\`\`\`
DELETE /api/pest-requests/123

Response:
{
  "success": true,
  "message": "Pest request cancelled successfully"
}

Note: Soft delete - sets status to "cancelled"
\`\`\`

---

### 2️⃣ Flight Requests

#### **CREATE** - POST `/api/flight-requests`
\`\`\`typescript
{
  "requested_by": "user-uuid",
  "departure_city": "Accra",
  "arrival_city": "Lagos",
  "departure_date": "2025-11-20",
  "return_date": "2025-11-25",
  "passenger_name": "John Doe",
  "purpose": "Business meeting with cocoa suppliers",
  "status": "pending",
  "priority": "high"
}
\`\`\`

#### **READ LIST** - GET `/api/flight-requests`
#### **READ SINGLE** - GET `/api/flight-requests/[id]`
#### **UPDATE** - PATCH `/api/flight-requests/[id]`
#### **DELETE** - DELETE `/api/flight-requests/[id]`

---

### 3️⃣ Hotel Requests

#### **CREATE** - POST `/api/hotel-requests`
\`\`\`typescript
{
  "requested_by": "user-uuid",
  "hotel_name": "Golden Tulip",
  "city": "Kumasi",
  "checkin_date": "2025-11-20",
  "checkout_date": "2025-11-23",
  "guest_name": "Jane Smith",
  "number_of_rooms": 2,
  "purpose": "Regional cocoa conference",
  "status": "pending"
}
\`\`\`

#### **READ LIST** - GET `/api/hotel-requests`
#### **READ SINGLE** - GET `/api/hotel-requests/[id]`
#### **UPDATE** - PATCH `/api/hotel-requests/[id]`
#### **DELETE** - DELETE `/api/hotel-requests/[id]`

---

### 4️⃣ Meeting Requests

#### **CREATE** - POST `/api/meeting-requests` ✨ **NEW**
\`\`\`typescript
{
  "requested_by": "user-uuid",
  "title": "Quarterly Review Meeting",
  "meeting_date": "2025-11-30",
  "meeting_time": "14:00",
  "location": "Head Office Conference Room A",
  "number_of_attendees": 15,
  "purpose": "Q4 performance review and planning",
  "status": "pending"
}
\`\`\`

#### **READ LIST** - GET `/api/meeting-requests`
#### **READ SINGLE** - GET `/api/meeting-requests/[id]` ✨ **NEW**
#### **UPDATE** - PATCH `/api/meeting-requests/[id]` ✨ **NEW**
#### **DELETE** - DELETE `/api/meeting-requests/[id]` ✨ **NEW**

---

### 5️⃣ Card Requests

#### **CREATE** - POST `/api/card-requests` ✨ **NEW**
\`\`\`typescript
{
  "requested_by": "user-uuid",
  "card_type": "Business Card",
  "cardholder_name": "John Doe",
  "department": "Marketing",
  "purpose": "New employee needs business cards",
  "quantity": 500,
  "status": "pending"
}
\`\`\`

#### **READ LIST** - GET `/api/card-requests`
#### **READ SINGLE** - GET `/api/card-requests/[id]` ✨ **NEW**
#### **UPDATE** - PATCH `/api/card-requests/[id]` ✨ **NEW**
#### **DELETE** - DELETE `/api/card-requests/[id]` ✨ **NEW**

---

## 📊 Report Generation

### Generate Reports with Filtering

All request types support report generation with CSV export:

\`\`\`
GET /api/reports/pest-requests?startDate=2025-10-01&endDate=2025-10-31&status=approved&location_id=5&format=csv
GET /api/reports/flight-requests?startDate=2025-10-01&endDate=2025-10-31&format=json
GET /api/reports/hotel-requests?status=pending&format=csv
GET /api/reports/meeting-requests?startDate=2025-11-01&format=json
GET /api/reports/card-requests?status=completed&format=csv
\`\`\`

### Query Parameters

| Parameter | Description | Example |
|-----------|-------------|---------|
| `startDate` | Filter from date (ISO format) | `2025-10-01` |
| `endDate` | Filter to date (ISO format) | `2025-10-31` |
| `status` | Filter by status | `pending`, `approved`, `completed` |
| `location_id` | Filter by location (pest requests only) | `5` |
| `format` | Output format | `json`, `csv` |

### JSON Response Format

\`\`\`json
{
  "success": true,
  "data": [ /* array of requests */ ],
  "summary": {
    "total": 45,
    "by_status": {
      "pending": 12,
      "approved": 20,
      "completed": 10,
      "cancelled": 3
    },
    "by_priority": {
      "low": 15,
      "medium": 20,
      "high": 10
    },
    "date_range": {
      "start": "2025-10-01",
      "end": "2025-10-31"
    }
  }
}
\`\`\`

### CSV Export

When `format=csv`, the response is a downloadable CSV file with headers:

**Pest Requests CSV:**
\`\`\`
ID,Request Date,Client,Location,Department,Rank,Contact Person,Status,Priority,Services Count,Requested By,Assigned To,Description
1,2025-10-15,ABC Corp,Accra Warehouse,Operations,Manager,John Doe,approved,high,3,Jane Smith,Mark Johnson,"Cockroach infestation in storage"
\`\`\`

**Flight Requests CSV:**
\`\`\`
ID,Request Date,Departure Date,Return Date,From,To,Passenger Name,Purpose,Status,Requested By
\`\`\`

---

## 🔧 Bulk Operations

### Bulk Actions Endpoint

**POST** `/api/bulk-operations/requests`

⚠️ **Requires:** Admin, Director, or HOD role

### Bulk Delete (Soft Delete)

\`\`\`typescript
POST /api/bulk-operations/requests
{
  "action": "delete",
  "module": "pest-requests",
  "ids": [1, 2, 3, 4, 5]
}

Response:
{
  "success": true,
  "message": "Successfully cancelled 5 requests",
  "affected_ids": [1, 2, 3, 4, 5]
}
\`\`\`

### Bulk Update Status

\`\`\`typescript
POST /api/bulk-operations/requests
{
  "action": "update_status",
  "module": "flight-requests",
  "ids": [10, 11, 12],
  "status": "approved"
}

Response:
{
  "success": true,
  "message": "Successfully updated 3 requests to status: approved",
  "affected_ids": [10, 11, 12]
}
\`\`\`

### Bulk Export

\`\`\`typescript
POST /api/bulk-operations/requests
{
  "action": "export",
  "module": "hotel-requests",
  "ids": [20, 21, 22, 23, 24]
}

Response: CSV file download
\`\`\`

### Supported Modules

- `pest-requests`
- `flight-requests`
- `hotel-requests`
- `meeting-requests`
- `card-requests`

---

## 🎯 Usage Examples

### Example 1: Create Pest Request with Multiple Services

\`\`\`typescript
const response = await fetch('/api/pest-requests', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    requested_by: currentUser.id,
    client_id: 123,
    location_id: 456,
    description: 'Comprehensive pest control needed',
    priority: 'high',
    status: 'pending',
    services: [
      { service_id: 1, quantity: 2, notes: 'Cockroach control' },
      { service_id: 5, quantity: 1, notes: 'Rodent control' },
      { custom_service_name: 'Bed bug treatment', quantity: 1 }
    ]
  })
});

const data = await response.json();
if (data.success) {
  console.log('Request created:', data.data.id);
}
\`\`\`

### Example 2: Get Request Details

\`\`\`typescript
const response = await fetch('/api/pest-requests/123');
const { success, data } = await response.json();

if (success) {
  console.log('Request:', data.id);
  console.log('Status:', data.status);
  console.log('Services:', data.services.length);
  console.log('Client:', data.client.name);
}
\`\`\`

### Example 3: Update Request Status

\`\`\`typescript
const response = await fetch('/api/flight-requests/45', {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    status: 'approved',
    assigned_to: marketingUserId
  })
});

const { success, data } = await response.json();
\`\`\`

### Example 4: Generate Monthly Report

\`\`\`typescript
const startDate = '2025-10-01';
const endDate = '2025-10-31';

// Get JSON data
const response = await fetch(
  `/api/reports/pest-requests?startDate=${startDate}&endDate=${endDate}&format=json`
);
const { data, summary } = await response.json();

console.log(`Total requests: ${summary.total}`);
console.log('By status:', summary.by_status);

// Download CSV
window.location.href = `/api/reports/pest-requests?startDate=${startDate}&endDate=${endDate}&format=csv`;
\`\`\`

### Example 5: Bulk Approve Requests

\`\`\`typescript
const selectedIds = [10, 11, 12, 13, 14];

const response = await fetch('/api/bulk-operations/requests', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    action: 'update_status',
    module: 'pest-requests',
    ids: selectedIds,
    status: 'approved'
  })
});

const { success, message } = await response.json();
if (success) {
  alert(message); // "Successfully updated 5 requests to status: approved"
}
\`\`\`

---

## 🚀 Testing the APIs

### Using cURL

\`\`\`bash
# Create a pest request
curl -X POST http://localhost:3000/api/pest-requests \
  -H "Content-Type: application/json" \
  -d '{
    "requested_by": "user-id",
    "client_id": 1,
    "description": "Test request",
    "priority": "medium",
    "status": "pending"
  }'

# Get all requests
curl http://localhost:3000/api/pest-requests

# Get specific request
curl http://localhost:3000/api/pest-requests/1

# Update request
curl -X PATCH http://localhost:3000/api/pest-requests/1 \
  -H "Content-Type: application/json" \
  -d '{"status": "approved"}'

# Delete request
curl -X DELETE http://localhost:3000/api/pest-requests/1

# Generate report
curl "http://localhost:3000/api/reports/pest-requests?startDate=2025-10-01&endDate=2025-10-31&format=csv" \
  --output report.csv
\`\`\`

### Using Postman

1. **Collection Setup:**
   - Base URL: `http://localhost:3000` or your production URL
   - Add authentication headers if needed

2. **Test Each Endpoint:**
   - Import the cURL commands as Postman requests
   - Create environment variables for common values (user IDs, request IDs)
   - Test all CRUD operations for each module

---

## 📝 Error Handling

All endpoints return consistent error responses:

\`\`\`json
{
  "error": "Error message description",
  "status": 400
}
\`\`\`

### Common Error Codes

| Code | Meaning | Example |
|------|---------|---------|
| 400 | Bad Request | Invalid input data |
| 401 | Unauthorized | Not authenticated |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Request ID doesn't exist |
| 500 | Server Error | Database or server issue |

---

## ✅ Implementation Summary

### What's Been Implemented

✅ **All CRUD Operations:**
- 5 modules × 4 operations (Create, Read, Update, Delete) = 20 endpoints

✅ **Individual Routes ([id]):**
- GET by ID for detailed view
- PATCH for updates
- DELETE for soft delete
- All with role-based access control

✅ **POST Handlers Added:**
- ✨ Meeting requests (was missing)
- ✨ Card requests (was missing)

✅ **Report Generation:**
- 5 report endpoints (one per module)
- JSON and CSV export formats
- Date range filtering
- Status filtering
- Summary statistics

✅ **Bulk Operations:**
- Bulk delete (soft delete)
- Bulk status update
- Bulk CSV export
- Admin-only access

✅ **Role-Based Security:**
- Authorization checks in all routes
- Location-based filtering for regional users
- Owner-only access for staff users

---

## 🎓 Next Steps

### For Frontend Development

1. **Create Detail View Pages:**
   - `app/dashboard/pest-requests/[id]/page.tsx`
   - Display all request details with edit/delete buttons
   - Show services, estimates, status history

2. **Add Action Buttons:**
   - Edit button → Navigate to edit form
   - Delete button → Confirm and call DELETE endpoint
   - Download button → Generate PDF or CSV
   - Generate Report button → Navigate to reports page

3. **Build Report Dashboard:**
   - Date range picker
   - Status filter dropdown
   - Location filter (for allowed roles)
   - Export to CSV button
   - Display summary statistics

4. **Implement Bulk Selection:**
   - Checkbox column in data tables
   - "Select All" checkbox in header
   - Bulk action dropdown (Delete, Approve, Export)
   - Confirmation dialogs for bulk operations

### For Testing

1. **Create Test Data:**
   - Run Script 33 (populate ranks)
   - Run Script 34 (add pest_requests columns and services table)
   - Create sample requests via API or UI

2. **Test CRUD Operations:**
   - Create requests for each module
   - View individual request details
   - Update request status and fields
   - Delete requests (verify soft delete)

3. **Test Role-Based Access:**
   - Log in as different roles
   - Verify visibility restrictions
   - Test edit/delete permissions
   - Confirm location-based filtering

4. **Test Reports:**
   - Generate reports with various filters
   - Download CSV files
   - Verify summary statistics

5. **Test Bulk Operations:**
   - Select multiple requests
   - Bulk status update
   - Bulk delete
   - Bulk export

---

## 📞 API Endpoints Reference

### Pest Requests
- `POST /api/pest-requests` - Create
- `GET /api/pest-requests` - List
- `GET /api/pest-requests/[id]` - View
- `PATCH /api/pest-requests/[id]` - Update
- `DELETE /api/pest-requests/[id]` - Delete
- `GET /api/reports/pest-requests` - Report

### Flight Requests
- `POST /api/flight-requests` - Create
- `GET /api/flight-requests` - List
- `GET /api/flight-requests/[id]` - View
- `PATCH /api/flight-requests/[id]` - Update
- `DELETE /api/flight-requests/[id]` - Delete
- `GET /api/reports/flight-requests` - Report

### Hotel Requests
- `POST /api/hotel-requests` - Create
- `GET /api/hotel-requests` - List
- `GET /api/hotel-requests/[id]` - View
- `PATCH /api/hotel-requests/[id]` - Update
- `DELETE /api/hotel-requests/[id]` - Delete
- `GET /api/reports/hotel-requests` - Report

### Meeting Requests
- `POST /api/meeting-requests` - Create ✨
- `GET /api/meeting-requests` - List
- `GET /api/meeting-requests/[id]` - View ✨
- `PATCH /api/meeting-requests/[id]` - Update ✨
- `DELETE /api/meeting-requests/[id]` - Delete ✨
- `GET /api/reports/meeting-requests` - Report

### Card Requests
- `POST /api/card-requests` - Create ✨
- `GET /api/card-requests` - List
- `GET /api/card-requests/[id]` - View ✨
- `PATCH /api/card-requests/[id]` - Update ✨
- `DELETE /api/card-requests/[id]` - Delete ✨
- `GET /api/reports/card-requests` - Report

### Bulk Operations
- `POST /api/bulk-operations/requests` - Bulk actions

---

**Total Endpoints:** 31 (6 per module × 5 modules + 1 bulk endpoint)
**New Endpoints:** 11 ([id] routes for meeting and card requests + POST handlers)
**Report Endpoints:** 5 (one per module with CSV export)

✨ **All request modules now have complete CRUD functionality with role-based access control, report generation, and bulk operations!**
