# 🚀 Quick Setup: Email & SMS Testing

## ⚠️ Current Issue
**"SMTP settings not configured"** - Your database needs SMTP and Twilio credentials.

---

## ✅ Solution: 3 Easy Steps

### **Step 1: Get Your Credentials**

#### 📧 For Gmail (SMTP):
1. Go to https://myaccount.google.com/apppasswords
2. Sign in with `ohemengappiah@gmail.com`
3. Select "Mail" and "Windows Computer"
4. Click **Generate**
5. Copy the 16-character password (e.g., `abcd efgh ijkl mnop`)

#### 📱 For Twilio (SMS):
1. Go to https://console.twilio.com/
2. Sign in to your Twilio account
3. Copy your **Account SID** (starts with AC...)
4. Copy your **Auth Token** (click "Show" to reveal)
5. Copy your **Phone Number** (format: +1234567890)

---

### **Step 2: Update the SQL Script**

1. **Open:** `SETUP_SMTP_TWILIO.sql` in this workspace
2. **Find line ~43:** Look for `"smtp_password": "YOUR_APP_PASSWORD_HERE"`
3. **Replace with:** Your Gmail App Password from Step 1
4. **Find line ~73:** Look for Twilio credentials
5. **Replace with:** Your Twilio details from Step 1

**Example:**
\`\`\`sql
-- Before:
"smtp_password": "YOUR_APP_PASSWORD_HERE"

-- After:
"smtp_password": "abcd efgh ijkl mnop"
\`\`\`

\`\`\`sql
-- Before:
"twilio_account_sid": "YOUR_TWILIO_ACCOUNT_SID"
"twilio_auth_token": "YOUR_TWILIO_AUTH_TOKEN"
"twilio_phone_number": "+1234567890"

-- After:
"twilio_account_sid": "<your_twilio_account_sid>"
"twilio_auth_token": "<your_twilio_auth_token>"
"twilio_phone_number": "+1234567890"
\`\`\`

---

### **Step 3: Run the SQL Script**

1. **Go to:** https://supabase.com/dashboard/project/YOUR_PROJECT/sql
2. **Copy** the entire updated `SETUP_SMTP_TWILIO.sql` file
3. **Paste** into the SQL Editor
4. **Click** "Run" button
5. **Verify** you see ✅ "Configured" status

---

## 🎯 Test Your Setup

After running the SQL script:

1. **Go to:** http://localhost:3000/dashboard/test-notifications
2. **The form should show:**
   - Email: ohemengappiah@gmail.com
   - Phone: +233208161477
3. **Click:** "Test Both" button
4. **Check:** Your email inbox and phone

---

## 📧 Gmail App Password Setup (Detailed)

If you're using Gmail and don't have an App Password:

1. **Enable 2-Step Verification:**
   - Go to https://myaccount.google.com/security
   - Find "2-Step Verification"
   - Turn it ON (if not already enabled)

2. **Create App Password:**
   - Go to https://myaccount.google.com/apppasswords
   - Select app: **Mail**
   - Select device: **Windows Computer**
   - Click **Generate**
   - Copy the 16-character password
   - Paste into SQL script (remove spaces)

3. **Use in SQL:**
   \`\`\`sql
   "smtp_password": "abcdefghijklmnop"
   \`\`\`

---

## 📱 Twilio Trial Account Notes

If using a **free trial** account:

- ✅ **$15 free credits** included
- ⚠️ Can only send to **verified numbers**
- ⚠️ Messages include trial watermark
- 📞 **To verify +233208161477:**
  1. Go to https://console.twilio.com/us1/develop/phone-numbers/manage/verified
  2. Click "Add a new number"
  3. Enter +233208161477
  4. Verify via SMS code

---

## 🔧 Alternative: Use Your Credentials

You can use any email/phone for testing:

**In the SQL script, update:**
\`\`\`sql
"smtp_username": "your-actual-email@gmail.com",
"smtp_from_email": "your-actual-email@gmail.com"
\`\`\`

**In the test page:**
- Change email to your own
- Change phone to your verified number

---

## ❓ Troubleshooting

### Issue: "Invalid credentials"
- ✅ Make sure you're using an **App Password**, not your regular password
- ✅ Remove any spaces from the App Password
- ✅ Check if 2FA is enabled on your Google account

### Issue: "Twilio authentication failed"
- ✅ Verify Account SID starts with "AC"
- ✅ Make sure Auth Token is correct (click "Show" in Twilio console)
- ✅ Check your Twilio account is active

### Issue: "Phone number not verified"
- ✅ Trial accounts can only send to verified numbers
- ✅ Verify +233208161477 in Twilio console
- ✅ Or use your own verified number for testing

---

## 📞 Need Help?

1. **Check SQL execution:** Look for errors in Supabase SQL Editor
2. **Check settings:** Run this query in SQL Editor:
   \`\`\`sql
   SELECT * FROM system_settings WHERE setting_key IN ('smtp', 'twilio');
   \`\`\`
3. **View logs:** Check your dev server terminal for error messages

---

## ✨ Success Checklist

- [ ] Gmail App Password generated
- [ ] Twilio credentials copied
- [ ] SQL script updated with real credentials
- [ ] SQL script executed in Supabase
- [ ] Test page shows "Test email sent successfully!"
- [ ] Email received at ohemengappiah@gmail.com
- [ ] SMS received at +233208161477

---

**Ready?** Update `SETUP_SMTP_TWILIO.sql` and run it in Supabase! 🚀
