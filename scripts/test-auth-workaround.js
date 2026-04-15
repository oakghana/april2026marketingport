// Test the auth workaround
require('dotenv').config({ path: '.env.local' })

// Import our workaround (using require for Node.js compatibility)
async function loadWorkaround() {
  // Since we're in Node.js context, we'll inline the workaround logic
  const { createClient } = require('@supabase/supabase-js')

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables')
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

  return {
    async createUserWithProfile(userData) {
      try {
        // Step 1: Create auth user with minimal data to avoid trigger
        console.log('🔐 Creating auth user...')
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: userData.email,
          password: userData.password,
          email_confirm: true,
          user_metadata: {
            bypass_trigger: true
          }
        })

        if (authError) {
          console.error('❌ Auth user creation failed:', authError)
          throw new Error(`Authentication setup failed: ${authError.message}`)
        }

        const userId = authData.user?.id
        if (!userId) {
          throw new Error('No user ID returned from auth creation')
        }

        console.log('✅ Auth user created:', userId)

        // Step 2: Manually create the user profile using our function
        console.log('👤 Creating user profile...')
        const { data: profileData, error: profileError } = await supabaseAdmin.rpc('manual_create_user_profile', {
          p_user_id: userId,
          p_email: userData.email,
          p_full_name: userData.full_name || userData.email.split('@')[0],
          p_role_id: userData.role_id || null,
          p_department_id: userData.department_id || null,
          p_location_id: userData.location_id || null,
          p_user_type: userData.user_type || 'staff'
        })

        if (profileError) {
          console.error('❌ Profile creation failed:', profileError)
          // Clean up the auth user if profile creation fails
          await supabaseAdmin.auth.admin.deleteUser(userId)
          throw new Error(`Profile creation failed: ${profileError.message}`)
        }

        console.log('✅ User profile created successfully')

        // Step 3: Verify the complete setup
        console.log('🔍 Verifying user setup...')
        const { data: completeUser, error: verifyError } = await supabaseAdmin
          .from('user_profiles')
          .select(`
            id,
            email,
            full_name,
            is_active,
            user_type,
            roles:role_id(id, name, display_name),
            departments:department_id(id, name),
            locations:location_id(id, name)
          `)
          .eq('id', userId)
          .single()

        if (verifyError) {
          console.error('❌ User verification failed:', verifyError)
          throw new Error(`User verification failed: ${verifyError.message}`)
        }

        return {
          success: true,
          user: {
            id: completeUser.id,
            email: completeUser.email,
            full_name: completeUser.full_name,
            is_active: completeUser.is_active,
            user_type: completeUser.user_type,
            role: completeUser.roles?.display_name || 'No Role',
            department: completeUser.departments?.name || 'No Department',
            location: completeUser.locations?.name || 'No Location'
          }
        }

      } catch (error) {
        console.error('💥 User creation failed:', error)
        return {
          success: false,
          error: error.message
        }
      }
    }
  }
}

async function testWorkaround() {
  const workaround = await loadWorkaround()
  
  const testUser = {
    email: `test-${Date.now()}@example.com`,
    password: 'TempPass123!',
    full_name: 'Test User Workaround'
  }

  console.log('🧪 Testing auth workaround with:', testUser.email)
  console.log('📧 This bypasses the broken auth.users trigger\n')
  
  const result = await workaround.createUserWithProfile(testUser)
  
  if (result.success) {
    console.log('\n🎉 WORKAROUND SUCCESSFUL!')
    console.log('📋 User Details:')
    console.log(`   ID: ${result.user.id}`)
    console.log(`   Email: ${result.user.email}`)
    console.log(`   Name: ${result.user.full_name}`)
    console.log(`   Role: ${result.user.role}`)
    console.log(`   Department: ${result.user.department}`)
    console.log(`   Location: ${result.user.location}`)
    console.log(`   Active: ${result.user.is_active}`)
    console.log('\n✅ You can now use this pattern for user creation until Supabase fixes the trigger issue')
  } else {
    console.log('\n❌ WORKAROUND FAILED:', result.error)
  }
  
  return result
}

// Run the test
testWorkaround()
  .then(() => process.exit(0))
  .catch(error => {
    console.error('Test crashed:', error)
    process.exit(1)
  })
