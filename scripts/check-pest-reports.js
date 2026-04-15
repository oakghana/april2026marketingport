const { createClient } = require('@supabase/supabase-js')
require('dotenv').config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials in environment variables')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function checkPestReports() {
  console.log('\n=== Checking Pest Request Services Data ===\n')

  // Get all pest requests with services
  const { data: requests, error } = await supabase
    .from('pest_requests')
    .select(`
      id,
      request_number,
      created_at,
      pest_request_services (
        id,
        service_id,
        custom_service_name,
        quantity,
        notes,
        pest_services (
          id,
          name
        )
      )
    `)
    .order('created_at', { ascending: false })
    .limit(10)

  if (error) {
    console.error('Error fetching pest requests:', error)
    return
  }

  console.log(`Found ${requests?.length || 0} pest requests\n`)

  requests?.forEach((request, index) => {
    console.log(`${index + 1}. Request ID: ${request.id}`)
    console.log(`   Request Number: ${request.request_number || 'N/A'}`)
    console.log(`   Created: ${new Date(request.created_at).toLocaleDateString()}`)
    console.log(`   Services (${request.pest_request_services?.length || 0}):`)
    
    if (request.pest_request_services && request.pest_request_services.length > 0) {
      request.pest_request_services.forEach((service, sIndex) => {
        const serviceName = service.pest_services?.name || service.custom_service_name || 'Unknown'
        console.log(`     ${sIndex + 1}. ${serviceName}`)
        console.log(`        - Service ID: ${service.service_id || 'N/A'}`)
        console.log(`        - Quantity: ${service.quantity || 'N/A'}`)
        if (service.notes) {
          console.log(`        - Notes: ${service.notes}`)
        }
      })
    } else {
      console.log('     No services found!')
    }
    console.log()
  })

  // Check if there are any requests without services
  const { data: requestsWithoutServices, error: errorNoServices } = await supabase
    .from('pest_requests')
    .select('id, request_number')
    .not('id', 'in', `(SELECT pest_request_id FROM pest_request_services)`)

  if (requestsWithoutServices && requestsWithoutServices.length > 0) {
    console.log('\n⚠️  WARNING: Found requests without services:')
    requestsWithoutServices.forEach((req, index) => {
      console.log(`${index + 1}. Request ID: ${req.id} (${req.request_number || 'No number'})`)
    })
  } else {
    console.log('\n✓ All pest requests have at least one service')
  }
}

checkPestReports()
  .then(() => {
    console.log('\n=== Check Complete ===\n')
    process.exit(0)
  })
  .catch((error) => {
    console.error('Script error:', error)
    process.exit(1)
  })
