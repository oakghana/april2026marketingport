/**
 * Test Script for Email (SMTP) and SMS (Twilio) Notifications
 * 
 * This script tests the notification system by sending:
 * - Test email to: ohemengappiah@gmail.com
 * - Test SMS to: +233208161477
 * 
 * Usage:
 * 1. Make sure your dev server is running (npm run dev)
 * 2. Make sure you're logged in as admin
 * 3. Run: node test-notifications.js
 */

const testNotifications = async () => {
  const API_URL = 'http://localhost:3000/api/admin/test-notifications'
  
  const testData = {
    email: 'ohemengappiah@gmail.com',
    phone: '+233208161477',
    testType: 'both' // Test both email and SMS
  }

  console.log('\n🚀 QCC Marketing App - Notification System Test')
  console.log('='.repeat(50))
  console.log('📧 Email Test: ohemengappiah@gmail.com')
  console.log('📱 SMS Test: +233208161477')
  console.log('='.repeat(50))
  console.log('\nSending test requests...\n')

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData),
      credentials: 'include', // Important for sending cookies
    })

    const result = await response.json()

    console.log('📊 TEST RESULTS')
    console.log('='.repeat(50))
    
    if (response.status === 401) {
      console.log('❌ Authentication Error')
      console.log('   → Please log in to the app as admin first')
      console.log('   → Then run this test again')
      return
    }

    if (response.status === 403) {
      console.log('❌ Authorization Error')
      console.log('   → Admin access required')
      console.log('   → Please log in with an admin account')
      return
    }

    // Email Results
    if (result.results?.email) {
      console.log('\n📧 EMAIL TEST (SMTP)')
      console.log('-'.repeat(50))
      if (result.results.email.success) {
        console.log('✅ Status: SUCCESS')
        console.log(`   Message: ${result.results.email.message}`)
        console.log(`   Details: ${result.results.email.details}`)
      } else {
        console.log('❌ Status: FAILED')
        console.log(`   Message: ${result.results.email.message}`)
        console.log(`   Details: ${result.results.email.details}`)
      }
    }

    // SMS Results
    if (result.results?.sms) {
      console.log('\n📱 SMS TEST (TWILIO)')
      console.log('-'.repeat(50))
      if (result.results.sms.success) {
        console.log('✅ Status: SUCCESS')
        console.log(`   Message: ${result.results.sms.message}`)
        console.log(`   Details: ${result.results.sms.details}`)
      } else {
        console.log('❌ Status: FAILED')
        console.log(`   Message: ${result.results.sms.message}`)
        console.log(`   Details: ${result.results.sms.details}`)
      }
    }

    // Overall Summary
    console.log('\n📈 SUMMARY')
    console.log('='.repeat(50))
    console.log(`Overall Status: ${result.success ? '✅ SUCCESS' : '❌ FAILED'}`)
    if (result.summary) {
      console.log(`Test Type: ${result.summary.testType}`)
      console.log(`Timestamp: ${new Date(result.summary.timestamp).toLocaleString()}`)
    }
    
    console.log('\n' + '='.repeat(50))
    console.log('Test completed!')
    console.log('\n💡 TIP: Check your email and phone for the test messages\n')

  } catch (error) {
    console.log('\n❌ ERROR')
    console.log('='.repeat(50))
    console.log('Failed to connect to the API')
    console.log('Error:', error.message)
    console.log('\nTroubleshooting:')
    console.log('1. Make sure the dev server is running (npm run dev)')
    console.log('2. Check that you are logged in as admin')
    console.log('3. Verify the API URL is correct: http://localhost:3000')
    console.log()
  }
}

// Run the test
testNotifications()
