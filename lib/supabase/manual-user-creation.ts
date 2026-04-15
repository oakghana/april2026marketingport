// lib/supabase/manual-user-creation.ts
// Workaround for broken auth.users trigger - manually creates user profiles

import { createClient } from '@supabase/supabase-js'

export async function createUserManually(params: {
  email: string
  password: string
  fullName?: string
  roleId?: number
  departmentId?: number
  locationId?: number
  userType?: string
}) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables')
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })

  try {
    // Step 1: Create auth user WITHOUT triggering broken trigger
    // We'll handle profile creation manually
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: params.email,
      password: params.password,
      email_confirm: true
    })

    if (authError) {
      console.error('[Manual User Creation] Auth error:', authError)
      throw new Error(`Auth creation failed: ${authError.message}`)
    }

    if (!authData.user) {
      throw new Error('No user returned from auth creation')
    }

    console.log('[Manual User Creation] Auth user created:', authData.user.id)

    // Step 2: Manually create user profile using our RPC function
    // This bypasses the broken trigger entirely
    const { data: profileData, error: profileError } = await supabaseAdmin
      .rpc('manual_create_user_profile', {
        p_user_id: authData.user.id,
        p_email: params.email,
        p_full_name: params.fullName || null,
        p_role_id: params.roleId || null,
        p_department_id: params.departmentId || null,
        p_location_id: params.locationId || null,
        p_user_type: params.userType || 'staff'
      })

    if (profileError) {
      console.error('[Manual User Creation] Profile creation error:', profileError)
      
      // Cleanup: delete the auth user since profile creation failed
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id)
      
      throw new Error(`Profile creation failed: ${profileError.message}`)
    }

    console.log('[Manual User Creation] Profile created:', profileData)

    // Step 3: Verify the profile was created successfully
    const { data: verifyProfile, error: verifyError } = await supabaseAdmin
      .from('user_profiles')
      .select('id, email, full_name, role_id, department_id, location_id')
      .eq('id', authData.user.id)
      .single()

    if (verifyError) {
      console.error('[Manual User Creation] Profile verification failed:', verifyError)
      throw new Error(`Profile verification failed: ${verifyError.message}`)
    }

    console.log('[Manual User Creation] Profile verified:', verifyProfile)

    return {
      success: true,
      userId: authData.user.id,
      email: authData.user.email,
      profile: verifyProfile
    }

  } catch (error) {
    console.error('[Manual User Creation] Failed:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }
  }
}
