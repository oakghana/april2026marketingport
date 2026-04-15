const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://llwbwxwqcjgbwsbabbjt.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxsd2J3eHdxY2pnYndzYmFiYmp0Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODEwMDQ2NSwiZXhwIjoyMDczNjc2NDY1fQ.PiScxwTHMXWXUXekxeqfOYo0P1HzAew3sbec_MNgu6o';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function updateSMTPSettings() {
  console.log('🔧 Updating SMTP settings to use SSL Port 465...\n');

  // Delete old SMTP settings
  const { error: deleteError } = await supabase
    .from('system_settings')
    .delete()
    .eq('key', 'smtp');

  if (deleteError) {
    console.error('❌ Error deleting old settings:', deleteError);
    return;
  }

  console.log('✅ Deleted old SMTP settings');

  // Insert new SMTP settings with SSL
  const newSettings = {
    key: 'smtp',
    value: {
      smtp_host: 'smtp.gmail.com',
      smtp_port: '465',
      smtp_secure: true,
      smtp_username: 'qualitycontrolcompanyltd@gmail.com',
      smtp_password: 'hcxgqastveltgvea',
      smtp_from_email: 'qualitycontrolcompanyltd@gmail.com',
      smtp_from_name: 'QCC Marketing & Accounts'
    },
    category: 'notifications',
    description: 'Gmail SMTP with SSL on Port 465 - Fixed Configuration'
  };

  const { data, error: insertError } = await supabase
    .from('system_settings')
    .insert(newSettings)
    .select();

  if (insertError) {
    console.error('❌ Error inserting new settings:', insertError);
    return;
  }

  console.log('✅ Successfully updated SMTP settings to SSL Port 465\n');
  console.log('📧 New Configuration:', JSON.stringify(data[0].value, null, 2));
  console.log('\n✨ Email notifications are now ready!');
  console.log('📝 Test by creating a new pest control request');
}

updateSMTPSettings();
