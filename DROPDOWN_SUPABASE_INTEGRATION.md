# Supabase Dropdown Integration Guide

This document shows which dropdowns across the application are connected to live Supabase lookup tables and which are still using hardcoded values.

## ✅ Fully Connected Forms

### 1. Pest Control Form (`components/requests/pest-control-form.tsx`)

**Connected Dropdowns:**
- ✅ **Service Type** → `pest_service_types` table via `/api/lookup/service-types`
- ✅ **Location** → `locations` table via `/api/lookup/locations`
- ✅ **Client** (staff mode) → `clients` table via `/api/lookup/clients`
- ✅ **Department** (staff mode) → `departments` table via `/api/lookup/departments`
- ✅ **Rank** (staff mode) → `ranks` table via `/api/lookup/ranks`

**Features:**
- All dropdowns support custom input toggle
- Fetches data on component mount with loading states
- Error handling with toast notifications

### 2. Meeting Request Form (`components/requests/meeting-form.tsx`)

**Connected Dropdowns:**
- ✅ **Location** → `locations` table via `/api/lookup/locations`
- ✅ **Meeting Type** → `meeting_types` table via `/api/lookup/meeting-types`

**Hardcoded Dropdowns:**
- ⚠️ **Duration** - Hardcoded values (0.5, 1, 1.5, 2, 3 hours)

**Features:**
- Location and meeting type fetch from Supabase
- Custom input toggles for location, meeting type, and duration
- Parallel data fetching with Promise.all

### 3. Business Card Form (`components/requests/business-card-form.tsx`)

**Connected Dropdowns:**
- ✅ **Department** → `departments` table via `/api/lookup/departments`

**Hardcoded Dropdowns:**
- ⚠️ **Quantity** - Hardcoded values (100, 250, 500, 1000 cards)
- ⚠️ **Card Type** - Hardcoded values (Standard, Glossy, Premium, Embossed)
- ⚠️ **Urgency** - Hardcoded values (Standard, Rush, Urgent)

**Features:**
- Department dropdown fetches from Supabase
- Custom input toggles for all fields
- Loading states for department dropdown

---

## 📊 Supabase Lookup Tables

### Available Tables & API Endpoints

| Table Name | API Endpoint | Columns | RLS Enabled |
|------------|-------------|---------|-------------|
| `locations` | `/api/lookup/locations` | id, name, region, type, address, gps_code | ✅ |
| `departments` | `/api/lookup/departments` | id, name, description | ✅ |
| `ranks` | `/api/lookup/ranks` | id, name, level | ✅ |
| `clients` | `/api/lookup/clients` | id, name, location, industry, contact_person, phone, email | ✅ |
| `pest_service_types` | `/api/lookup/service-types` | id, service_name, description, is_active | ✅ |
| `meeting_types` | `/api/lookup/meeting-types` | id, name, description, is_active | ✅ |
| `roles` | `/api/lookup/roles` | id, name, description | ✅ |

### Setup Scripts

- **Script 31** (`31-populate-departments.sql`) - Populates 41 COCOBOD departments
- **Script 32** (`32-create-meeting-types.sql`) - Creates and populates meeting_types table

---

## 🔧 Implementation Pattern

### Standard Dropdown Implementation

