# Quick Setup Guide - Supabase Lookup Tables

## 🚀 Quick Start - Run These Scripts in Order

Execute these SQL scripts in your Supabase SQL Editor to set up all lookup tables:

### Step 1: Run Script 32 (Meeting Types)
\`\`\`bash
# Location: scripts/32-create-meeting-types.sql
\`\`\`
**Creates:** `meeting_types` table with 10 default meeting types
**API Endpoint:** `/api/lookup/meeting-types` ✅ Already created

### Step 2: Run Script 31 (Departments) - Optional if already run
\`\`\`bash
# Location: scripts/31-populate-departments.sql
\`\`\`
**Populates:** 41 COCOBOD departments in `departments` table
**API Endpoint:** `/api/lookup/departments` ✅ Already created

---

## ✅ What's Already Working

These lookup tables and API endpoints are **already set up** and ready to use:

| Lookup Table | API Endpoint | Status | Records |
|--------------|-------------|--------|---------|
| `locations` | `/api/lookup/locations` | ✅ Live | Multiple |
| `departments` | `/api/lookup/departments` | ✅ Live | 5+ (41 after Script 31) |
| `ranks` | `/api/lookup/ranks` | ✅ Live | Multiple |
| `clients` | `/api/lookup/clients` | ✅ Live | 199 |
| `pest_service_types` | `/api/lookup/service-types` | ✅ Live | Multiple |
| `roles` | `/api/lookup/roles` | ✅ Live | Multiple |
| `meeting_types` | `/api/lookup/meeting-types` | ✅ Ready | 0 (Run Script 32) |

---

## 📋 Form Integration Status

### ✅ Fully Integrated
- **Pest Control Form** - All 5 dropdowns connected to Supabase

### 🔄 Partially Integrated  
- **Meeting Form** - 2 of 3 dropdowns connected (Location ✅, Meeting Type ✅, Duration ⚠️ hardcoded)
- **Business Card Form** - 1 of 4 dropdowns connected (Department ✅, others ⚠️ hardcoded)

---

## 🧪 Testing After Setup

### 1. Verify Tables Exist
\`\`\`sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('locations', 'departments', 'ranks', 'clients', 'pest_service_types', 'meeting_types')
ORDER BY table_name;
\`\`\`

### 2. Check Record Counts
\`\`\`sql
SELECT 
  (SELECT COUNT(*) FROM locations) as locations_count,
  (SELECT COUNT(*) FROM departments) as departments_count,
  (SELECT COUNT(*) FROM ranks) as ranks_count,
  (SELECT COUNT(*) FROM clients) as clients_count,
  (SELECT COUNT(*) FROM pest_service_types) as service_types_count,
  (SELECT COUNT(*) FROM meeting_types) as meeting_types_count;
\`\`\`

### 3. Test API Endpoints
Visit these URLs in your browser (or use curl):
\`\`\`
http://localhost:3000/api/lookup/locations
http://localhost:3000/api/lookup/departments
http://localhost:3000/api/lookup/ranks
http://localhost:3000/api/lookup/clients
http://localhost:3000/api/lookup/service-types
http://localhost:3000/api/lookup/meeting-types
\`\`\`

All should return JSON arrays of objects.

---

## 🎯 Next Steps (Optional Enhancements)

To make **all** dropdowns dynamic (currently 4 are hardcoded), create these tables:

### 1. Meeting Durations
\`\`\`sql
CREATE TABLE meeting_durations (
  id SERIAL PRIMARY KEY,
  hours DECIMAL(3,1) NOT NULL,
  display_name VARCHAR(50) NOT NULL,
  is_active BOOLEAN DEFAULT true
);

INSERT INTO meeting_durations (hours, display_name) VALUES
(0.5, '30 minutes'),
(1, '1 hour'),
(1.5, '1.5 hours'),
(2, '2 hours'),
(3, '3 hours');
\`\`\`

### 2. Card Quantities
\`\`\`sql
CREATE TABLE card_quantities (
  id SERIAL PRIMARY KEY,
  quantity INTEGER NOT NULL,
  display_name VARCHAR(50) NOT NULL,
  is_active BOOLEAN DEFAULT true
);

INSERT INTO card_quantities (quantity, display_name) VALUES
(100, '100 cards'),
(250, '250 cards'),
(500, '500 cards'),
(1000, '1000 cards');
\`\`\`

### 3. Card Types
\`\`\`sql
CREATE TABLE card_types (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  price_modifier DECIMAL(5,2) DEFAULT 1.0,
  is_active BOOLEAN DEFAULT true
);

INSERT INTO card_types (name, description, price_modifier) VALUES
('Standard (Matte)', 'Standard matte finish business cards', 1.0),
('Glossy Finish', 'High-gloss finish business cards', 1.15),
('Premium (Textured)', 'Premium textured business cards', 1.5),
('Embossed', 'Embossed lettering business cards', 2.0);
\`\`\`

### 4. Urgency Levels
\`\`\`sql
CREATE TABLE urgency_levels (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  days_required INTEGER NOT NULL,
  price_modifier DECIMAL(5,2) DEFAULT 1.0,
  is_active BOOLEAN DEFAULT true
);

INSERT INTO urgency_levels (name, days_required, price_modifier) VALUES
('Standard (2 weeks)', 14, 1.0),
('Rush (1 week)', 7, 1.25),
('Urgent (3 days)', 3, 1.75);
\`\`\`

Then create API endpoints for each:
- `/api/lookup/meeting-durations`
- `/api/lookup/card-quantities`
- `/api/lookup/card-types`
- `/api/lookup/urgency-levels`

---

## 📝 Summary

**What You Need to Do:**
1. Run Script 32 in Supabase SQL Editor to create `meeting_types` table
2. (Optional) Run Script 31 if you need to populate 41 COCOBOD departments
3. Test the meeting form - it will now load meeting types from Supabase

**What's Already Done:**
- ✅ All API endpoints created
- ✅ All forms updated to fetch from APIs
- ✅ Custom input toggles on all relevant dropdowns
- ✅ Error handling and loading states
- ✅ Documentation created

**Current Status:**
- 7 out of 11 dropdowns connected to Supabase (64%)
- All major lookup tables operational
- Forms ready for testing

---

## 🆘 Troubleshooting

**Issue:** Dropdown shows "No items available"
**Solution:** Check if the lookup table has data:
\`\`\`sql
SELECT * FROM [table_name] LIMIT 5;
\`\`\`

**Issue:** API returns 500 error
**Solution:** Check Supabase RLS policies allow SELECT for your user role

**Issue:** Form shows loading state forever
**Solution:** Check browser console for API errors, verify endpoint URLs

---

For detailed implementation patterns and complete documentation, see `DROPDOWN_SUPABASE_INTEGRATION.md`
