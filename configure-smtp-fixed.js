// Configure SMTP settings for Gmail - Fixed Version
// This matches the API expectations (setting_key/setting_value schema)

const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = 'https://llwbwxwqcjgbwsbabbjt.supabase.co'
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxsd2J3eHdxY2pnYndzYmFiYmp0Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODEwMDQ2NSwiZXhwIjoyMDczNjc2NDY1fQ.PiScxwTHMXWXUXekxeqfOYo0P1HzAew3sbec_MNgu6o'

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  db: { schema: 'public' },
  auth: { persistSession: false }
})

async function configureSmtp() {
  console.log('🔧 Configuring Gmail SMTP Settings...\n')

  // First, let's check what columns actually exist
  console.log('📋 Checking system_settings table schema...')
  const { data: existingData, error: checkError } = await supabase
    .from('system_settings')
    .select('*')
    .limit(1)

  if (checkError) {
    console.error('❌ Error checking table:', checkError)
    console.log('\n💡 Creating the table with correct schema...\n')
    
    // Create the table using direct SQL
    const { error: createError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS system_settings (
          id SERIAL PRIMARY KEY,
          setting_key TEXT UNIQUE NOT NULL,
          setting_value TEXT,
          description TEXT,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        
        GRANT ALL ON system_settings TO authenticated;
        GRANT ALL ON system_settings TO service_role;
      `
    })
    
    if (createError) {
      console.error('❌ Could not create table. Please run SETUP_SMTP_TWILIO.sql in Supabase SQL Editor')
      return
    }
  }

  const smtpConfig = {
    smtp_host: 'smtp.gmail.com',
    smtp_port: '587',
    smtp_username: 'qualitycontrolcompanyltd@gmail.com',
    smtp_password: 'hcxgqastveltgvea',
    smtp_from_email: 'qualitycontrolcompanyltd@gmail.com',
    smtp_from_name: 'QCC Marketing & Accounts'
  }

  console.log('🗑️  Removing old SMTP configuration...')
  const { error: deleteError } = await supabase
    .from('system_settings')
    .delete()
    .eq('setting_key', 'smtp')

  if (deleteError && deleteError.code !== 'PGRST116') {
    console.log('  ⚠️  Note:', deleteError.message)
  } else {
    console.log('  ✓ Cleared old configuration')
  }

  console.log('💾 Saving new SMTP configuration...')
  const { data, error } = await supabase
    .from('system_settings')
    .insert({
      setting_key: 'smtp',
      setting_value: JSON.stringify(smtpConfig),
      description: 'SMTP email configuration for Gmail'
    })
    .select()

  if (error) {
    console.error('❌ Error saving SMTP config:', error)
    console.log('\n📝 Manual Setup Required:')
    console.log('1. Open Supabase SQL Editor')
    console.log('2. Run the file: SETUP_SMTP_TWILIO.sql')
    console.log('3. Then run: CONFIGURE_GMAIL_SMTP.sql')
    return
  }

  console.log('\n✅ Gmail SMTP Configuration Saved Successfully!\n')
  console.log('📧 Configuration Details:')
  console.log('=' .repeat(50))
  console.log(`   Email Account: ${smtpConfig.smtp_username}`)
  console.log(`   SMTP Host: ${smtpConfig.smtp_host}`)
  console.log(`   SMTP Port: ${smtpConfig.smtp_port} (TLS)`)
  console.log(`   From Name: ${smtpConfig.smtp_from_name}`)
  console.log(`   From Email: ${smtpConfig.smtp_from_email}`)
  console.log('=' .repeat(50))
  console.log('\n✨ Email system is ready!')
  console.log('\n🧪 Test it now:')
  console.log('   http://localhost:3000/dashboard/test-notifications\n')
}

configureSmtp()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('\n❌ Fatal Error:', err.message)
    process.exit(1)
  })
