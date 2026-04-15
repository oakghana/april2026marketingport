/**
 * Check the structure of pest_services table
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

async function checkTableStructure() {
  console.log('🔍 Checking pest_services table structure\n')

  // Get all data to see the columns
  const { data, error } = await supabase
    .from('pest_services')
    .select('*')
    .limit(1)

  if (error) {
    console.error('❌ Error:', error)
    return
  }

  if (data && data.length > 0) {
    console.log('📊 Columns in pest_services table:')
    Object.keys(data[0]).forEach(col => {
      console.log(`   - ${col}: ${typeof data[0][col]} = ${JSON.stringify(data[0][col])}`)
    })
  } else {
    console.log('⚠️  Table is empty')
  }

  // Get all records
  const { data: allData } = await supabase
    .from('pest_services')
    .select('*')

  console.log('\n📋 All records:')
  allData?.forEach(record => {
    console.log(`   ID ${record.id}:`, record)
  })
}

checkTableStructure()
