# Non-Staff MoMo Payment Implementation

## Overview
Implemented Mobile Money (MoMo) payment functionality for non-staff users to pay their pest request invoices directly from their pest request view page.

## Changes Made

### 1. Enhanced Pest Request API (`app/api/pest-requests/[id]/route.ts`)

**Added Invoice Data to Response:**
- Modified estimate query to include invoice relationship using FK join
- Returns full invoice details (id, invoice_number, total_amount, status, created_at)
- Added computed fields: `has_estimate`, `has_invoice`, direct `invoice` reference
- Non-staff users can now see their estimate → invoice → payment status

**Query Enhancement:**
\`\`\`typescript
supabase.from("estimates_table").select(`
  id, 
  estimate_number, 
  created_at,
  total_amount,
  status,
  invoice_generated,
  invoices!invoices_estimate_id_fkey(
    id,
    invoice_number,
    total_amount,
    status,
    created_at
  )
`).eq("pest_request_id", id).single()
\`\`\`

### 2. Updated Pest Request Detail Page (`app/dashboard/pest-requests/[id]/page.tsx`)

**New Features for Non-Staff Users:**

#### A. Estimate & Payment Information Card
- Shows when `request.is_from_non_staff === true` and user role is 'client'
- Displays estimate/invoice number, total amount, status, created date
- Three states handled:
  1. **No Estimate**: Shows "Request Under Review" message
  2. **Estimate Generated (No Invoice)**: Shows "Awaiting Invoice" message
  3. **Invoice Ready**: Shows payment button and status

#### B. MoMo Payment Dialog
- **Provider Selection**: Dropdown for MTN, Vodafone, AirtelTigo
- **Phone Number Input**: 10-digit mobile money phone number
- **Amount Display**: Shows total invoice amount prominently
- **Secure Payment**: Integrates with existing `/api/payments/momo/initiate` endpoint

#### C. Payment Flow
\`\`\`
Non-Staff User → View Pest Request → See Invoice → Click "Pay via MoMo" 
→ Select Provider → Enter Phone → Initiate Payment → Receive MoMo Prompt
→ Approve on Phone → Payment Recorded → Status Updated
\`\`\`

**New State Variables:**
\`\`\`typescript
const [showPaymentDialog, setShowPaymentDialog] = useState(false)
const [phoneNumber, setPhoneNumber] = useState("")
const [momoProvider, setMomoProvider] = useState<"mtn" | "vodafone" | "airteltigo">("mtn")
const [processing, setProcessing] = useState(false)
\`\`\`

**New Handler Function:**
\`\`\`typescript
const handleMoMoPayment = async () => {
  // Validates phone number
  // Calls /api/payments/momo/initiate
  // Shows success/error toast
  // Refreshes page after successful payment
}
\`\`\`

### 3. UI Components Added

**Imports:**
- `Input` - for phone number entry
- `Select`, `SelectContent`, `SelectItem`, `SelectTrigger`, `SelectValue` - for provider selection

**Payment Status Display:**
- **Awaiting Payment**: Green gradient card with "Pay via Mobile Money" button
- **Paid**: Success message with checkmark
- **Pending Invoice**: Disabled state with explanation

## User Journey

### Non-Staff User Experience

1. **Submit Request**
   - Non-staff user creates pest request via public form
   - Request assigned to regional marketing office

2. **Marketing Processing**
   - Regional marketing claims and processes request
   - Generates estimate with chemicals and pricing
   - Sends to accounts for invoice generation

3. **View Estimate**
   - Non-staff user logs in, views "My Service Requests"
   - Clicks on pest request to see details
   - Sees estimate card showing total amount and status

4. **Invoice Generated**
   - Accounts team converts estimate to invoice
   - Pest request view automatically shows "Pay via MoMo" button
   - Total amount displayed prominently

5. **Make Payment**
   - User clicks "Pay via Mobile Money" button
   - Selects provider (MTN/Vodafone/AirtelTigo)
   - Enters registered phone number
   - Clicks "Initiate Payment"
   - Receives MoMo prompt on phone
   - Approves payment using PIN
   - Payment status updates automatically

6. **Payment Complete**
   - Invoice status changes to "paid"
   - Success message displayed
   - Request workflow updated

## Integration Points

### Existing APIs Used
- **`/api/payments/momo/initiate`** - Payment initiation endpoint
  - Accepts: `invoiceId`, `phoneNumber`, `provider`, `customerEmail`, `customerName`
  - Returns: `transactionId`, `status`, `message`
  - Handles provider detection and validation

### Database Schema
No schema changes required - uses existing tables:
- `pest_requests` - stores request data
- `estimates_table` - stores estimate data
- `invoices` - stores invoice data (linked via `estimate_id` FK)
- `payments` - stores payment records (linked via `invoice_id` FK)

## Security & Access Control

### Role-Based Access
- **Non-Staff (Client Role)**: Can view only their own requests and make payments
- **Marketing Staff**: Cannot see payment section (staff-only workflow)
- **Accounts Team**: Manages invoice generation (prerequisite for payment)

### Validation
- Phone number length validation (10 digits)
- Provider selection required
- Invoice status check (prevents double payment)
- User authentication required

## Error Handling

### User-Facing Errors
- Invalid phone number → Toast notification
- Payment initiation failure → Descriptive error message
- Network errors → Generic failure message with retry option

### API Response Handling
\`\`\`typescript
if (result.success) {
  toast({ title: "Payment Initiated", description: "Check your phone" })
  // Auto-refresh after 3 seconds
} else {
  toast({ title: "Payment Failed", description: error.message, variant: "destructive" })
}
\`\`\`

## Testing Scenarios

### Scenario 1: Non-Staff User - No Estimate
- **Expected**: Shows "Request Under Review" card
- **Action**: No payment button visible

### Scenario 2: Non-Staff User - Estimate Generated, No Invoice
- **Expected**: Shows estimate details with "Invoice Generation Pending" message
- **Action**: Payment button disabled

### Scenario 3: Non-Staff User - Invoice Ready
- **Expected**: Shows invoice details with green "Pay via MoMo" button
- **Action**: Clicking opens payment dialog

### Scenario 4: Successful Payment
- **Expected**: Payment dialog → Select provider → Enter phone → Initiate
- **Result**: Success toast, page refresh, invoice status = "paid"

### Scenario 5: Already Paid Invoice
- **Expected**: Shows "Payment Complete" success message
- **Action**: No payment button, payment history visible

## Future Enhancements

### Phase 2 Features (Not Implemented)
- Payment history view for non-staff users
- Email receipt after successful payment
- SMS notifications for payment status
- Partial payment support
- Payment reminders for overdue invoices
- Multiple payment methods (bank transfer, card)

### Monitoring & Analytics
- Track payment conversion rates
- Monitor provider success rates
- Identify payment failures and reasons
- Generate payment reports by region/period

## Related Documentation
- `NON_STAFF_REQUEST_SYSTEM.md` - Non-staff request workflow
- `COMPLETE_WORKFLOW_IMPLEMENTATION.md` - Overall workflow system
- `API_REFERENCE_ACCOUNTS.md` - Invoice and payment APIs
- MoMo service documentation in `lib/momo/payment-service.ts`

## Implementation Date
November 2024

## Status
✅ **Complete** - Non-staff users can now pay invoices via Mobile Money directly from their pest request view page.
