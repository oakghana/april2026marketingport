// =====================================================
// TEST: Create user WITHOUT email confirmation
// =====================================================
// This tests if the issue is email confirmation related
// =====================================================

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function testNoConfirm() {
  console.log('📝 TEST 1: Create user with email_confirm: false\n');
  
  const testEmail = `no.confirm.${Date.now()}@example.com`;
  
  try {
    const { data, error } = await supabase.auth.admin.createUser({
      email: testEmail,
      password: 'TestPassword123!',
      email_confirm: false, // Don't auto-confirm
      user_metadata: {
        full_name: 'Test No Confirm'
      }
    });

    if (error) {
      console.error('❌ TEST 1 FAILED');
      console.error('Error:', error.message);
      console.error('Code:', error.code);
    } else {
      console.log('✅ TEST 1 PASSED');
      console.log('User ID:', data.user.id);
      
      // Cleanup
      await supabase.auth.admin.deleteUser(data.user.id);
      console.log('🧹 Cleaned up test user\n');
    }
  } catch (err) {
    console.error('❌ TEST 1 EXCEPTION:', err.message);
  }

  console.log('\n📝 TEST 2: Create user WITHOUT password (email only)\n');
  
  const testEmail2 = `no.password.${Date.now()}@example.com`;
  
  try {
    const { data, error } = await supabase.auth.admin.createUser({
      email: testEmail2,
      email_confirm: true,
      user_metadata: {
        full_name: 'Test No Password'
      }
    });

    if (error) {
      console.error('❌ TEST 2 FAILED');
      console.error('Error:', error.message);
      console.error('Code:', error.code);
    } else {
      console.log('✅ TEST 2 PASSED');
      console.log('User ID:', data.user.id);
      
      // Cleanup
      await supabase.auth.admin.deleteUser(data.user.id);
      console.log('🧹 Cleaned up test user\n');
    }
  } catch (err) {
    console.error('❌ TEST 2 EXCEPTION:', err.message);
  }

  console.log('\n📝 TEST 3: Use signUp instead of admin.createUser\n');
  
  const testEmail3 = `signup.test.${Date.now()}@example.com`;
  
  try {
    const { data, error } = await supabase.auth.signUp({
      email: testEmail3,
      password: 'TestPassword123!',
      options: {
        data: {
          full_name: 'Test SignUp'
        }
      }
    });

    if (error) {
      console.error('❌ TEST 3 FAILED');
      console.error('Error:', error.message);
      console.error('Code:', error.code);
    } else {
      console.log('✅ TEST 3 PASSED');
      console.log('User ID:', data.user?.id);
      
      if (data.user) {
        // Cleanup
        await supabase.auth.admin.deleteUser(data.user.id);
        console.log('🧹 Cleaned up test user');
      }
    }
  } catch (err) {
    console.error('❌ TEST 3 EXCEPTION:', err.message);
  }

  console.log('\n======================================');
  console.log('TEST SUMMARY');
  console.log('======================================');
  console.log('If all tests fail: Supabase Auth is broken at project level');
  console.log('If TEST 3 passes: Use signUp() instead of admin.createUser()');
  console.log('If TEST 1/2 pass: Email confirmation issue');
}

testNoConfirm();
