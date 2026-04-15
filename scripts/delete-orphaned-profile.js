/**
 * Delete Orphaned Profile for Specific Email
 * This deletes profiles that exist but have no auth user
 */

import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as path from 'path'

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

const EMAIL_TO_FIX = 'jjjj@gmail.com'

async function fixOrphanedProfile() {
  console.log('🔍 Checking for orphaned profile:', EMAIL_TO_FIX)
  
  // Check if profile exists
  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('id, email, full_name')
    .eq('email', EMAIL_TO_FIX)
    .single()

  if (profileError || !profile) {
    console.log('✅ No profile found. User can register.')
    return
  }

  console.log('📋 Found profile:', profile)
  console.log('   UUID:', profile.id)

  // Check if auth user exists
  const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(profile.id)

  if (authError || !authUser.user) {
    console.log('❌ No auth user found for this profile (ORPHANED)')
    console.log('🗑️  Deleting orphaned profile...')
    
    const { error: deleteError } = await supabase
      .from('user_profiles')
      .delete()
      .eq('id', profile.id)

    if (deleteError) {
      console.error('❌ Failed to delete profile:', deleteError.message)
      return
    }

    console.log('✅ Orphaned profile deleted successfully!')
    console.log('👤 User can now register with email:', EMAIL_TO_FIX)
  } else {
    console.log('✅ Auth user exists. Profile is valid. No action needed.')
  }
}

fixOrphanedProfile().catch(console.error)
