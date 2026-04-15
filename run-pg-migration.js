require('dotenv').config({ path: '.env.local' })
const { Client } = require('pg')
const fs = require('fs')

const client = new Client({
  connectionString: process.env.POSTGRES_URL_NON_POOLING,
  ssl: { rejectUnauthorized: false }
})

async function runMigration() {
  try {
    console.log('📝 Connecting to database...')
    await client.connect()
    console.log('✅ Connected!\n')
    
    console.log('📝 Reading SQL migration file...')
    const sql = fs.readFileSync('CREATE_REQUEST_ASSIGNMENTS_TABLE.sql', 'utf8')
    
    console.log('🚀 Executing request_assignments table creation...\n')
    await client.query(sql)
    
    console.log('✅ Migration completed successfully!')
    console.log('\n🎉 request_assignments table is ready to use!')
    console.log('   Supports assignments for: pest, card, flight, hotel, protocol, feedback\n')
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message)
    if (error.message.includes('already exists')) {
      console.log('\n✅ Table already exists - no action needed')
    }
  } finally {
    await client.end()
  }
}

runMigration()
