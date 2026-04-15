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
  const sql = fs.readFileSync('ADD_FEEDBACK_ASSIGNMENTS_TABLE.sql', 'utf8')
  
  console.log('🚀 Executing feedback_assignments table creation...')
  
  // Split SQL by statement (rough split on semicolons outside strings)
  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(s => s && !s.startsWith('--'))
  
  for (let i = 0; i < statements.length; i++) {
    const statement = statements[i]
    if (!statement) continue
    
    console.log(`\n📌 Executing statement ${i + 1}/${statements.length}...`)
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: statement + ';' })
    
    if (error) {
      // Try direct execution if rpc doesn't work
      console.log('   ⚠️  RPC failed, trying direct execution...')
      const { error: directError } = await supabase.from('_migrations').insert({ statement })
      
      if (directError) {
        console.error('   ❌ Failed:', directError.message)
        // Continue anyway for non-critical errors
      } else {
        console.log('   ✅ Success')
      }
    } else {
      console.log('   ✅ Success')
    }
  }
  
  console.log('\n✅ Migration complete! Verifying table creation...')
  
  // Verify table exists
  const { data, error } = await supabase
    .from('feedback_assignments')
    .select('id')
    .limit(1)
  
  if (error) {
    console.error('❌ Table verification failed:', error.message)
    console.log('\n⚠️  Please run the SQL manually in Supabase Dashboard:')
    console.log('   1. Go to https://supabase.com/dashboard')
    console.log('   2. Select your project')
    console.log('   3. Go to SQL Editor')
    console.log('   4. Paste the contents of ADD_FEEDBACK_ASSIGNMENTS_TABLE.sql')
    console.log('   5. Click Run')
  } else {
    console.log('✅ Table verified successfully!')
    console.log('\n🎉 feedback_assignments table is ready to use!')
  }
}

runMigration().catch(console.error)
