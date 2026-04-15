/**
 * Pest Services Migration Script
 * Converts service_type data to pest_request_services table
 * 
 * Run this with: node scripts/migrate-pest-services.js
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
    // Remove quotes if present
    value = value.replace(/^["']|["']$/g, '')
    envVars[key] = value
  }
})

const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = envVars.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env.local')
  console.error('   URL:', supabaseUrl ? '✓' : '✗')
  console.error('   Key:', supabaseKey ? '✓' : '✗')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function runMigration() {
  console.log('🚀 Starting Pest Services Migration...\n')

  try {
    // Step 1: Get count of requests with service_type
    console.log('📊 Checking existing data...')
    const { data: existingRequests, error: countError } = await supabase
      .from('pest_requests')
      .select('id, service_type')
      .not('service_type', 'is', null)
      .neq('service_type', '')

    if (countError) throw countError

    console.log(`   Found ${existingRequests?.length || 0} requests with service_type\n`)

    if (!existingRequests || existingRequests.length === 0) {
      console.log('✅ No data to migrate. All requests already use the new services structure.')
      return
    }

    // Step 2: Get all pest services for matching
    const { data: pestServices, error: servicesError } = await supabase
      .from('pest_services')
      .select('id, name')

    if (servicesError) throw servicesError

    console.log(`   Found ${pestServices?.length || 0} pest services in lookup table\n`)

    // Step 3: Migrate each request
    let migratedCount = 0
    let skippedCount = 0
    let errorCount = 0

    for (const request of existingRequests) {
      // Check if services already exist for this request
      const { data: existingServices } = await supabase
        .from('pest_request_services')
        .select('id')
        .eq('pest_request_id', request.id)

      if (existingServices && existingServices.length > 0) {
        console.log(`   ⏭️  Skipping request ${request.id} - already has services`)
        skippedCount++
        continue
      }

      // Try to match service_type with pest_services
      const matchedService = pestServices?.find(
        ps => ps.name.toLowerCase().trim() === request.service_type?.toLowerCase().trim()
      )

      const serviceEntry = {
        pest_request_id: request.id,
        service_id: matchedService?.id || null,
        custom_service_name: matchedService ? null : request.service_type,
        quantity: 1,
        notes: 'Migrated from service_type field'
      }

      const { error: insertError } = await supabase
        .from('pest_request_services')
        .insert(serviceEntry)

      if (insertError) {
        console.error(`   ❌ Error migrating request ${request.id}:`, insertError.message)
        errorCount++
      } else {
        console.log(`   ✅ Migrated request ${request.id}: ${matchedService ? matchedService.name : `Custom: ${request.service_type}`}`)
        migratedCount++
      }
    }

    // Step 4: Summary
    console.log('\n' + '='.repeat(60))
    console.log('📈 MIGRATION SUMMARY')
    console.log('='.repeat(60))
    console.log(`✅ Successfully migrated: ${migratedCount} requests`)
    console.log(`⏭️  Skipped (already had services): ${skippedCount} requests`)
    console.log(`❌ Errors: ${errorCount} requests`)
    console.log(`📊 Total processed: ${existingRequests.length} requests`)
    console.log('='.repeat(60) + '\n')

    // Step 5: Verification
    console.log('🔍 Verifying migration...')
    const { data: verifyData, error: verifyError } = await supabase
      .from('pest_request_services')
      .select('pest_request_id', { count: 'exact', head: true })
      .eq('notes', 'Migrated from service_type field')

    if (!verifyError) {
      console.log(`   ✅ Verified: ${verifyData || 0} services with migration marker\n`)
    }

    // Step 6: Show sample migrated data
    console.log('📋 Sample migrated data:')
    const { data: sampleData } = await supabase
      .from('pest_request_services')
      .select(`
        id,
        pest_request_id,
        service_id,
        custom_service_name,
        quantity,
        pest_services (
          name
        )
      `)
      .eq('notes', 'Migrated from service_type field')
      .limit(5)

    if (sampleData && sampleData.length > 0) {
      sampleData.forEach(service => {
        const serviceName = service.pest_services?.name || service.custom_service_name || 'Unknown'
        console.log(`   - Request ${service.pest_request_id}: ${serviceName} (Qty: ${service.quantity})`)
      })
    }

    console.log('\n✅ Migration completed successfully!')
    console.log('\n💡 Next steps:')
    console.log('   1. Test the application at http://localhost:3000/dashboard/pest-requests')
    console.log('   2. Verify services are displaying correctly')
    console.log('   3. Try editing a request to ensure services load properly')
    console.log('   4. If everything works, you can optionally remove the service_type column\n')

  } catch (error) {
    console.error('\n❌ Migration failed:', error)
    process.exit(1)
  }
}

// Run the migration
runMigration()
