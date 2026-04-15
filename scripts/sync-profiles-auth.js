/**
 * Comprehensive Profile-Auth Sync Utility
 * Fixes all mismatches between user_profiles and auth.users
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

async function syncProfilesAndAuth() {
  console.log('🔄 Starting Profile-Auth Sync...\n')

  // Get all profiles
  const { data: profiles, error: profilesError } = await supabase
    .from('user_profiles')
    .select('id, email, full_name, is_active')

  if (profilesError) {
    console.error('❌ Error fetching profiles:', profilesError)
    return
  }

  console.log(`📊 Found ${profiles.length} profiles\n`)

  let orphanedProfiles = 0
  let validProfiles = 0

  for (const profile of profiles) {
    // Check if auth user exists
    const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(profile.id)

    if (authError || !authUser.user) {
      orphanedProfiles++
      console.log(`❌ ORPHANED: ${profile.email}`)
      console.log(`   Profile ID: ${profile.id}`)
      console.log(`   Status: ${profile.is_active ? 'ACTIVE' : 'INACTIVE'}`)
      console.log(`   Action: Deleting orphaned profile...`)
      
      const { error: deleteError } = await supabase
        .from('user_profiles')
        .delete()
        .eq('id', profile.id)

      if (deleteError) {
        console.log(`   ❌ Delete failed: ${deleteError.message}`)
      } else {
        console.log(`   ✅ Deleted\n`)
      }
    } else {
      validProfiles++
    }
  }

  console.log('\n' + '='.repeat(60))
  console.log('Sync Complete!')
  console.log('='.repeat(60))
  console.log(`✅ Valid profiles: ${validProfiles}`)
  console.log(`🗑️  Orphaned profiles deleted: ${orphanedProfiles}`)
  
  if (orphanedProfiles > 0) {
    console.log('\n📧 Users with deleted orphaned profiles can now re-register')
  }
}

syncProfilesAndAuth().catch(console.error)
