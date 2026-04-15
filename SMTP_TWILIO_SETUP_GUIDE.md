# SMTP & Twilio Setup Guide - Complete Configuration

## Part 1: SMTP Email Configuration

### Option A: Using Gmail (Recommended for Testing)

#### Step 1: Enable 2-Factor Authentication
1. Go to [Google Account Settings](https://myaccount.google.com/)
2. Click **Security** in the left sidebar
3. Scroll to **How you sign in to Google**
4. Enable **2-Step Verification** (if not already enabled)

#### Step 2: Generate App Password
1. After enabling 2FA, go back to **Security**
2. Under **How you sign in to Google**, click **2-Step Verification**
3. Scroll down and click **App passwords**
4. Select:
   - **App**: Mail
   - **Device**: Other (Custom name) - Enter "Marketing App"
5. Click **Generate**
6. **Copy the 16-character password** (format: xxxx xxxx xxxx xxxx)
   - Remove spaces when entering in .env file

#### Step 3: Configure Environment Variables
Add to your `.env.local` file:

\`\`\`env
# SMTP Configuration (Gmail)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-16-char-app-password-no-spaces
SMTP_FROM_EMAIL=your-email@gmail.com
SMTP_FROM_NAME=QCC Marketing System
\`\`\`

**Example:**
\`\`\`env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=marketing@gmail.com
SMTP_PASSWORD=abcdabcdabcdabcd
SMTP_FROM_EMAIL=marketing@gmail.com
SMTP_FROM_NAME=QCC Marketing System
\`\`\`

### Option B: Using Outlook/Office 365

\`\`\`env
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@outlook.com
SMTP_PASSWORD=your-password
SMTP_FROM_EMAIL=your-email@outlook.com
SMTP_FROM_NAME=QCC Marketing System
\`\`\`

### Option C: Using SendGrid (Production Recommended)

#### Step 1: Create SendGrid Account
1. Go to [SendGrid](https://sendgrid.com/)
2. Sign up for a free account (100 emails/day free)
3. Verify your email address

#### Step 2: Create API Key
1. Go to **Settings** > **API Keys**
2. Click **Create API Key**
3. Name: "Marketing App"
4. Permissions: **Full Access**
5. Click **Create & View**
6. **Copy the API key** (you won't see it again!)

#### Step 3: Verify Sender Identity
1. Go to **Settings** > **Sender Authentication**
2. Click **Verify a Single Sender**
3. Fill in your details and verify

#### Step 4: Configure Environment Variables
\`\`\`env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=apikey
SMTP_PASSWORD=YOUR_SENDGRID_API_KEY
SMTP_FROM_EMAIL=verified-sender@yourdomain.com
SMTP_FROM_NAME=QCC Marketing System
\`\`\`

### Testing SMTP Configuration

1. Restart your dev server after adding .env variables
2. Go to: `http://localhost:3000/dashboard/payment-reminders`
3. Click **Test Email Configuration**
4. Check the email inbox

**Common Issues:**
- ✅ **535 Authentication Failed**: Wrong password or not using App Password
- ✅ **Connection Timeout**: Check SMTP_HOST and SMTP_PORT
- ✅ **Self-signed certificate**: Set `SMTP_SECURE=false` for port 587

---

## Part 2: Twilio SMS Configuration

### Step 1: Create Twilio Account
1. Go to [Twilio](https://www.twilio.com/try-twilio)
2. Sign up for a free trial account
3. Verify your email and phone number

### Step 2: Get Trial Credits
- Free trial includes **$15.50 credit**
- Can send SMS to verified numbers only during trial

### Step 3: Get Your Account Credentials

#### Console Dashboard:
1. After logging in, you'll see your **Dashboard**
2. Find and copy these values:

\`\`\`
Account SID: <your_twilio_account_sid>
Auth Token: <your_twilio_auth_token>
\`\`\`

### Step 4: Get a Phone Number

#### Option A: Trial Number (Free)
1. In the Twilio Console, go to **Phone Numbers** > **Manage** > **Buy a number**
2. Select your country (e.g., United States)
3. Check **SMS** capability
4. Click **Search**
5. Click **Buy** on any number (it's free during trial)
6. Confirm purchase

**Your number will be in format:** +1234567890

#### Option B: Upgrade for Production
- Remove trial restrictions: $20 minimum
- Can send to any number
- Lower per-SMS cost

### Step 5: Verify Recipient Numbers (Trial Only)

During trial, you can only send SMS to **verified numbers**:

1. Go to **Phone Numbers** > **Manage** > **Verified Caller IDs**
2. Click **Add a new Caller ID**
3. Enter the recipient's phone number (e.g., +233xxxxxxxxx for Ghana)
4. Click **Call Me** or **Text Me**
5. Enter the verification code you receive
6. Repeat for all recipient numbers you want to test

### Step 6: Configure Environment Variables

Add to your `.env.local` file:

\`\`\`env
# Twilio Configuration
TWILIO_ACCOUNT_SID=<your_twilio_account_sid>
TWILIO_AUTH_TOKEN=<your_twilio_auth_token>
TWILIO_PHONE_NUMBER=+1234567890
\`\`\`

**Example (Ghana Numbers):**
\`\`\`env
TWILIO_ACCOUNT_SID=<your_twilio_account_sid>
TWILIO_AUTH_TOKEN=<your_twilio_auth_token>
TWILIO_PHONE_NUMBER=+1234567890
\`\`\`

**Phone Number Format:**
- Must include country code with `+`
- Ghana: `+233xxxxxxxxx`
- USA: `+1xxxxxxxxxx`
- No spaces, dashes, or parentheses

### Step 7: Test Twilio Configuration

1. Restart your dev server
2. Go to: `http://localhost:3000/dashboard/payment-reminders`
3. Click **Test SMS Configuration**
4. Check recipient phone for SMS

**Common Issues:**
- ✅ **21211: Invalid To Number**: Recipient not verified (trial) or wrong format
- ✅ **21608: Permission Denied**: From number doesn't belong to your account
- ✅ **20003: Authentication Failed**: Wrong Account SID or Auth Token
- ✅ **21610: Blacklisted**: Recipient opted out of SMS

---

## Part 3: Verify Configuration

### Complete .env.local File Example

\`\`\`env
# Database
DATABASE_URL=your-supabase-database-url
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# SMTP Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=marketing@gmail.com
SMTP_PASSWORD=abcdabcdabcdabcd
SMTP_FROM_EMAIL=marketing@gmail.com
SMTP_FROM_NAME=QCC Marketing System

# Twilio SMS Configuration
TWILIO_ACCOUNT_SID=<your_twilio_account_sid>
TWILIO_AUTH_TOKEN=<your_twilio_auth_token>
TWILIO_PHONE_NUMBER=+1234567890

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
\`\`\`

### Testing Checklist

1. **Restart Dev Server**
   \`\`\`bash
   # Stop the current server (Ctrl+C)
   # Clear build cache
   Remove-Item -Path ".next" -Recurse -Force -ErrorAction SilentlyContinue
   # Start fresh
   npm run dev
   \`\`\`

2. **Test Email**
   - Go to Payment Reminders page
   - Click "Test Email Configuration"
   - Should see success message
   - Check email inbox (including spam folder)

3. **Test SMS**
   - Go to Payment Reminders page
   - Click "Test SMS Configuration"
   - Should see success message
   - Check phone for SMS (may take 1-2 minutes)

4. **Send Real Reminder**
   - Select an overdue invoice
   - Click "Send Reminder"
   - Check both email and SMS delivery

---

## Part 4: Production Deployment

### Update Vercel Environment Variables

1. Go to your Vercel project dashboard
2. Click **Settings** > **Environment Variables**
3. Add all variables from `.env.local`:
   - SMTP_HOST
   - SMTP_PORT
   - SMTP_SECURE
   - SMTP_USER
   - SMTP_PASSWORD
   - SMTP_FROM_EMAIL
   - SMTP_FROM_NAME
   - TWILIO_ACCOUNT_SID
   - TWILIO_AUTH_TOKEN
   - TWILIO_PHONE_NUMBER

4. Select **Production**, **Preview**, and **Development** for each variable
5. Click **Save**
6. Redeploy your application

### Upgrade Twilio for Production

1. Go to Twilio Console > **Billing**
2. Add payment method
3. Add minimum $20 credit
4. Your account will be upgraded automatically
5. Can now send to any phone number (not just verified)

---

## Part 5: Troubleshooting

### Email Not Sending

**Check Console Logs:**
\`\`\`
[Email] Testing SMTP connection...
[Email] Connected to SMTP server
[Email] Email sent successfully
\`\`\`

**Common Fixes:**
1. Verify SMTP_PASSWORD has no spaces
2. Check SMTP_HOST and SMTP_PORT match your provider
3. Try SMTP_SECURE=false for port 587
4. Check email isn't in spam folder
5. Verify sender email is authenticated

### SMS Not Sending

**Check Console Logs:**
\`\`\`
[SMS] Sending SMS via Twilio...
[SMS] SMS sent successfully: SM1234567890abcdef
\`\`\`

**Common Fixes:**
1. Verify phone number format: +countrycode + number
2. Check recipient is verified (trial accounts)
3. Verify TWILIO_PHONE_NUMBER matches your Twilio number
4. Check Twilio dashboard for error logs
5. Ensure sufficient trial credit

### Still Having Issues?

1. **Check .env.local is loaded:**
   - Add `console.log(process.env.SMTP_HOST)` in your API route
   - Should NOT be undefined

2. **Check environment variables in Vercel:**
   - Dashboard > Settings > Environment Variables
   - Redeploy after changes

3. **Check Twilio Logs:**
   - Twilio Console > Monitor > Logs > Messaging
   - See detailed error messages

4. **Check Email Provider:**
   - Some providers require additional security settings
   - Gmail: Ensure "Less secure app access" is NOT enabled (use App Password instead)
   - Outlook: May require OAuth2 setup

---

## Quick Reference

### Gmail App Password
1. Google Account > Security > 2-Step Verification
2. Scroll to "App passwords"
3. Generate > Copy 16-character code
4. Use in SMTP_PASSWORD (no spaces)

### Twilio Quick Setup
1. [Twilio Console](https://console.twilio.com/)
2. Copy Account SID and Auth Token
3. Phone Numbers > Buy a number
4. Verify recipient numbers (trial only)
5. Add to .env.local

### Test Commands
\`\`\`bash
# Restart with fresh build
Remove-Item -Path ".next" -Recurse -Force
npm run dev

# Check environment variables
$env:SMTP_HOST
$env:TWILIO_ACCOUNT_SID
\`\`\`

---

## Support

If you encounter issues:
1. Check this guide's troubleshooting section
2. Verify all environment variables are set correctly
3. Check provider-specific logs (Gmail, Twilio)
4. Ensure dev server is restarted after .env changes
