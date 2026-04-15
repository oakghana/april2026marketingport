# Supabase Integration Guide

## Setup Steps

### 1. Run Database Scripts (In Order)

Execute these SQL scripts in your Supabase database in the exact order listed:

1. **01-create-users-and-roles.sql**
   - Creates: users, roles, permissions, user_roles tables
   - Purpose: User authentication and authorization

2. **02-create-lookup-tables.sql**
   - Creates: clients, chemicals, pest_services, locations, ranks, departments tables
   - Purpose: Reference data for the application

3. **03-create-request-tables.sql**
   - Creates: pest_requests, pest_request_line_items, meetings, flight_requests, hotel_requests, business_cards tables
   - Purpose: Core request management

4. **04-create-estimates-invoices-payments.sql**
   - Creates: estimates, estimate_line_items, invoices, invoice_line_items, payments tables
   - Purpose: Financial workflow

5. **05-create-audit-and-notifications.sql**
   - Creates: audit_logs, notifications tables
   - Purpose: Tracking and alerts

6. **06-seed-initial-data.sql**
   - Populates: Initial test data for all tables
   - Purpose: Testing and development

### 2. Verify Environment Variables

Your Supabase integration should have these environment variables set:

\`\`\`
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
\`\`\`

### 3. Using Supabase in Your Code

#### Client-Side (Browser)
\`\`\`typescript
import { getSupabaseBrowserClient } from '@/lib/supabase/client'

const supabase = getSupabaseBrowserClient()
const { data, error } = await supabase.from('pest_requests').select('*')
\`\`\`

#### Server-Side (Server Components, API Routes)
\`\`\`typescript
import { getSupabaseServerClient } from '@/lib/supabase/server'

const supabase = await getSupabaseServerClient()
const { data, error } = await supabase.from('pest_requests').select('*')
\`\`\`

#### Using Query Helpers
\`\`\`typescript
import { getPestRequests, createPestRequest } from '@/lib/supabase/queries'

// Fetch requests
const requests = await getPestRequests({ status: 'pending' })

// Create new request
const newRequest = await createPestRequest({
  client_id: 'client-id',
  location_id: 'location-id',
  // ... other fields
})
\`\`\`

### 4. Migration from Mock Data

To migrate from mock data to Supabase:

1. **Update imports** in your pages:
   \`\`\`typescript
   // Before
   import { mockPestRequests } from '@/lib/mock-data'
   
   // After
   import { getPestRequests } from '@/lib/supabase/queries'
   \`\`\`

2. **Update data fetching**:
   \`\`\`typescript
   // Before
   const requests = mockPestRequests
   
   // After
   const requests = await getPestRequests()
   \`\`\`

3. **Handle async operations**:
   - Convert components to async where needed
   - Add loading states
   - Add error handling

### 5. Testing the Integration

After running the scripts:

1. Check Supabase dashboard to verify tables are created
2. Verify seed data is populated
3. Test queries in Supabase SQL editor
4. Test CRUD operations in your app

### 6. Row Level Security (RLS)

The scripts include RLS policies for:
- Users can only see their own data
- Managers can see team data
- Directors can see all data
- Accounts can manage invoices and payments

### 7. Common Queries

**Get pending pest requests:**
\`\`\`typescript
const pending = await getPestRequests({ status: 'pending' })
\`\`\`

**Get estimates ready for invoicing:**
\`\`\`typescript
const ready = await getEstimates({ 
  status: 'approved', 
  invoiceGenerated: false 
})
\`\`\`

**Get all invoices for a client:**
\`\`\`typescript
const invoices = await getInvoices({ clientId: 'client-id' })
\`\`\`

**Get payment summary:**
\`\`\`typescript
const payments = await getPayments({ status: 'completed' })
\`\`\`

## Troubleshooting

**Error: "relation does not exist"**
- Make sure you ran all SQL scripts in order
- Check Supabase dashboard to verify tables exist

**Error: "permission denied"**
- Check RLS policies
- Verify user authentication
- Ensure user has correct role

**Error: "invalid API key"**
- Verify environment variables are set correctly
- Check Supabase project settings

## Next Steps

1. Run all 6 SQL scripts in order
2. Test basic queries in Supabase dashboard
3. Update one page at a time to use Supabase
4. Test thoroughly before moving to next page
5. Monitor Supabase logs for errors
