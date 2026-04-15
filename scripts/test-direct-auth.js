// =====================================================
// TEST: Create user using DIRECT connection (not pooled)
// =====================================================
// This tests if the issue is with the pooled connection
// =====================================================

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log('🔧 Supabase URL:', supabaseUrl);
console.log('🔧 Service Role Key exists:', !!serviceRoleKey);
console.log('🔧 Service Role Key length:', serviceRoleKey?.length);

// Create admin client
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  },
  db: {
    schema: 'public'
  }
});

async function testUserCreation() {
  console.log('\n📝 Testing user creation with admin.createUser()...\n');
  
  const testEmail = `test.user.${Date.now()}@example.com`;
  const testPassword = 'TestPassword123!';
  
  try {
    const { data, error } = await supabase.auth.admin.createUser({
      email: testEmail,
      password: testPassword,
      email_confirm: true,
      user_metadata: {
        full_name: 'Test User'
      }
    });

    if (error) {
      console.error('❌ FAILED to create user');
      console.error('Error object:', JSON.stringify(error, null, 2));
      console.error('\nError details:');
      console.error('  Name:', error.name);
      console.error('  Message:', error.message);
      console.error('  Status:', error.status);
      console.error('  Code:', error.code);
      process.exit(1);
    }

    console.log('✅ SUCCESS! User created:');
    console.log('  User ID:', data.user.id);
    console.log('  Email:', data.user.email);
    console.log('  Created at:', data.user.created_at);
    
    console.log('\n🧹 Cleaning up - deleting test user...');
    const { error: deleteError } = await supabase.auth.admin.deleteUser(data.user.id);
    
    if (deleteError) {
      console.error('⚠️ Could not delete test user:', deleteError.message);
      console.log('📝 Please manually delete user:', data.user.id);
    } else {
      console.log('✅ Test user deleted successfully');
    }
    
    console.log('\n✅ TEST PASSED - Registration should work!');
    process.exit(0);
    
  } catch (err) {
    console.error('❌ Unexpected error:', err);
    process.exit(1);
  }
}

testUserCreation();
