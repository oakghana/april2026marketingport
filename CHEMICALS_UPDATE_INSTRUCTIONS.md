# Chemicals Table Update Instructions

## Status: SQL Script Ready ✅

The chemicals table update SQL script has been created successfully: `UPDATE_CHEMICALS_TABLE.sql`

## What's Included

The script updates the chemicals table with **20 comprehensive pest control chemicals** organized by category:

### Insecticides (10 items)
1. Natural Pyrethrum - 250 GHS/Liter
2. NIMOZINE - 150 GHS/Liter
3. Rambo - 200 GHS/Liter
4. Fendona - 300 GHS/Liter
5. Actellic - 180 GHS/Liter
6. Solfac - 280 GHS/Liter
7. K-Othrine - 320 GHS/Liter
8. Lambdastar - 240 GHS/Liter
9. Cypermethrin - 200 GHS/Liter
10. Deltamethrin - 220 GHS/Liter

### Rodenticides (2 items)
11. Klerat - 120 GHS/Kg
12. Racumin - 140 GHS/Kg

### Fumigants (2 items)
13. Diacon - 500 GHS/Kg
14. Magnaphos - 450 GHS/Sachets

### Herbicides (6 items)
15. Hurricane - 160 GHS/Liter
16. Roundup - 180 GHS/Liter
17. 2-4-D - 100 GHS/Liter
18. Glyphosate - 150 GHS/Liter
19. Paraquat - 130 GHS/Liter
20. Atrazine - 90 GHS/Kg

## How to Execute the SQL Script

### Option 1: Supabase Dashboard (Recommended)
1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Create a new query
4. Copy the entire content of `UPDATE_CHEMICALS_TABLE.sql`
5. Paste it into the SQL editor
6. Click **Run** to execute
7. Verify success message showing 20 rows inserted

### Option 2: Using psql Command Line
\`\`\`powershell
# Get your Supabase connection string from .env.local
$env:PGPASSWORD="your_password"
psql -h your-host.supabase.co -U postgres -d postgres -f UPDATE_CHEMICALS_TABLE.sql
\`\`\`

### Option 3: Using Supabase CLI
\`\`\`powershell
supabase db push --file UPDATE_CHEMICALS_TABLE.sql
\`\`\`

## Verification Steps

After execution, verify the update worked:

\`\`\`sql
-- Check total count
SELECT COUNT(*) FROM chemicals;
-- Should return: 20

-- Check by category
SELECT category, COUNT(*) FROM chemicals GROUP BY category ORDER BY category;
-- Should return:
-- Fumigant: 2
-- Herbicide: 6
-- Insecticide: 10
-- Rodenticide: 2

-- View all chemicals
SELECT id, name, category, unit_of_measure, rate_per_unit, is_active 
FROM chemicals 
ORDER BY category, name;
\`\`\`

## Impact

Once executed, this update will:
- ✅ Clear old 6-item chemicals data
- ✅ Populate with comprehensive 20-item dataset
- ✅ Enable all pest control categories (Insecticides, Rodenticides, Fumigants, Herbicides)
- ✅ Provide accurate pricing for estimate generation
- ✅ Support full pest control service offerings

## Related Features

The updated chemicals will be available in:
- **Admin Lookup Page**: CRUD management of chemicals (`/dashboard/admin/lookup`)
- **Estimate Generation**: Auto-populate line items with chemicals (`/dashboard/estimates/generate`)
- **Pest Requests**: Chemical selection for service requests

## Notes

- The script uses `TRUNCATE TABLE chemicals CASCADE` to clear existing data safely
- All chemicals are set to `is_active = TRUE` by default
- IDs are sequential (1-20) for easy reference
- Rates are in GHS (Ghana Cedis)
- Units vary by chemical type: Liters, Kg, Sachets

## Troubleshooting

If execution fails:
1. **Permission error**: Ensure your database user has TRUNCATE and INSERT privileges
2. **Foreign key constraint**: The CASCADE in TRUNCATE handles this automatically
3. **Duplicate key**: Script uses explicit IDs, ensure no conflicts exist
4. **Connection error**: Verify Supabase connection string in `.env.local`

## Next Steps

After successful execution:
1. ✅ Verify 20 chemicals in admin lookup page
2. ✅ Test estimate generation with new chemicals
3. ✅ Confirm pricing accuracy
4. ✅ Update any related documentation

---
**Created**: November 20, 2024  
**Script Location**: `UPDATE_CHEMICALS_TABLE.sql`  
**Related Docs**: `HO_MARKETING_COMPLETE_FIXES_5NOV25.md`
