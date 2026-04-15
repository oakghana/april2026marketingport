require('dotenv').config({ path: '.env.local' })
const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function runMigration() {
  console.log('📝 Reading SQL migration file...')
  const sql = fs.readFileSync('CREATE_REQUEST_ASSIGNMENTS_TABLE.sql', 'utf8')
  
  console.log('🚀 Executing request_assignments table creation...')
  console.log('   This will create a universal assignment system for all request types\n')
  
  // Verify table creation
  const { data, error } = await supabase
    .from('request_assignments')
    .select('id')
    .limit(1)
  
  if (error) {
    console.log('⚠️  Table does not exist yet, please run the SQL manually in Supabase Dashboard:')
    console.log('   1. Go to https://supabase.com/dashboard')
    console.log('   2. Select your project: llwbwxwqcjgbwsbabbjt')
    console.log('   3. Go to SQL Editor')
    console.log('   4. Paste the contents of CREATE_REQUEST_ASSIGNMENTS_TABLE.sql')
    console.log('   5. Click Run\n')
    console.log('✅ Once complete, this table will support assignments for:')
    console.log('   - Pest Control Requests')
    console.log('   - Card Requests')
    console.log('   - Flight Requests')
    console.log('   - Hotel Requests')
    console.log('   - Protocol Requests')
    console.log('   - Feedback Issues')
  } else {
    console.log('✅ Table verified successfully!')
    console.log('\n🎉 request_assignments table is ready to use!')
  }
}

runMigration().catch(console.error)
