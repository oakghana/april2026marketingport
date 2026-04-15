// Manual user creation workaround
// This bypasses the problematic auth trigger by creating users manually

require('dotenv').config({ path: '.env.local' })
const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY // Service role key for admin operations

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables')
  process.exit(1)
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

async function testTriggerLogging() {
  const testEmail = 'testuser-' + Date.now() + '@example.com'
  const testPassword = 'TempPass123!'
  
  try {
    console.log('🔄 Testing auth trigger with logging')
    console.log('📧 Test email:', testEmail)
    
    // This will trigger the instrumented auth.users trigger
    console.log('\n1️⃣ Creating auth user (will trigger create_profile_for_user)...')
    
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: testEmail,
      password: testPassword,
      email_confirm: true
    })
    
    if (authError) {
      console.error('❌ Auth creation failed:', authError)
      console.log('\n2️⃣ Now check the debug log with:')
      console.log('   node scripts/run-sql.js scripts/CHECK-AUTH-DEBUG-LOG.sql')
      return false
    }
    
    console.log('✅ Auth user created successfully!')
    console.log('📋 User ID:', authData.user?.id)
    console.log('\n🎉 SUCCESS! The trigger worked!')
    console.log('\n2️⃣ Check the debug log to see trigger execution details:')
    console.log('   node scripts/run-sql.js scripts/CHECK-AUTH-DEBUG-LOG.sql')
    
    return true
    
  } catch (error) {
    console.error('💥 Unexpected error:', error)
    return false
  }
}

// Run the test
testTriggerLogging()
  .then((success) => {
    if (success) {
      console.log('\n✅ Test completed - check debug log for details')
    } else {
      console.log('\n❌ Test failed - check debug log for error details')
      process.exit(1)
    }
  })
  .catch((error) => {
    console.error('\n💥 Test crashed:', error)
    process.exit(1)
  })
