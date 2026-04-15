/**
 * Check current pest requests data structure
 */

const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')
const path = require('path')

// Read .env.local file
const envPath = path.join(__dirname, '..', '.env.local')
const envContent = fs.readFileSync(envPath, 'utf8')
const envVars = {}

envContent.split('\n').forEach(line => {
  const match = line.match(/^([^=#]+)=(.*)$/)
  if (match) {
    const key = match[1].trim()
    let value = match[2].trim()
    value = value.replace(/^["']|["']$/g, '')
    envVars[key] = value
  }
})

const supabase = createClient(envVars.NEXT_PUBLIC_SUPABASE_URL, envVars.SUPABASE_SERVICE_ROLE_KEY)

async function checkData() {
  console.log('🔍 Checking Pest Requests Data Structure\n')
  console.log('=' .repeat(60))

  // Check total pest requests
  const { data: allRequests, error: reqError } = await supabase
    .from('pest_requests')
    .select('id, service_type, description, created_at')
    .order('created_at', { ascending: false })
    .limit(10)

  if (reqError) {
    console.error('❌ Error fetching requests:', reqError)
    return
  }

  console.log(`\n📋 Total Pest Requests: ${allRequests?.length || 0}`)
  console.log('\nRecent Requests:')
  
  if (allRequests && allRequests.length > 0) {
    for (const req of allRequests) {
      console.log(`\n   Request ID: ${req.id}`)
      console.log(`   Service Type (old field): ${req.service_type || 'NULL'}`)
      console.log(`   Description: ${req.description?.substring(0, 50) || 'N/A'}...`)
      console.log(`   Created: ${new Date(req.created_at).toLocaleDateString()}`)

      // Check services for this request
      const { data: services } = await supabase
        .from('pest_request_services')
        .select(`
          id,
          service_id,
          custom_service_name,
          quantity,
          pest_services (name)
        `)
        .eq('pest_request_id', req.id)

      if (services && services.length > 0) {
        console.log(`   ✅ Services (new structure): ${services.length}`)
        services.forEach((s, i) => {
          const serviceName = s.pest_services?.name || s.custom_service_name || 'Unknown'
          console.log(`      ${i + 1}. ${serviceName} (Qty: ${s.quantity})`)
        })
      } else {
        console.log(`   ⚠️  No services in pest_request_services table`)
      }
    }
  } else {
    console.log('\n   No pest requests found in database')
  }

  // Summary
  console.log('\n' + '='.repeat(60))
  console.log('\n📊 SUMMARY:')
  
  const { count: totalCount } = await supabase
    .from('pest_requests')
    .select('*', { count: 'exact', head: true })

  const { count: withServiceType } = await supabase
    .from('pest_requests')
    .select('*', { count: 'exact', head: true })
    .not('service_type', 'is', null)
    .neq('service_type', '')

  const { data: servicesCount } = await supabase
    .from('pest_request_services')
    .select('pest_request_id')

  const uniqueRequestsWithServices = new Set(servicesCount?.map(s => s.pest_request_id)).size

  console.log(`   Total pest requests: ${totalCount || 0}`)
  console.log(`   Requests with old service_type field: ${withServiceType || 0}`)
  console.log(`   Requests with new services: ${uniqueRequestsWithServices}`)
  console.log(`   Total services entries: ${servicesCount?.length || 0}`)
  
  console.log('\n✅ Data check complete\n')
}

checkData()