\`\`\`typescript
// 1. State management
const [items, setItems] = useState<Array<{ id: number; name: string }>>([])
const [loadingItems, setLoadingItems] = useState(true)
const [selectedItem, setSelectedItem] = useState("")

// Custom input toggle
const [useCustomItem, setUseCustomItem] = useState(false)
const [customItemName, setCustomItemName] = useState("")

// 2. Fetch data on mount
useEffect(() => {
  const fetchItems = async () => {
    try {
      const response = await fetch("/api/lookup/items")
      if (response.ok) {
        setItems(await response.json())
      }
    } catch (error) {
      console.error("Error fetching items:", error)
      toast({
        title: "Warning",
        description: "Unable to load items",
        variant: "destructive",
      })
    } finally {
      setLoadingItems(false)
    }
  }
  fetchItems()
}, [toast])

// 3. Render with toggle
<div className="space-y-2">
  <div className="flex items-center justify-between">
    <Label htmlFor="item">Item *</Label>
    <button
      type="button"
      onClick={() => setUseCustomItem(!useCustomItem)}
      className="text-xs text-blue-600 hover:underline"
    >
      {useCustomItem ? "Select from list" : "Enter custom"}
    </button>
  </div>
  {useCustomItem ? (
    <Input
      id="item"
      type="text"
      placeholder="Enter custom item"
      value={customItemName}
      onChange={(e) => setCustomItemName(e.target.value)}
      required
    />
  ) : (
    <Select value={selectedItem} onValueChange={setSelectedItem} disabled={loadingItems} required={!useCustomItem}>
      <SelectTrigger id="item">
        <SelectValue placeholder={loadingItems ? "Loading..." : "Select item"} />
      </SelectTrigger>
      <SelectContent>
        {items.length === 0 && !loadingItems && (
          <div className="p-2 text-sm text-muted-foreground">No items available</div>
        )}
        {items.map((item) => (
          <SelectItem key={item.id} value={item.id.toString()}>
            {item.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )}
</div>
\`\`\`

### API Endpoint Pattern

\`\`\`typescript
import { NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const supabase = getSupabaseAdminClient()

    const { data, error } = await supabase
      .from("table_name")
      .select("id, name, other_columns")
      .eq("is_active", true) // Optional: filter active items
      .order("name")

    if (error) {
      console.error("[v0] Error fetching data:", error)
      return NextResponse.json({ error: "Failed to fetch data" }, { status: 500 })
    }

    return NextResponse.json(data || [])
  } catch (error) {
    console.error("[v0] API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
\`\`\`

---

## 📝 Recommendations for Future Enhancement

### 1. Duration Lookup Table
Create a `durations` table for meeting durations:
\`\`\`sql
CREATE TABLE durations (
  id SERIAL PRIMARY KEY,
  hours DECIMAL(3,1) NOT NULL,
  display_name VARCHAR(50) NOT NULL,
  is_active BOOLEAN DEFAULT true
);
\`\`\`

### 2. Card Specifications Table
Create tables for business card specifications:
\`\`\`sql
CREATE TABLE card_quantities (
  id SERIAL PRIMARY KEY,
  quantity INTEGER NOT NULL,
  display_name VARCHAR(50) NOT NULL
);

CREATE TABLE card_types (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  price_modifier DECIMAL(5,2)
);

CREATE TABLE urgency_levels (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  days_required INTEGER NOT NULL,
  price_modifier DECIMAL(5,2)
);
\`\`\`

### 3. Centralized Lookup Fetching
Create a custom hook for consistent lookup data fetching:
\`\`\`typescript
// hooks/use-lookup-data.ts
export function useLookupData(endpoint: string) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(`/api/lookup/${endpoint}`)
        if (response.ok) {
          setData(await response.json())
        }
      } catch (err) {
        setError(err as Error)
        toast({
          title: "Error",
          description: `Unable to load ${endpoint}`,
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [endpoint, toast])

  return { data, loading, error }
}
\`\`\`

---

## ✅ Checklist for Adding New Dropdown

When adding a new Supabase-connected dropdown:

1. **Database Setup**
   - [ ] Create lookup table with proper schema
   - [ ] Add indexes on commonly queried columns
   - [ ] Enable RLS with appropriate policies
   - [ ] Populate with initial data

2. **API Endpoint**
   - [ ] Create `/app/api/lookup/[table-name]/route.ts`
   - [ ] Implement GET method with error handling
   - [ ] Return standardized JSON format (array of objects)
   - [ ] Test endpoint returns data correctly

3. **Form Integration**
   - [ ] Add state variables for data and loading
   - [ ] Add custom input toggle states
   - [ ] Fetch data in useEffect
   - [ ] Update Select component to use fetched data
   - [ ] Add loading states and empty states
   - [ ] Implement custom input toggle UI

4. **Testing**
   - [ ] Verify dropdown populates with Supabase data
   - [ ] Test custom input toggle functionality
   - [ ] Verify form submission with both dropdown and custom values
   - [ ] Check error handling when API fails

---

## 🔍 Verification Queries

Check if lookup tables exist and have data:

\`\`\`sql
-- Check locations
SELECT COUNT(*) as count, 'locations' as table_name FROM locations
UNION ALL
SELECT COUNT(*), 'departments' FROM departments
UNION ALL
SELECT COUNT(*), 'ranks' FROM ranks
UNION ALL
SELECT COUNT(*), 'clients' FROM clients
UNION ALL
SELECT COUNT(*), 'pest_service_types' FROM pest_service_types
UNION ALL
SELECT COUNT(*), 'meeting_types' FROM meeting_types;

-- View all lookup tables structure
SELECT 
  table_name,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name IN ('locations', 'departments', 'ranks', 'clients', 'pest_service_types', 'meeting_types')
ORDER BY table_name, ordinal_position;
\`\`\`

---

## 📅 Last Updated
October 29, 2025

## 🎯 Status Summary
- **Total Dropdowns**: 11
- **Connected to Supabase**: 7 (64%)
- **Hardcoded**: 4 (36%)
- **Forms with Full Integration**: 1 (Pest Control Form)
- **Forms with Partial Integration**: 2 (Meeting Form, Business Card Form)
