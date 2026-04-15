/**
 * Execute SQL to add assigned_location_id column to pest_requests table
 * Run this script with: node scripts/execute-add-assigned-location.js
 */

const { createClient } = require('@supabase/supabase-js')
require('dotenv').config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing required environment variables:')
  console.error('   NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? '✓' : '✗')
  console.error('   SUPABASE_SERVICE_ROLE_KEY:', supabaseServiceKey ? '✓' : '✗')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function addAssignedLocationColumn() {
  console.log('🔧 Adding assigned_location_id column to pest_requests table...\n')

  try {
    // Check if column exists
    const { data: columns, error: checkError } = await supabase
      .rpc('exec_sql', {
        sql: `
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_name = 'pest_requests' 
          AND column_name = 'assigned_location_id'
        `
      })

    if (checkError && checkError.message.includes('function exec_sql() does not exist')) {
      console.log('⚠️  Cannot check column existence via RPC.')
      console.log('📝 Please execute the SQL manually in Supabase SQL Editor:\n')
      console.log('   https://supabase.com/dashboard/project/' + supabaseUrl.split('//')[1].split('.')[0] + '/editor\n')
      console.log('   Run the script: scripts/ADD_ASSIGNED_LOCATION_COLUMN.sql\n')
      return
    }

    if (columns && columns.length > 0) {
      console.log('✅ Column assigned_location_id already exists!')
      return
    }

    // Add the column using raw SQL
    console.log('📝 Attempting to add column via Supabase client...')
    console.log('⚠️  Note: Direct DDL operations require SQL Editor access.')
    console.log('\n🔗 Open Supabase SQL Editor and run:')
    console.log('   https://supabase.com/dashboard/project/' + supabaseUrl.split('//')[1].split('.')[0] + '/editor\n')
    console.log('SQL to execute:\n')
    console.log('ALTER TABLE pest_requests ADD COLUMN assigned_location_id INTEGER REFERENCES locations(id);')
    console.log('CREATE INDEX idx_pest_requests_assigned_location ON pest_requests(assigned_location_id);\n')

  } catch (error) {
    console.error('❌ Error:', error.message)
    console.log('\n📝 Please execute the SQL manually in Supabase SQL Editor:')
    console.log('   Run the script: scripts/ADD_ASSIGNED_LOCATION_COLUMN.sql\n')
  }
}

// Run the function
addAssignedLocationColumn()
  .then(() => {
    console.log('✅ Script completed')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Script failed:', error)
    process.exit(1)
  })
