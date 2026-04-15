# Accounts Module - API Quick Reference

## Invoice APIs

### GET /api/invoices
**Purpose:** List all invoices with location filtering

**Headers:**
- Authentication via Supabase session (automatic)

**Response:**
\`\`\`json
{
  "success": true,
  "invoices": [
    {
      "id": "uuid",
      "invoice_number": "INV-1234567890-ABC12",
      "invoice_date": "2025-01-15",
      "due_date": "2025-02-14",
      "total_amount": 5000,
      "status": "pending",
      "client": {
        "name": "Client Name",
        "email": "client@example.com",
        "phone": "+233..."
      },
      "location": {
        "name": "Kumasi Branch",
        "region": "Ashanti",
        "type": "branch"
      },
      "prepared_by_user": {
        "full_name": "John Doe",
        "email": "john@company.com"
      }
    }
  ]
}
\`\`\`

---

### POST /api/invoices
**Purpose:** Create new invoice from estimate or manually

**Request Body (from estimate):**
\`\`\`json
{
  "estimate_id": "uuid-of-approved-estimate",
  "payment_terms": 30,
  "notes": "Payment due within 30 days"
}
\`\`\`

**Request Body (manual):**
\`\`\`json
{
  "client_id": "uuid-of-client",
  "total_amount": 5000,
  "invoice_date": "2025-01-15",
  "payment_terms": 30,
  "notes": "Custom invoice"
}
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "id": "uuid",
    "invoice_number": "INV-1234567890-ABC12",
    "invoice_date": "2025-01-15",
    "due_date": "2025-02-14",
    "total_amount": 5000,
    "status": "pending",
    "location_id": "uuid",
    "prepared_by": "uuid"
  }
}
\`\`\`

---

### GET /api/invoices/pending
**Purpose:** List approved estimates awaiting invoice creation

**Response:**
\`\`\`json
{
  "pending_invoices": [
    {
      "estimate_id": "uuid",
      "estimate_number": "EST-123",
      "total_cost": 5000,
      "created_at": "2025-01-10T...",
      "request": {
        "id": "uuid",
        "request_number": "REQ-456",
        "service_type": "Termite Control",
        "location": {
          "name": "Kumasi Branch",
          "type": "branch"
        }
      },
      "client": {
        "name": "Client Name",
        "email": "client@example.com",
        "phone": "+233..."
      }
    }
  ],
  "count": 5
}
\`\`\`

---

### GET /api/invoices/overdue?threshold=30
**Purpose:** Director/HOD escalation report for overdue invoices

**Query Parameters:**
- `threshold` (optional): Minimum days overdue (default: 30)

**Access:** Director, HOD, Accounts roles only

**Response:**
\`\`\`json
{
  "invoices": [
    {
      "id": "uuid",
      "invoice_number": "INV-123",
      "total_amount": 5000,
      "due_date": "2024-12-15",
      "status": "pending",
      "client": {...},
      "location": {...},
      "daysOverdue": 45,
      "totalPaid": 0,
      "outstandingAmount": 5000,
      "remindersSent": 3
    }
  ],
  "summary": {
    "totalCount": 12,
    "totalOverdue": 60000,
    "averageDaysOverdue": 38,
    "thresholdDays": 30
  },
  "byLocation": {
    "Kumasi Branch": {
      "count": 5,
      "totalOverdue": 25000,
      "invoices": [...]
    },
    "Accra Branch": {
      "count": 7,
      "totalOverdue": 35000,
      "invoices": [...]
    }
  }
}
\`\`\`

---

## Payment Reminder APIs

### GET /api/payment-reminders?invoice_id=uuid&status=sent
**Purpose:** List payment reminders with filtering

**Query Parameters:**
- `invoice_id` (optional): Filter by specific invoice
- `status` (optional): Filter by status (pending/sent/failed)
- `reminder_type` (optional): Filter by type (before_due/on_due/overdue_7/overdue_14/overdue_30/manual)

**Response:**
\`\`\`json
{
  "reminders": [
    {
      "id": "uuid",
      "invoice_id": "uuid",
      "reminder_type": "overdue_7",
      "scheduled_for": "2025-01-22T00:00:00Z",
      "sent_at": "2025-01-22T08:00:00Z",
      "method": "email",
      "status": "sent",
      "notes": "Automated overdue_7 reminder",
      "invoices": {
        "invoice_number": "INV-123",
        "total_amount": 5000,
        "due_date": "2025-01-15",
        "clients": {
          "name": "Client Name",
          "email": "client@example.com"
        }
      },
      "user_profiles": {
        "full_name": "John Doe"
      }
    }
  ]
}
\`\`\`

---

### POST /api/payment-reminders
**Purpose:** Send manual payment reminder

**Request Body:**
\`\`\`json
{
  "invoice_id": "uuid-of-invoice",
  "method": "email",
  "notes": "Manual follow-up requested by manager"
}
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "reminder": {
    "id": "uuid",
    "invoice_id": "uuid",
    "reminder_type": "manual",
    "scheduled_for": "2025-01-20T10:30:00Z",
    "sent_at": "2025-01-20T10:30:00Z",
    "sent_by": "uuid",
    "method": "email",
    "status": "sent",
    "notes": "Manual follow-up requested by manager"
  },
  "message": "Manual reminder sent successfully via email"
}
\`\`\`

---

## Automated Processing API

### POST /api/cron/process-payment-reminders
**Purpose:** Process automated payment reminders (scheduled job)

**Schedule:** Daily at 8 AM (configured in cron)

**Request:** Empty body (no parameters needed)

**Response:**
\`\`\`json
{
  "success": true,
  "reminders_processed": 15,
  "reminders": [
    {
      "id": "uuid",
      "invoice_id": "uuid",
      "reminder_type": "overdue_7",
      "scheduled_for": "2025-01-22T00:00:00Z",
      "method": "email",
      "status": "pending",
      "notes": "Automated overdue_7 reminder for invoice INV-123"
    }
  ]
}
\`\`\`

**Or if no reminders due:**
\`\`\`json
{
  "success": true,
  "reminders_processed": 0,
  "message": "No reminders to process today"
}
\`\`\`

---

## Common Error Responses

### 401 Unauthorized
\`\`\`json
{
  "error": "Unauthorized"
}
\`\`\`

### 403 Forbidden
\`\`\`json
{
  "error": "Unauthorized to send reminder for this invoice"
}
\`\`\`

### 404 Not Found
\`\`\`json
{
  "success": false,
  "error": "Invoice not found"
}
\`\`\`

### 400 Bad Request
\`\`\`json
{
  "success": false,
  "error": "Invoice already exists for this estimate"
}
\`\`\`

### 500 Internal Server Error
\`\`\`json
{
  "success": false,
  "error": "Failed to create invoice"
}
\`\`\`

---

## Testing Examples

### Test Invoice Creation from Estimate
\`\`\`bash
curl -X POST http://localhost:3000/api/invoices \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{
    "estimate_id": "123e4567-e89b-12d3-a456-426614174000",
    "payment_terms": 30,
    "notes": "Payment due within 30 days"
  }'
\`\`\`

### Test Manual Invoice Creation
\`\`\`bash
curl -X POST http://localhost:3000/api/invoices \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{
    "client_id": "123e4567-e89b-12d3-a456-426614174001",
    "total_amount": 5000,
    "payment_terms": 15,
    "notes": "Rush order - 15 days payment terms"
  }'
\`\`\`

### Test Manual Reminder
\`\`\`bash
curl -X POST http://localhost:3000/api/payment-reminders \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{
    "invoice_id": "123e4567-e89b-12d3-a456-426614174002",
    "method": "email",
    "notes": "Client requested additional reminder"
  }'
\`\`\`

### Test Automated Reminders (Cron)
\`\`\`bash
curl -X POST http://localhost:3000/api/cron/process-payment-reminders \
  -H "Content-Type: application/json"
\`\`\`

### Test Overdue Report
\`\`\`bash
# All invoices 30+ days overdue
curl http://localhost:3000/api/invoices/overdue?threshold=30 \
  -H "Cookie: your-session-cookie"

# All invoices 7+ days overdue
curl http://localhost:3000/api/invoices/overdue?threshold=7 \
  -H "Cookie: your-session-cookie"
\`\`\`

### Test Payment Reminders List
\`\`\`bash
# All reminders for specific invoice
curl http://localhost:3000/api/payment-reminders?invoice_id=123e4567-e89b-12d3-a456-426614174002 \
  -H "Cookie: your-session-cookie"

# All sent reminders
curl http://localhost:3000/api/payment-reminders?status=sent \
  -H "Cookie: your-session-cookie"

# All overdue_7 reminders
curl http://localhost:3000/api/payment-reminders?reminder_type=overdue_7 \
  -H "Cookie: your-session-cookie"
\`\`\`

---

## Access Control Summary

| Endpoint | Regional Accounts | Head Office | Director/HOD |
|----------|------------------|-------------|--------------|
| GET /api/invoices | Own location | All locations | All locations |
| POST /api/invoices | Own location | All locations | N/A |
| GET /api/invoices/pending | Own location | All locations | All locations |
| GET /api/invoices/overdue | N/A | All locations | All locations |
| GET /api/payment-reminders | Own location | All locations | All locations |
| POST /api/payment-reminders | Own location | All locations | N/A |
| POST /api/cron/process-payment-reminders | N/A | System only | N/A |

---

## Notes

- All dates are in ISO 8601 format (YYYY-MM-DD or YYYY-MM-DDTHH:MM:SSZ)
- Authentication is handled via Supabase session cookies (automatic in browser)
- Location filtering is automatic based on user's profile
- Invoice numbers are auto-generated in format: INV-{timestamp}-{random}
- Default payment terms: 30 days
- Reminders are sent only once per type per invoice (no duplicates)
- Email/SMS integration is TODO - currently only logs (marked in code)
