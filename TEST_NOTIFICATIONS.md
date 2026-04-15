# 📧 Email & SMS Testing Guide

## QCC Marketing App - Notification System Test

This guide will help you test your SMTP (Email) and Twilio (SMS) configurations.

---

## 🎯 Test Recipients

- **Email:** ohemengappiah@gmail.com
- **Phone:** +233208161477

---

## ✅ Prerequisites

Before testing, ensure:

1. ✓ Dev server is running (`npm run dev`)
2. ✓ You are logged in as **admin** in the browser
3. ✓ SMTP settings are configured in System Settings
4. ✓ Twilio settings are configured in System Settings

---

## 🚀 Method 1: Browser Console (Easiest)

1. **Open your browser** and navigate to: `http://localhost:3000`
2. **Log in as admin**
3. **Open browser console** (F12 or Right-click → Inspect → Console)
4. **Copy and paste** this code into the console:

\`\`\`javascript
// Test both Email and SMS
fetch('/api/admin/test-notifications', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'ohemengappiah@gmail.com',
    phone: '+233208161477',
    testType: 'both'
  })
})
.then(res => res.json())
.then(data => {
  console.log('📊 TEST RESULTS:', data);
  
  // Email Result
  if (data.results?.email) {
    console.log('\n📧 EMAIL TEST:');
    console.log(data.results.email.success ? '✅ SUCCESS' : '❌ FAILED');
    console.log('Message:', data.results.email.message);
    console.log('Details:', data.results.email.details);
  }
  
  // SMS Result
  if (data.results?.sms) {
    console.log('\n📱 SMS TEST:');
    console.log(data.results.sms.success ? '✅ SUCCESS' : '❌ FAILED');
    console.log('Message:', data.results.sms.message);
    console.log('Details:', data.results.sms.details);
  }
  
  console.log('\n✨ Check your email and phone for test messages!');
})
.catch(err => console.error('❌ Error:', err));
\`\`\`

---

## 🚀 Method 2: PowerShell Command

Open PowerShell and run:

\`\`\`powershell
# Test both Email and SMS
Invoke-WebRequest -Uri "http://localhost:3000/api/admin/test-notifications" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"email":"ohemengappiah@gmail.com","phone":"+233208161477","testType":"both"}' `
  -UseBasicParsing
\`\`\`

**For Email Only:**
\`\`\`powershell
Invoke-WebRequest -Uri "http://localhost:3000/api/admin/test-notifications" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"email":"ohemengappiah@gmail.com","testType":"email"}' `
  -UseBasicParsing
\`\`\`

**For SMS Only:**
\`\`\`powershell
Invoke-WebRequest -Uri "http://localhost:3000/api/admin/test-notifications" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"phone":"+233208161477","testType":"sms"}' `
  -UseBasicParsing
\`\`\`

---

## 🚀 Method 3: Node.js Script

Run the pre-built test script:

\`\`\`bash
node test-notifications.js
\`\`\`

**Note:** You must be logged in as admin in your browser first!

---

## 📊 Expected Results

### ✅ Successful Email Test

You should receive an email at **ohemengappiah@gmail.com** with:
- Subject: "QCC Marketing App - Email Test"
- Beautiful HTML template with gradient header
- Test details including timestamp
- Confirmation that SMTP is working

### ✅ Successful SMS Test

You should receive an SMS at **+233208161477** with:
- Message: "QCC Marketing App SMS Test"
- Test timestamp
- Confirmation that Twilio is working
- Information about system capabilities

---

## 🔧 Troubleshooting

### Email Not Sending

1. **Check SMTP Settings:**
   - Go to Dashboard → System Settings → SMTP Configuration
   - Verify Host, Port, Username, Password
   - Typical ports: 587 (TLS), 465 (SSL)

2. **Common Issues:**
   - ❌ Invalid credentials
   - ❌ Wrong SMTP host/port
   - ❌ Email blocked by spam filter
   - ❌ Less secure app access disabled (Gmail)

3. **Gmail Users:**
   - Enable "Less secure app access" OR
   - Use App-specific password

### SMS Not Sending

1. **Check Twilio Settings:**
   - Go to Dashboard → System Settings → Twilio Configuration
   - Verify Account SID, Auth Token, Phone Number

2. **Common Issues:**
   - ❌ Invalid Twilio credentials
   - ❌ Phone number not verified (trial accounts)
   - ❌ Wrong phone format (must include country code: +233...)
   - ❌ Insufficient Twilio credits

3. **Trial Account Limitations:**
   - Must verify phone numbers before sending
   - Limited to verified numbers only
   - Messages include Twilio trial watermark

---

## 🎯 API Response Format

\`\`\`json
{
  "success": true,
  "results": {
    "email": {
      "success": true,
      "message": "Test email sent successfully!",
      "details": "Message ID: <abc123@smtp.server> Check your inbox"
    },
    "sms": {
      "success": true,
      "message": "Test SMS sent successfully!",
      "details": "Message SID: SM123abc... Check your phone"
    }
  },
  "summary": {
    "testType": "both",
    "emailTested": true,
    "smsTested": true,
    "timestamp": "2025-11-08T..."
  }
}
\`\`\`

---

## 📱 What Messages Look Like

### Email Content
- Modern gradient header (purple/pink)
- Professional HTML formatting
- Test details table
- Success confirmation
- Call-to-action button
- QCC branding

### SMS Content
\`\`\`
QCC Marketing App SMS Test - [Date/Time]

✓ Your Twilio configuration is working correctly!

Your system can now send:
- Payment reminders
- Request notifications
- Status updates

This is a test message from QCC Marketing & Accounts Management System.
\`\`\`

---

## 🔒 Security Notes

1. ✅ Only **admin users** can run tests
2. ✅ Authentication required (must be logged in)
3. ✅ All credentials stored encrypted in database
4. ✅ Test logs recorded for audit trail

---

## 💡 Next Steps After Successful Test

Once both tests pass:

1. ✅ Email system ready for:
   - Estimate PDFs
   - Invoice delivery
   - Payment reminders
   - HOD approval notifications
   - Request status updates

2. ✅ SMS system ready for:
   - Payment reminders
   - Urgent notifications
   - Quick status updates
   - OTP verification (future)

---

## 📞 Support

If tests fail after following troubleshooting:
1. Check server logs in terminal
2. Verify System Settings configuration
3. Test credentials directly with provider
4. Contact SMTP/Twilio support if credentials work elsewhere

---

**Last Updated:** November 8, 2025
**Test Recipients:** ohemengappiah@gmail.com | +233208161477
