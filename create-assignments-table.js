require('dotenv').config({ path: '.env.local' })
const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false }
})

async function runMigration() {
  console.log('📝 Creating request_assignments table via Supabase RPC...\n')
  
  const sql = fs.readFileSync('CREATE_REQUEST_ASSIGNMENTS_TABLE.sql', 'utf8')
  
  // Try creating via direct query if available
  const { error } = await supabase.rpc('exec_sql', { query: sql })
  
  if (error && error.message.includes('Could not find')) {
    console.log('⚠️  Please run this SQL manually in Supabase Dashboard SQL Editor:')
    console.log('   https://supabase.com/dashboard/project/llwbwxwqcjgbwsbabbjt/sql\n')
    console.log(sql)
    console.log('\n' + '='.repeat(80))
    console.log('After running the SQL, the table will support assignments for:')
    console.log('- Pest Control, Card, Flight, Hotel, Protocol Requests + Feedback')
    return
  }
  
  // Verify
  const { data, error: verifyError } = await supabase
    .from('request_assignments')
    .select('id')
    .limit(1)
  
  if (!verifyError) {
    console.log('✅ Table created and verified successfully!')
    console.log('🎉 request_assignments is ready for all request types!\n')
  } else {
    console.log('⚠️  Verification failed - please create table manually')
  }
}

runMigration().catch(console.error)
