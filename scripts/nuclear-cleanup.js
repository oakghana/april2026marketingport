/**
 * NUCLEAR CLEANUP: Delete all auth users except protected ones
 * This uses Supabase Admin API to delete auth.users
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
  'client@gmail.com',
]

async function nuclearCleanup() {
  console.log('🔥 NUCLEAR CLEANUP STARTING...')
  console.log('🛡️  Protected emails:', PROTECTED_EMAILS.join(', '))
  console.log('')

  // Step 1: Get all user profiles
  const { data: allProfiles, error: profilesError } = await supabase
    .from('user_profiles')
    .select('id, email, full_name')

  if (profilesError) {
    console.error('❌ Error fetching profiles:', profilesError)
    return
  }

  console.log(`📊 Total users found: ${allProfiles.length}`)
  console.log('')

  // Step 2: Filter out protected users
  const usersToDelete = allProfiles.filter(
    (user) => !PROTECTED_EMAILS.includes(user.email.toLowerCase())
  )

  const protectedUsers = allProfiles.filter((user) =>
    PROTECTED_EMAILS.includes(user.email.toLowerCase())
  )

  console.log(`🗑️  Users to delete: ${usersToDelete.length}`)
  console.log(`🛡️  Protected users: ${protectedUsers.length}`)
  console.log('')

  if (usersToDelete.length === 0) {
    console.log('✅ No users to delete!')
    return
  }

  console.log('⚠️  WARNING: This will permanently delete the following users:')
  usersToDelete.forEach((user) => {
    console.log(`   - ${user.email} (${user.full_name || 'No name'})`)
  })
  console.log('')

  // Ask for confirmation
  const readline = require('readline').createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  readline.question('❓ Type "DELETE ALL" to confirm: ', async (answer) => {
    readline.close()

    if (answer !== 'DELETE ALL') {
      console.log('\n❌ Cleanup cancelled')
      return
    }

    console.log('\n🚀 Starting deletion...\n')

    let deletedAuth = 0
    let deletedProfiles = 0
    let failedAuth = 0
    let failedProfiles = 0

    for (const user of usersToDelete) {
      console.log(`🗑️  Deleting: ${user.email}`)

      // Delete auth user first
      const { error: authError } = await supabase.auth.admin.deleteUser(user.id)

      if (authError) {
        console.log(`   ⚠️  Auth deletion failed: ${authError.message}`)
        failedAuth++
      } else {
        console.log(`   ✅ Auth user deleted`)
        deletedAuth++
      }

      // Delete profile
      const { error: profileError } = await supabase
        .from('user_profiles')
        .delete()
        .eq('id', user.id)

      if (profileError) {
        console.log(`   ⚠️  Profile deletion failed: ${profileError.message}`)
        failedProfiles++
      } else {
        console.log(`   ✅ Profile deleted`)
        deletedProfiles++
      }

      console.log('')
    }

    console.log('='.repeat(60))
    console.log('🎉 NUCLEAR CLEANUP COMPLETE!')
    console.log('='.repeat(60))
    console.log(`✅ Auth users deleted: ${deletedAuth}`)
    console.log(`✅ Profiles deleted: ${deletedProfiles}`)
    console.log(`❌ Auth deletions failed: ${failedAuth}`)
    console.log(`❌ Profile deletions failed: ${failedProfiles}`)
    console.log('')

    // Show remaining users
    console.log('🛡️  REMAINING PROTECTED USERS:')
    protectedUsers.forEach((user) => {
      console.log(`   ✅ ${user.email} (${user.full_name || 'No name'})`)
    })
    console.log('')
    console.log('✅ Database is now clean!')
  })
}

nuclearCleanup().catch(console.error)
