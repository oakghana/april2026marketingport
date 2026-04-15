/**
 * NUCLEAR CLEANUP: Delete ALL auth users except protected ones
 * This uses Supabase Admin API to delete auth users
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

// Protected emails that should NOT be deleted
const PROTECTED_EMAILS = [
  'headmarketing@qccgh.com',
  'ohemengappiah@qccgh.com',
  'ohemengappiah@gmail.com',
  'homarketing@qccgh.com',
  'itstaff@qccgh.com',
  'staff.accounts@qcc.com',
  'staff@qccgh.com',
  'client@gmail.com'
]

async function nuclearCleanup() {
  console.log('=' .repeat(70))
  console.log('🔥 NUCLEAR CLEANUP: DELETE ALL USERS EXCEPT PROTECTED ONES')
  console.log('=' .repeat(70))
  console.log('')
  console.log('🛡️  Protected emails (will NOT be deleted):')
  PROTECTED_EMAILS.forEach(email => console.log(`   ✅ ${email}`))
  console.log('')
  
  // Step 1: Get all profiles
  const { data: allProfiles, error: profilesError } = await supabase
    .from('user_profiles')
    .select('id, email, full_name, is_active')

  if (profilesError) {
    console.error('❌ Error fetching profiles:', profilesError)
    return
  }

  console.log(`📊 Found ${allProfiles.length} total profiles\n`)

  // Step 2: Filter to get profiles that should be deleted
  const profilesToDelete = allProfiles.filter(
    profile => !PROTECTED_EMAILS.includes(profile.email.toLowerCase())
  )

  const protectedProfiles = allProfiles.filter(
    profile => PROTECTED_EMAILS.includes(profile.email.toLowerCase())
  )

  console.log(`🗑️  Profiles to DELETE: ${profilesToDelete.length}`)
  console.log(`🛡️  Profiles to KEEP: ${protectedProfiles.length}\n`)

  if (profilesToDelete.length === 0) {
    console.log('✅ No profiles to delete. All existing profiles are protected.')
    return
  }

  console.log('⚠️  WARNING: This will permanently delete the following users:\n')
  profilesToDelete.forEach((profile, index) => {
    console.log(`   ${index + 1}. ${profile.email} (${profile.full_name || 'N/A'}) - ${profile.is_active ? 'ACTIVE' : 'INACTIVE'}`)
  })
  console.log('')

  // Ask for confirmation
  const readline = require('readline').createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  readline.question('⚠️  Type "DELETE ALL" to confirm this action: ', async (answer) => {
    readline.close()

    if (answer !== 'DELETE ALL') {
      console.log('\n❌ Operation cancelled. Users were NOT deleted.')
      return
    }

    console.log('\n🚀 Starting deletion process...\n')

    let deletedAuthUsers = 0
    let deletedProfiles = 0
    let failedDeletions = 0

    for (const profile of profilesToDelete) {
      console.log(`🗑️  Deleting: ${profile.email} (${profile.id})`)

      try {
        // Delete auth user first
        const { error: authError } = await supabase.auth.admin.deleteUser(profile.id)

        if (authError) {
          console.log(`   ⚠️  Auth deletion skipped: ${authError.message}`)
        } else {
          deletedAuthUsers++
          console.log(`   ✅ Auth user deleted`)
        }

        // Delete profile
        const { error: profileError } = await supabase
          .from('user_profiles')
          .delete()
          .eq('id', profile.id)

        if (profileError) {
          console.log(`   ❌ Profile deletion failed: ${profileError.message}`)
          failedDeletions++
        } else {
          deletedProfiles++
          console.log(`   ✅ Profile deleted`)
        }
      } catch (error) {
        console.log(`   ❌ Unexpected error: ${error.message}`)
        failedDeletions++
      }

      console.log('')
    }

    console.log('=' .repeat(70))
    console.log('Cleanup Complete!')
    console.log('=' .repeat(70))
    console.log(`✅ Auth users deleted: ${deletedAuthUsers}`)
    console.log(`✅ Profiles deleted: ${deletedProfiles}`)
    console.log(`❌ Failed deletions: ${failedDeletions}`)
    console.log(`🛡️  Protected users remaining: ${protectedProfiles.length}`)
    console.log('')
    console.log('📊 Remaining protected users:')
    protectedProfiles.forEach((profile, index) => {
      console.log(`   ${index + 1}. ${profile.email} - ${profile.is_active ? 'ACTIVE' : 'INACTIVE'}`)
    })
  })
}

nuclearCleanup().catch(console.error)
