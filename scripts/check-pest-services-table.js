/**
 * Check pest_services lookup table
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

async function checkPestServices() {
  console.log('🔍 Checking pest_services lookup table\n')

  const { data: services, error } = await supabase
    .from('pest_services')
    .select('*')
    .order('id')

  if (error) {
    console.error('❌ Error:', error)
    return
  }

  console.log(`📊 Total services in pest_services table: ${services?.length || 0}\n`)

  if (services && services.length > 0) {
    console.log('Available Services:')
    services.forEach(s => {
      console.log(`   ID: ${s.id} - ${s.name || s.service_name} ${s.category ? `(${s.category})` : ''}`)
    })
  } else {
    console.log('⚠️  No services found in pest_services table!')
  }

  // Check what's in the API endpoint
  console.log('\n🔍 Checking what the API returns for service-types...')
  const response = await fetch('http://localhost:3000/api/lookup/service-types')
  const apiData = await response.json()
  
  if (apiData.success && apiData.data) {
    console.log(`\n📊 API returns ${apiData.data.length} service types:`)
    apiData.data.forEach(s => {
      console.log(`   ID: ${s.id} - ${s.service_name || s.name}`)
    })
  }
}

checkPestServices()
