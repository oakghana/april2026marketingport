/**
 * Add default services to pest requests that have none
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

async function addDefaultServices() {
  console.log('🔧 Adding default services to pest requests without services\n')

  try {
    // Get all pest requests
    const { data: allRequests, error: reqError } = await supabase
      .from('pest_requests')
      .select('id')

    if (reqError) throw reqError

    console.log(`📊 Found ${allRequests?.length || 0} total requests\n`)

    let addedCount = 0
    let skippedCount = 0

    for (const request of allRequests) {
      // Check if request already has services
      const { data: existingServices } = await supabase
        .from('pest_request_services')
        .select('id')
        .eq('pest_request_id', request.id)

      if (existingServices && existingServices.length > 0) {
        console.log(`   ⏭️  Request ${request.id}: Already has ${existingServices.length} service(s)`)
        skippedCount++
        continue
      }

      // Get a default service from pest_services table
      const { data: pestServices } = await supabase
        .from('pest_services')
        .select('id, name')
        .limit(1)

      if (!pestServices || pestServices.length === 0) {
        console.log(`   ⚠️  Request ${request.id}: No pest services available in lookup table`)
        continue
      }

      // Add default service
      const defaultService = pestServices[0]
      const { error: insertError } = await supabase
        .from('pest_request_services')
        .insert({
          pest_request_id: request.id,
          service_id: defaultService.id,
          custom_service_name: null,
          quantity: 1,
          notes: 'Default service added - please update'
        })

      if (insertError) {
        console.error(`   ❌ Request ${request.id}: Error adding service:`, insertError.message)
      } else {
        console.log(`   ✅ Request ${request.id}: Added default service "${defaultService.name}"`)
        addedCount++
      }
    }

    // Summary
    console.log('\n' + '='.repeat(60))
    console.log('📈 SUMMARY')
    console.log('='.repeat(60))
    console.log(`✅ Services added: ${addedCount} requests`)
    console.log(`⏭️  Skipped (already had services): ${skippedCount} requests`)
    console.log(`📊 Total processed: ${allRequests?.length || 0} requests`)
    console.log('='.repeat(60))

    console.log('\n💡 Next steps:')
    console.log('   1. Go to http://localhost:3000/dashboard/pest-requests')
    console.log('   2. Edit each request to select the proper services')
    console.log('   3. You can add multiple services per request (up to 20)\n')

  } catch (error) {
    console.error('\n❌ Error:', error)
    process.exit(1)
  }
}

addDefaultServices()
