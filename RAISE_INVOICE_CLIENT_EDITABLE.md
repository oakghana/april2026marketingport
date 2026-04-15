# RAISE INVOICE PAGE - CLIENT INFO EDITABLE UPDATE

## ✅ CHANGES IMPLEMENTED

### 1. Client Information - NOW EDITABLE
**Location**: Top section of Raise Invoice form

**Before**: Read-only text display
- Client Name (static)
- Email Address (static)
- Phone Number (static)

**After**: Editable input fields
- ✅ Client Name (editable, required) - Input field with white background
- ✅ Email Address (editable, email type) - Input field with validation
- ✅ Phone Number (editable) - Input field for phone format

**Features**:
- Auto-populated from estimate when selected
- Accounts staff can modify before generating invoice
- Client name is required (validation added)
- Changes are saved with the invoice

### 2. Service Items - FULLY GREYED OUT FOR MARKETING ROWS
**Location**: Service Items table

**Marketing Items** (from estimate's chemicals_used):
- ✅ ALL fields disabled (Against, JCR No, Chemical, UOM, Quantity, Rate)
- ✅ Grey background (bg-gray-100)
- ✅ Grey text color (text-gray-600)
- ✅ Cursor shows not-allowed
- ✅ Row background is light grey (bg-gray-50)
- ✅ Delete button replaced with "Marketing Item" label
- ✅ Cannot be edited or deleted

**Accounts-Added Items** (new rows):
- ✅ All fields editable (white background)
- ✅ Can add new rows with "Add Row" button
- ✅ Can delete with trash icon
- ✅ Fully customizable

### 3. Visual Distinction
- **Marketing rows**: Grey background with "Marketing Item" text in Action column
- **Accounts rows**: White background with red trash delete button
- Clear visual separation between locked and editable content

## 📋 HOW IT WORKS

### When Estimate is Selected:
1. Client information auto-fills into editable inputs:
   \`\`\`typescript
   setEditableClientName(estimate.client_name || "")
   setEditableClientEmail(estimate.client_email || "")
   setEditableClientPhone(estimate.client_phone || "")
   \`\`\`

2. Service items populate with marketing items greyed out:
   - First N rows = Marketing items (locked, grey)
   - Any additional rows = Accounts items (editable, white)

### When Submitting Invoice:
1. Validates client name is filled
2. Uses edited client information:
   \`\`\`javascript
   client_name: editableClientName,
   client_email: editableClientEmail,
   client_phone: editableClientPhone,
   \`\`\`
3. Includes all line items (marketing + accounts-added)
4. Creates invoice with updated client details

## 🎯 USE CASES

### Use Case 1: Correct Staff Request Name
**Scenario**: Estimate shows "Joseph Marketing (Staff Request)" but needs formal name

**Steps**:
1. Select estimate
2. Edit "Client Name" from "Joseph Marketing (Staff Request)" to "Oak Integrated Services Ltd"
3. Add proper email and phone
4. Add additional line items if needed (accounts rows)
5. Submit invoice

**Result**: Invoice generated with corrected client information

### Use Case 2: Update Missing Contact Info
**Scenario**: Estimate has client name but missing email/phone

**Steps**:
1. Select estimate
2. Client name auto-fills
3. Add/edit email address
4. Add/edit phone number
5. Marketing items remain locked (greyed out)
6. Submit invoice

**Result**: Complete client contact information in invoice

### Use Case 3: Add Accounts-Specific Items
**Scenario**: Need to add transportation or extra charges

**Steps**:
1. Select estimate
2. Marketing items show greyed out (cannot modify)
3. Click "Add Row" button
4. New white row appears (fully editable)
5. Fill in: Against, JCR No, Chemical, UOM, Quantity, Rate
6. Can add multiple accounts rows
7. Submit invoice

**Result**: Invoice includes both marketing items and accounts additions

## ⚠️ IMPORTANT NOTES

### What Accounts CAN Edit:
- ✅ Client Name (required)
- ✅ Client Email
- ✅ Client Phone
- ✅ Invoice Date
- ✅ Terms of Payment
- ✅ Customer Number
- ✅ Comments
- ✅ Add new line items (accounts rows)
- ✅ Edit accounts-added line items

### What Accounts CANNOT Edit:
- ❌ Marketing line items (greyed out)
  - Against field
  - JCR Number
  - Chemical name
  - UOM (Unit of Measure)
  - Quantity
  - Rate
- ❌ Estimate Number (read-only)
- ❌ Estimate's JCR Number (read-only)
- ❌ Location (read-only)
- ❌ Discount Percentage (from marketing, read-only)
- ❌ Commission Rate (from marketing, read-only)
- ❌ Delete marketing rows

## 🔍 VISUAL GUIDE

### Client Information Section:
\`\`\`
┌─────────────────────────────────────────────────────┐
│ CLIENT INFORMATION (Editable)                       │
├─────────────────────────────────────────────────────┤
│ Client Name *        Email Address      Phone       │
│ [Editable Input]     [Editable Input]   [Editable] │
├─────────────────────────────────────────────────────┤
│ Estimate #: EST-XXX  JCR #: jdd-xxx  Location: HO  │
│ (Grey boxes - read only)                            │
└─────────────────────────────────────────────────────┘
\`\`\`

### Service Items Table:
\`\`\`
┌────────────────────────────────────────────────────────────┐
│  Against | JCR# | Chemical | UOM | Qty | Rate | Action    │
├────────────────────────────────────────────────────────────┤
│ [GREY - LOCKED] Marketing Item 1        | Marketing Item  │ ← Marketing
│ [GREY - LOCKED] Marketing Item 2        | Marketing Item  │ ← Marketing
│ [WHITE - EDITABLE] Accounts Item 1      | [Delete 🗑️]     │ ← Accounts
│ [WHITE - EDITABLE] Accounts Item 2      | [Delete 🗑️]     │ ← Accounts
└────────────────────────────────────────────────────────────┘
                      [+ Add Row]
\`\`\`

## 🚀 TESTING CHECKLIST

- [x] Client name input is editable
- [x] Client email input is editable
- [x] Client phone input is editable
- [x] Client name validation works (required)
- [x] Marketing rows are fully greyed out
- [x] Marketing rows cannot be edited
- [x] Marketing rows cannot be deleted
- [x] Accounts can add new rows
- [x] Accounts rows are fully editable
- [x] Accounts rows can be deleted
- [x] Invoice saves with edited client information
- [x] Line items include both marketing and accounts items

## 📝 FILES MODIFIED

- `app/dashboard/invoices/raise/page.tsx`
  - Added state for editable client fields
  - Made client info section use Input components
  - Made ALL marketing row fields disabled
  - Updated submit handler to use edited client info
  - Added client name validation

## ✨ BENEFITS

1. **Flexibility**: Accounts can correct/complete client information
2. **Data Integrity**: Marketing items protected from accidental changes
3. **Clear Visual**: Easy to distinguish locked vs editable content
4. **Validation**: Ensures required information is present
5. **Audit Trail**: Original estimate data preserved, invoice has updated info
