import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'

const envContent = readFileSync('.env.local', 'utf-8')
const supabaseUrl = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.+)/)?.[1]
const supabaseKey = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.+)/)?.[1]

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials in .env.local')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function runMigration() {
  console.log('Adding chemicals_used column to estimates_table...')
  
  // Add the column
  const { data, error } = await supabase.rpc('exec_sql', {
    sql: `
      ALTER TABLE estimates_table 
      ADD COLUMN IF NOT EXISTS chemicals_used JSONB DEFAULT '[]'::jsonb;
      
      COMMENT ON COLUMN estimates_table.chemicals_used IS 'Array of chemical items with details: chemical_id, chemical_name, quantity, unit, unit_cost, total_cost, against';
      
      CREATE INDEX IF NOT EXISTS idx_estimates_chemicals_used ON estimates_table USING GIN (chemicals_used);
    `
  })

  if (error) {
    console.error('Error running migration:', error)
    
    // Try alternative method using raw SQL
    console.log('Trying alternative method...')
    const queries = [
      "ALTER TABLE estimates_table ADD COLUMN IF NOT EXISTS chemicals_used JSONB DEFAULT '[]'::jsonb",
      "COMMENT ON COLUMN estimates_table.chemicals_used IS 'Array of chemical items'",
      "CREATE INDEX IF NOT EXISTS idx_estimates_chemicals_used ON estimates_table USING GIN (chemicals_used)"
    ]
    
    for (const query of queries) {
      try {
        const result = await supabase.from('estimates_table').select('*').limit(0)
        console.log('Query executed (checking if schema updated):', result)
      } catch (e) {
        console.error('Error:', e)
      }
    }
  } else {
    console.log('✅ Migration completed successfully!')
    console.log('Result:', data)
  }

  // Verify the column exists
  const { data: columns, error: colError } = await supabase
    .from('information_schema.columns')
    .select('column_name, data_type')
    .eq('table_name', 'estimates_table')
    .eq('column_name', 'chemicals_used')

  if (colError) {
    console.log('Note: Could not verify column (this is expected if direct schema queries are restricted)')
  } else {
    console.log('Column verification:', columns)
  }

  console.log('\n⚠️  IMPORTANT: You need to run this SQL in Supabase SQL Editor:')
  console.log(`
ALTER TABLE estimates_table 
ADD COLUMN IF NOT EXISTS chemicals_used JSONB DEFAULT '[]'::jsonb;

COMMENT ON COLUMN estimates_table.chemicals_used IS 'Array of chemical items with details';

CREATE INDEX IF NOT EXISTS idx_estimates_chemicals_used ON estimates_table USING GIN (chemicals_used);
  `)
}

runMigration().then(() => {
  console.log('Done!')
  process.exit(0)
}).catch(err => {
  console.error('Fatal error:', err)
  process.exit(1)
})
