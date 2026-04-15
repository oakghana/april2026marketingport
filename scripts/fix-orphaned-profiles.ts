/**
 * Fix Orphaned User Profiles
 * Creates Supabase auth users for profiles that exist without auth accounts
 */

import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as path from 'path'

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env.local')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

const DEFAULT_TEMP_PASSWORD = 'ChangeMe123!'

async function findOrphanedProfiles() {
  console.log('🔍 Searching for orphaned profiles...\n')

  // Get all user profiles
  const { data: profiles, error: profileError } = await supabase
    .from('user_profiles')
    .select('id, email, full_name, user_type, is_active')
    .order('created_at', { ascending: false })

  if (profileError) {
    console.error('❌ Error fetching profiles:', profileError)
    return []
  }

  const orphaned = []

  // Check each profile for auth user
  for (const profile of profiles) {
    const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(profile.id)

    if (authError || !authUser.user) {
      orphaned.push(profile)
      console.log(`❌ ORPHANED: ${profile.full_name} (${profile.email})`)
      console.log(`   UUID: ${profile.id}`)
      console.log(`   Status: ${profile.is_active ? 'ACTIVE' : 'INACTIVE'}`)
      console.log('')
    }
  }

  return orphaned
}

async function createAuthForProfile(profile: any) {
  console.log(`\n🔧 Creating auth user for: ${profile.full_name} (${profile.email})`)

  try {
    // First, delete the existing profile temporarily
    console.log('   📋 Backing up profile data...')
    const profileBackup = { ...profile }

    console.log('   🗑️  Deleting orphaned profile...')
    const { error: deleteError } = await supabase
      .from('user_profiles')
      .delete()
      .eq('id', profile.id)

    if (deleteError) {
      console.error('   ❌ Failed to delete profile:', deleteError.message)
      return { success: false, error: deleteError.message }
    }

    // Create auth user (this will trigger the profile creation)
    console.log('   🔐 Creating auth user...')
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: profile.email,
      password: DEFAULT_TEMP_PASSWORD,
      email_confirm: true,
      user_metadata: {
        full_name: profile.full_name,
      },
    })

    if (authError) {
      console.error('   ❌ Failed to create auth user:', authError.message)
      
      // Attempt to restore the profile
      console.log('   🔄 Attempting to restore profile...')
      await supabase.from('user_profiles').insert(profileBackup)
      
      return { success: false, error: authError.message }
    }

    if (!authData.user) {
      console.error('   ❌ No user returned from auth creation')
      return { success: false, error: 'No user returned' }
    }

    // Update the new profile with the old data
    console.log('   📝 Updating profile with original data...')
    const { error: updateError } = await supabase
      .from('user_profiles')
      .update({
        full_name: profileBackup.full_name,
        phone: profileBackup.phone,
        user_type: profileBackup.user_type,
        role_id: profileBackup.role_id,
        department_id: profileBackup.department_id,
        location_id: profileBackup.location_id,
        is_active: profileBackup.is_active,
        staff_number: profileBackup.staff_number,
        rank: profileBackup.rank,
      })
      .eq('id', authData.user.id)

    if (updateError) {
      console.error('   ⚠️  Warning: Profile created but update failed:', updateError.message)
    }

    console.log(`   ✅ Success! Auth user created with UUID: ${authData.user.id}`)
    console.log(`   🔑 Temporary password: ${DEFAULT_TEMP_PASSWORD}`)
    console.log(`   📧 User should reset password on first login`)

    return { success: true, userId: authData.user.id }
  } catch (error: any) {
    console.error('   ❌ Unexpected error:', error.message)
    return { success: false, error: error.message }
  }
}

async function main() {
  console.log('=' .repeat(60))
  console.log('Fix Orphaned User Profiles')
  console.log('=' .repeat(60))
  console.log('')

  const orphaned = await findOrphanedProfiles()

  if (orphaned.length === 0) {
    console.log('✅ No orphaned profiles found! All profiles have auth users.')
    return
  }

  console.log(`\n📊 Found ${orphaned.length} orphaned profile(s)\n`)
  console.log('This script will:')
  console.log('1. Delete the orphaned profile')
  console.log('2. Create a new auth user with the same email')
  console.log('3. Recreate the profile with the original data')
  console.log(`4. Set temporary password: ${DEFAULT_TEMP_PASSWORD}`)
  console.log('\n⚠️  Users will need to reset their passwords!')
  console.log('')

  // Wait for user confirmation
  const readline = require('readline').createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  readline.question('Do you want to proceed? (yes/no): ', async (answer: string) => {
    readline.close()

    if (answer.toLowerCase() !== 'yes') {
      console.log('\n❌ Operation cancelled')
      return
    }

    console.log('\n🚀 Starting fix process...\n')

    let successCount = 0
    let failCount = 0

    for (const profile of orphaned) {
      const result = await createAuthForProfile(profile)
      if (result.success) {
        successCount++
      } else {
        failCount++
      }
    }

    console.log('\n' + '='.repeat(60))
    console.log('Fix Complete!')
    console.log('='.repeat(60))
    console.log(`✅ Successfully fixed: ${successCount}`)
    console.log(`❌ Failed: ${failCount}`)
    console.log(`\n🔑 Temporary password for all users: ${DEFAULT_TEMP_PASSWORD}`)
    console.log('📧 Notify users to reset their passwords on first login')
  })
}

main().catch(console.error)
