const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')

// Load environment variables from .env.local
const envPath = '.env.local'
const envContent = fs.readFileSync(envPath, 'utf-8')
const lines = envContent.split('\n')

let supabaseUrl = ''
let supabaseKey = ''

lines.forEach(line => {
  const trimmed = line.trim()
  if (trimmed.startsWith('NEXT_PUBLIC_SUPABASE_URL=')) {
    supabaseUrl = trimmed.split('=')[1].trim().replace(/['"]/g, '')
  } else if (trimmed.startsWith('SUPABASE_SERVICE_ROLE_KEY=')) {
    supabaseKey = trimmed.split('=')[1].trim().replace(/['"]/g, '')
  }
})

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env.local')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function runMigration() {
  console.log('🚀 Running job_descriptions migration...')
  
  try {
    // Read the SQL file
    const sql = fs.readFileSync('ADD_JOB_DESCRIPTIONS_TO_ESTIMATES.sql', 'utf-8')
    
    // Execute the migration
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql })
    
    if (error) {
      // If exec_sql doesn't exist, try direct execution (this won't work in production but might in some setups)
      console.log('⚠️ exec_sql function not available, trying alternative method...')
      
      // Split into individual statements and execute
      const statements = sql.split(';').filter(s => s.trim())
      
      for (const statement of statements) {
        if (statement.trim()) {
          const { error: stmtError } = await supabase.from('estimates_table').select('id').limit(1)
          // This is a workaround - the real execution needs to be done via Supabase Dashboard
        }
      }
      
      console.log('\n⚠️ MANUAL MIGRATION REQUIRED')
      console.log('Please run the following SQL in Supabase Dashboard > SQL Editor:\n')
      console.log(sql)
      console.log('\nAfter running, press Enter to continue...')
      
      // Wait for user confirmation
      await new Promise(resolve => {
        process.stdin.once('data', resolve)
      })
    } else {
      console.log('✅ Migration completed successfully!')
      console.log('Job descriptions column added to estimates_table')
    }
  } catch (err) {
    console.error('❌ Migration failed:', err.message)
    console.log('\n📋 Please run this SQL manually in Supabase Dashboard:\n')
    const sql = fs.readFileSync('ADD_JOB_DESCRIPTIONS_TO_ESTIMATES.sql', 'utf-8')
    console.log(sql)
    process.exit(1)
  }
}

runMigration()
