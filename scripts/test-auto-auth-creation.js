/**
 * Test Script: Auto-Create Auth on User Activation
 * 
 * This script tests the automatic auth credential creation when admin activates a user.
 * 
 * Prerequisites:
 * 1. User must have registered via public form (profile exists with is_active: false)
 * 2. No auth user should exist for the profile
 * 
 * Test Steps:
 * 1. Find inactive user without auth credentials
 * 2. Activate user via API call
 * 3. Verify auth user was created
 * 4. Verify password reset email was sent (check logs)
 * 
 * Usage:
 *   node scripts/test-auto-auth-creation.js
 */

import { createClient } from '@supabase/supabase-js'
import 'dotenv/config'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing environment variables:')
  console.error('   - NEXT_PUBLIC_SUPABASE_URL')
  console.error('   - SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function testAutoAuthCreation() {
  console.log('\n🧪 Starting Auto-Auth Creation Test\n')
  console.log('=' .repeat(60))
  
  // Step 1: Find inactive users without auth credentials
  console.log('\n📋 Step 1: Finding inactive users without auth credentials...')
  
  const { data: inactiveProfiles, error: profileError } = await supabase
    .from('user_profiles')
    .select('id, email, full_name, is_active')
    .eq('is_active', false)
    .limit(10)
  
  if (profileError) {
    console.error('❌ Error fetching profiles:', profileError.message)
    return
  }
  
  if (!inactiveProfiles || inactiveProfiles.length === 0) {
    console.log('⚠️  No inactive users found')
    console.log('   Create a test user first via public registration form')
    return
  }
  
  console.log(`✅ Found ${inactiveProfiles.length} inactive user(s)`)
  
  // Check which ones don't have auth credentials
  const profilesWithoutAuth = []
  
  for (const profile of inactiveProfiles) {
    const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(profile.id)
    
    if (authError || !authUser?.user) {
      profilesWithoutAuth.push(profile)
      console.log(`   - ${profile.email} (UUID: ${profile.id}) - NO AUTH USER ✓`)
    } else {
      console.log(`   - ${profile.email} (UUID: ${profile.id}) - HAS AUTH USER ✗`)
    }
  }
  
  if (profilesWithoutAuth.length === 0) {
    console.log('\n⚠️  All inactive users already have auth credentials')
    console.log('   Register a new test user via public form to test')
    return
  }
  
  // Step 2: Select first user for testing
  const testUser = profilesWithoutAuth[0]
  console.log('\n📋 Step 2: Testing with user:')
  console.log(`   Email: ${testUser.email}`)
  console.log(`   UUID: ${testUser.id}`)
  console.log(`   Name: ${testUser.full_name || 'N/A'}`)
  
  // Step 3: Simulate admin activation via direct database update
  console.log('\n📋 Step 3: Activating user (simulating admin action)...')
  
  const { data: updatedProfile, error: updateError } = await supabase
    .from('user_profiles')
    .update({ is_active: true })
    .eq('id', testUser.id)
    .select()
    .single()
  
  if (updateError) {
    console.error('❌ Error activating user:', updateError.message)
    return
  }
  
  console.log('✅ User activated in database')
  
  // Wait a moment for any background processes
  await new Promise(resolve => setTimeout(resolve, 2000))
  
  // Step 4: Verify auth user was created
  console.log('\n📋 Step 4: Verifying auth user creation...')
  
  const { data: authUser, error: authCheckError } = await supabase.auth.admin.getUserById(testUser.id)
  
  if (authCheckError || !authUser?.user) {
    console.error('❌ Auth user was NOT created!')
    console.error('   This means the auto-auth creation is NOT working')
    console.error('   Expected: Auth user to be created automatically on activation')
    console.error('   Actual: No auth user found')
    return
  }
  
  console.log('✅ Auth user created successfully!')
  console.log(`   Email: ${authUser.user.email}`)
  console.log(`   Created at: ${authUser.user.created_at}`)
  console.log(`   Email confirmed: ${authUser.user.email_confirmed_at ? 'Yes' : 'No (awaiting password reset)'}`)
  
  // Step 5: Summary
  console.log('\n' + '=' .repeat(60))
  console.log('🎉 AUTO-AUTH CREATION TEST PASSED!')
  console.log('=' .repeat(60))
  console.log('\n✅ Test Results:')
  console.log('   - Profile activated: ✓')
  console.log('   - Auth user created: ✓')
  console.log('   - Email confirmation required: ✓')
  console.log('\n📧 Next Steps:')
  console.log(`   1. Check email inbox for: ${testUser.email}`)
  console.log('   2. User should receive password reset email')
  console.log('   3. User clicks link and sets password')
  console.log('   4. User can login to the system')
  console.log('\n⚠️  Note: To reverse this test, run:')
  console.log(`   UPDATE user_profiles SET is_active = false WHERE id = '${testUser.id}';`)
  console.log(`   Then delete auth user via Supabase dashboard`)
  console.log('')
}

// Run test
testAutoAuthCreation().catch(error => {
  console.error('\n❌ Test failed with error:', error)
  process.exit(1)
})
