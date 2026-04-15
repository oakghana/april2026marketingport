/**
 * Clean Auth Users Table (Safe Method)
 * Deletes all auth.users except protected emails using Supabase Admin API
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

async function cleanAuthUsers() {
  console.log('🧹 CLEANING AUTH.USERS TABLE...')
  console.log('🛡️  Protected emails:', PROTECTED_EMAILS.join(', '))
  console.log('')

  // Get all auth users using pagination
  let allAuthUsers = []
  let page = 1
  const perPage = 1000
  
  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page: page,
      perPage: perPage,
    })

    if (error) {
      console.error('❌ Error listing users:', error)
      return
    }

    if (!data.users || data.users.length === 0) {
      break
    }

    allAuthUsers = allAuthUsers.concat(data.users)
    
    if (data.users.length < perPage) {
      break
    }
    
    page++
  }

  console.log(`📊 Found ${allAuthUsers.length} auth users`)
  console.log('')

  // Filter users to delete
  const usersToDelete = allAuthUsers.filter(
    (user) => !PROTECTED_EMAILS.includes(user.email?.toLowerCase() || '')
  )

  const protectedUsers = allAuthUsers.filter((user) =>
    PROTECTED_EMAILS.includes(user.email?.toLowerCase() || '')
  )

  console.log(`🗑️  Users to delete: ${usersToDelete.length}`)
  console.log(`🛡️  Protected users: ${protectedUsers.length}`)
  console.log('')

  if (usersToDelete.length === 0) {
    console.log('✅ No users to delete!')
    
    console.log('\n🛡️  PROTECTED USERS:')
    protectedUsers.forEach((user) => {
      console.log(`   ✅ ${user.email}`)
    })
    return
  }

  console.log('⚠️  WARNING: This will delete auth users AND their profiles:')
  usersToDelete.forEach((user) => {
    console.log(`   - ${user.email}`)
  })
  console.log('')

  const { createInterface } = await import('readline')
  const readline = createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  readline.question('❓ Type "CLEAN AUTH" to confirm: ', async (answer) => {
    readline.close()

    if (answer !== 'CLEAN AUTH') {
      console.log('\n❌ Cleanup cancelled')
      return
    }

    console.log('\n🚀 Cleaning auth.users table...\n')

    let deleted = 0
    let failed = 0

    for (const user of usersToDelete) {
      console.log(`🗑️  Deleting: ${user.email} (${user.id})`)

      // Delete from auth (this will cascade to profile if trigger exists)
      const { error } = await supabase.auth.admin.deleteUser(user.id)

      if (error) {
        console.log(`   ❌ Failed: ${error.message}`)
        failed++
      } else {
        console.log(`   ✅ Deleted`)
        deleted++
        
        // Also delete profile to be sure
        await supabase.from('user_profiles').delete().eq('id', user.id)
      }
    }

    console.log('\n' + '='.repeat(60))
    console.log('🎉 AUTH CLEANUP COMPLETE!')
    console.log('='.repeat(60))
    console.log(`✅ Deleted: ${deleted}`)
    console.log(`❌ Failed: ${failed}`)
    console.log('')

    console.log('🛡️  REMAINING PROTECTED USERS:')
    protectedUsers.forEach((user) => {
      console.log(`   ✅ ${user.email}`)
    })
    console.log('')
    console.log('✅ Auth table is now clean!')
    console.log('✅ You can now register new users without issues!')
  })
}

cleanAuthUsers().catch(console.error)
