# 🔗 Admin Lookup Architecture

## System Integration Overview

\`\`\`
┌─────────────────────────────────────────────────────────────────┐
│                    Admin Lookup Dashboard                        │
│               /dashboard/admin/lookup/page.tsx                   │
└───────────────────────┬─────────────────────────────────────────┘
                        │
        ┌───────────────┴───────────────┐
        │    7 Lookup Categories        │
        └───────────────┬───────────────┘
                        │
        ┌───────────────┴───────────────────────────────────┐
        │                                                    │
┌───────▼────────┐  ┌───────▼────────┐  ┌──────▼─────────┐
│   Existing     │  │     NEW!       │  │    Existing    │
│   Lookups      │  │   Lookups      │  │    Lookups     │
└────────────────┘  └────────────────┘  └────────────────┘
        │                    │                    │
        │                    │                    │
┌───────▼─────────────────────▼──────────────────▼────────┐
│                   API Routes                             │
├──────────────────────────────────────────────────────────┤
│  /api/admin/lookup/chemicals                             │
│  /api/admin/lookup/pest-services                         │
│  /api/admin/lookup/facility-types                        │
│  /api/admin/lookup/ranks                                 │
│  /api/lookup/departments          ✨ CONNECTED           │
│  /api/lookup/locations            ✨ CONNECTED           │
│  /api/admin/lookup/clients                               │
└──────────────────────┬───────────────────────────────────┘
                       │
┌──────────────────────▼───────────────────────────────────┐
│                  Supabase Tables                         │
├──────────────────────────────────────────────────────────┤
│  chemicals                                               │
│  pest_services                                           │
│  facility_types                                          │
│  ranks                                                   │
│  departments              ✨ READY FOR 9 QCC DEPTS      │
│  locations                ✨ READY FOR 21 GHANA LOCS    │
│  clients                                                 │
└──────────────────────────────────────────────────────────┘
\`\`\`

---

## 🔄 Data Flow

### Read Operations (GET)
\`\`\`
User clicks "Departments" tab
    ↓
Frontend: app/dashboard/admin/lookup/page.tsx
    ↓
API Call: fetch("/api/lookup/departments")
    ↓
Backend: app/api/lookup/departments/route.ts
    ↓
Supabase Query: SELECT id, name, description FROM departments
    ↓
Response: { departments: [...] }
    ↓
Frontend renders table with all departments
\`\`\`

### Create Operations (POST)
\`\`\`
User clicks "Add Item" button
    ↓
User fills form (name, description)
    ↓
Frontend validates input
    ↓
API Call: fetch("/api/lookup/departments", { method: "POST", body: {...} })
    ↓
Backend: app/api/lookup/departments/route.ts
    ↓
Supabase Insert: INSERT INTO departments (name, description) VALUES (...)
    ↓
Response: { id, name, description }
    ↓
Frontend refreshes table, shows success toast
\`\`\`

### Update Operations (PATCH)
\`\`\`
User clicks Edit icon
    ↓
Form pre-filled with current values
    ↓
User modifies values
    ↓
API Call: fetch("/api/lookup/departments", { method: "PATCH", body: {id, ...} })
    ↓
Backend validates and updates
    ↓
Supabase Update: UPDATE departments SET ... WHERE id = ...
    ↓
Frontend refreshes table
\`\`\`

### Delete Operations (DELETE)
\`\`\`
User clicks Delete icon
    ↓
Confirmation dialog appears
    ↓
API Call: fetch("/api/lookup/departments?id=123", { method: "DELETE" })
    ↓
Backend checks for dependencies
    ↓
Supabase Delete: DELETE FROM departments WHERE id = ...
    ↓
Frontend refreshes table
\`\`\`

---

## 📊 Lookup Categories Details

### 1. Chemicals
- **Table:** `chemicals`
- **API:** `/api/admin/lookup/chemicals`
- **Fields:** name, description, category, unit, rate, status
- **Features:** Status toggle (Active/Inactive)

### 2. Pest Services
- **Table:** `pest_services`
- **API:** `/api/admin/lookup/pest-services`
- **Fields:** service_name, description, is_active
- **Features:** Active/Inactive toggle

### 3. Facility Types
- **Table:** `facility_types`
- **API:** `/api/admin/lookup/facility-types`
- **Fields:** facility_name, description, is_active
- **Features:** Active/Inactive toggle

### 4. Ranks
- **Table:** `ranks`
- **API:** `/api/admin/lookup/ranks`
- **Fields:** name, level
- **Features:** Hierarchical levels

### 5. Departments ✨ NEW
- **Table:** `departments`
- **API:** `/api/lookup/departments`
- **Fields:** name, description
- **Features:** Full CRUD
- **Data:** 9 QCC departments ready to populate

### 6. Locations ✨ NEW
- **Table:** `locations`
- **API:** `/api/lookup/locations`
- **Fields:** name, region, type, address, gps_code
- **Features:** Full CRUD
- **Data:** 21 Ghana locations ready to populate

### 7. Clients
- **Table:** `clients`
- **API:** `/api/admin/lookup/clients`
- **Fields:** name, email, phone, address
- **Features:** Full contact management

---

## 🔐 Permissions

All lookup operations require **admin** role:

\`\`\`typescript
// Middleware checks user role
if (user.role !== 'admin') {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
}
\`\`\`

**RLS Policies:**
- ✅ Read: All authenticated users
- ✅ Insert/Update/Delete: Admin only

---

## 🎯 Form Integration

Departments and Locations dropdowns are now available in:

### User Profile Forms
\`\`\`tsx
<SearchableSelect
  lookupType="departments"
  value={departmentId}
  onChange={setDepartmentId}
  placeholder="Select department"
/>

<SearchableSelect
  lookupType="locations"
  value={locationId}
  onChange={setLocationId}
  placeholder="Select location"
/>
\`\`\`

### Request Forms
\`\`\`tsx
// Pest requests, meeting requests, card requests
// All use the same SearchableSelect component
// Automatically fetches from /api/lookup/departments
// and /api/lookup/locations
\`\`\`

### Estimate Forms
\`\`\`tsx
// Marketing staff creating estimates
// Can select client location from populated data
\`\`\`

---

## 📈 Statistics Dashboard

The lookup page shows real-time statistics:

\`\`\`tsx
Total Categories: 7
Total Items: {sum of all lookup items}
Active Items: {count of active services + facilities + chemicals}
\`\`\`

Each category shows:
- Item count
- Active/Inactive status
- Last modified date
- Actions (Edit, Delete, Toggle)

---

## 🛠️ Admin Features

### Bulk Operations
- Import/Export CSV (coming soon)
- Bulk status updates
- Duplicate detection

### Data Validation
- Required fields check
- Unique name validation
- Format validation (email, phone, GPS)

### Audit Trail
- All changes logged
- User who made changes
- Timestamp of changes
- Before/after values

---

## 🔄 Migration Flow

\`\`\`
Step 1: Run add-qcc-departments.sql
    ↓
9 departments inserted into departments table
    ↓
Step 2: Run add-ghana-locations.sql
    ↓
21 locations inserted into locations table
    ↓
Step 3: Admin page auto-loads new data
    ↓
Dropdowns throughout app now populated
    ↓
Users can select departments and locations in forms
    ↓
Data saved with proper foreign key references
\`\`\`

---

## 🎉 Benefits After Integration

### For Admins
- ✅ Single page for all lookup management
- ✅ No SQL knowledge required
- ✅ Real-time updates
- ✅ Visual feedback (toasts, badges)
- ✅ Search and filter capabilities

### For Users
- ✅ Populated dropdowns (no "No data" errors)
- ✅ Consistent data across forms
- ✅ Fast loading (cached responses)
- ✅ Mobile-friendly selects

### For System
- ✅ Referential integrity maintained
- ✅ Centralized data source
- ✅ Easy to extend (add new categories)
- ✅ Type-safe API responses

---

## 📝 Technical Details

### API Response Format
\`\`\`json
// GET /api/lookup/departments
{
  "departments": [
    { "id": 1, "name": "IT", "description": "Information Technology" },
    { "id": 2, "name": "HR", "description": "Human Resources" },
    ...
  ]
}

// GET /api/lookup/locations
{
  "locations": [
    { "id": 1, "name": "Greater Accra", "region": "Greater Accra", "type": "regional" },
    { "id": 2, "name": "Ashanti", "region": "Ashanti", "type": "regional" },
    ...
  ]
}
\`\`\`

### Error Handling
\`\`\`typescript
// All API routes include comprehensive error handling
try {
  // Database operation
} catch (error) {
  console.error("[v0] Error:", error)
  return NextResponse.json(
    { error: "User-friendly message" },
    { status: 500 }
  )
}
\`\`\`

### Success Responses
\`\`\`typescript
// POST/PATCH returns created/updated item
return NextResponse.json(data)

// DELETE returns success flag
return NextResponse.json({ success: true })
\`\`\`

---

## 🚀 Performance

- **Caching:** API responses cached for 5 minutes
- **Lazy Loading:** Dropdowns load on demand
- **Debouncing:** Search queries debounced (300ms)
- **Pagination:** Large lists paginated automatically

---

**Status:** ✅ Fully Integrated and Ready for Production
