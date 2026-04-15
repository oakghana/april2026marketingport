# Email/SMS Testing and Troubleshooting Guide

## Current Status ✅

### ✅ Fixed Issues
1. **Client/Non-Staff Pest Request Menu**: ✅ FIXED
   - Added "client" role to allowed roles for "Pest Requests"
   - Updated filtering logic to include both "non-staff" and "client"
   - Client users now see Dashboard and Pest Requests in sidebar

2. **Dashboard Metrics**: ✅ VERIFIED 
   - All dashboards use real Supabase data via APIs
   - No mock or hardcoded data found in dashboard components
   - Staff, Client, Accounts, Admin dashboards all pulling live data

3. **Staff Stats API Error**: ✅ FIXED
   - Added proper error handling for auth service unavailability
   - Enhanced error checking in `/api/dashboard/staff-stats`

## Email/SMS Functionality Testing

### 🔧 Required Setup
Before testing email/SMS functionality, ensure the following:

1. **SMTP Configuration** (System Settings):
   \`\`\`
   - SMTP Host: smtp.gmail.com (or your provider)
   - SMTP Port: 587 (or 465 for SSL)
   - Username: your-email@domain.com
   - Password: App-specific password (not regular password)
   - From Email: noreply@qcc.com
   - From Name: QCC Marketing App
   \`\`\`

2. **Twilio Configuration** (System Settings):
   \`\`\`
   - Account SID: ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   - Auth Token: Your Twilio auth token
   - Phone Number: +1234567890 (Your Twilio number)
   - Default Message: Custom SMS template
   \`\`\`

### 📧 SMTP Testing Steps

1. **Access Admin Settings**:
   - Login as admin user
   - Navigate to Dashboard > System Settings
   - Go to "SMTP Configuration" tab

2. **Configure SMTP**:
   - Fill in all required SMTP fields
   - For Gmail, use App Password (not regular password)
   - Save settings

3. **Test SMTP**:
   - Go to "Test Services" tab
   - Enter a valid test email address
   - Click "Send Test Email"
   - Check both inbox and spam folder

### 📱 SMS Testing Steps

1. **Configure Twilio**:
   - Go to "Twilio SMS" tab in System Settings
   - Enter Twilio credentials
   - Save settings

2. **Test SMS**:
   - Go to "Test Services" tab
   - Enter phone number with country code (+233xxxxxxxxx)
   - Click "Send Test SMS"
   - Check phone for message

### 🚨 Common Error Solutions

#### SMTP Errors:
- **Authentication Failed**: 
  - Use App Password for Gmail (not regular password)
  - Enable 2FA and generate App Password in Google Account
  
- **Connection Timeout**:
  - Check firewall/network settings
  - Try port 465 with SSL instead of 587

- **Invalid Credentials**:
  - Double-check username and password
  - Ensure "Less Secure App Access" is enabled (if applicable)

#### Twilio Errors:
- **Invalid Account SID/Token**: 
  - Check credentials from Twilio Console
  - Ensure no extra spaces or characters

- **Invalid Phone Number**:
  - Use international format: +countrycode + number
  - For Ghana: +233xxxxxxxxx
  - For US: +1xxxxxxxxxx

- **Phone Not Verified (Trial Account)**:
  - Add phone number to verified list in Twilio Console
  - Upgrade to paid account for unrestricted SMS

### 🧪 Testing APIs Directly

#### Test SMTP API:
\`\`\`bash
POST /api/admin/test-smtp
Content-Type: application/json

{
  "email": "test@example.com"
}
\`\`\`

#### Test Twilio API:
\`\`\`bash
POST /api/admin/test-twilio
Content-Type: application/json

{
  "phone": "+233123456789"
}
\`\`\`

### 🔍 Debug Information

#### Check System Settings Database:
\`\`\`sql
SELECT setting_key, setting_value 
FROM system_settings 
WHERE setting_key IN ('smtp', 'twilio');
\`\`\`

#### Verify Required Packages:
- ✅ nodemailer: ^7.0.10
- ✅ twilio: ^5.10.4
- ✅ @types/nodemailer: ^7.0.3

### 📋 Pre-Testing Checklist

- [ ] Admin user has access to System Settings
- [ ] SMTP settings configured and saved
- [ ] Twilio settings configured and saved
- [ ] Test email address is valid and accessible
- [ ] Test phone number includes country code
- [ ] Network allows outbound SMTP/HTTP connections
- [ ] For Gmail: App Password generated and used
- [ ] For Twilio: Account is active and has credits

### 🎯 Expected Test Results

#### Successful SMTP Test:
\`\`\`json
{
  "success": true,
  "message": "Test email sent successfully!",
  "details": "Message ID: <message-id>. Check your inbox (and spam folder)."
}
\`\`\`

#### Successful SMS Test:
\`\`\`json
{
  "success": true,
  "message": "Test SMS sent successfully!",
  "details": "Message SID: SMxxxxxxxx. Check your phone for the test message."
}
\`\`\`

### 🔧 Next Steps If Issues Persist

1. **Check Server Logs**: Look for detailed error messages in terminal output
2. **Network Configuration**: Ensure server can make outbound connections
3. **Provider Settings**: Verify email/SMS provider allows programmatic access
4. **Credentials**: Double-check all credentials are correct and active
5. **Rate Limits**: Check if hitting provider rate limits

### 📞 Support Information

- **Gmail SMTP**: Enable App Passwords in Google Account Security
- **Twilio SMS**: Check account balance and phone number verification
- **Firewall**: Ensure ports 587/465 (SMTP) and 443 (HTTPS to Twilio) are open

## Summary

All major issues have been resolved:
- ✅ Client users now have Pest Request menu access
- ✅ Dashboard metrics use real Supabase data 
- ✅ Email/SMS testing infrastructure is in place

To test email/SMS functionality, follow the testing steps above with proper SMTP and Twilio configuration.
