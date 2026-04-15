// Quick script to configure Gmail SMTP in database
// Run this with: node configure-smtp.js

const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = 'https://llwbwxwqcjgbwsbabbjt.supabase.co'
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxsd2J3eHdxY2pnYndzYmFiYmp0Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODEwMDQ2NSwiZXhwIjoyMDczNjc2NDY1fQ.PiScxwTHMXWXUXekxeqfOYo0P1HzAew3sbec_MNgu6o'

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function configureSmtp() {
  console.log('🔧 Configuring Gmail SMTP Settings...\n')

  const smtpConfig = {
    smtp_host: 'smtp.gmail.com',
    smtp_port: '587',
    smtp_username: 'qualitycontrolcompanyltd@gmail.com',
    smtp_password: 'hcxgqastveltgvea',
    smtp_from_email: 'qualitycontrolcompanyltd@gmail.com',
    smtp_from_name: 'QCC Marketing & Accounts'
  }

  // Delete existing SMTP config
  const { error: deleteError } = await supabase
    .from('system_settings')
    .delete()
    .eq('setting_key', 'smtp')

  if (deleteError && deleteError.code !== 'PGRST116') { // Ignore "not found" error
    console.error('❌ Error deleting old config:', deleteError)
  } else {
    console.log('✓ Cleared old SMTP configuration')
  }

  // Insert new SMTP config
  const { data, error } = await supabase
    .from('system_settings')
    .insert({
      setting_key: 'smtp',
      setting_value: JSON.stringify(smtpConfig)
    })
    .select()

  if (error) {
    console.error('❌ Error inserting SMTP config:', error)
    return
  }

  console.log('✅ Gmail SMTP Configuration Saved!\n')
  console.log('📧 Details:')
  console.log('   Email: qualitycontrolcompanyltd@gmail.com')
  console.log('   Host: smtp.gmail.com')
  console.log('   Port: 587 (TLS)')
  console.log('   From Name: QCC Marketing & Accounts')
  console.log('\n✨ Ready to send emails!\n')
  console.log('🧪 Test it now at: http://localhost:3000/dashboard/test-notifications\n')
}

configureSmtp()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Error:', err)
    process.exit(1)
  })
