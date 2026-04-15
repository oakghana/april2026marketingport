const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function runSQL() {
  try {
    console.log('Reading SQL file...');
    const sql = fs.readFileSync('CREATE_CERTIFICATES_TABLE.sql', 'utf8');
    
    console.log('Executing SQL...');
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });
    
    if (error) {
      console.error('Error executing SQL:', error);
      
      // Try splitting and running statements individually
      console.log('\nTrying to run statements individually...');
      const statements = sql.split(';').filter(s => s.trim());
      
      for (let i = 0; i < statements.length; i++) {
        const statement = statements[i].trim();
        if (!statement) continue;
        
        console.log(`\nExecuting statement ${i + 1}/${statements.length}...`);
        const { error: stmtError } = await supabase.rpc('exec_sql', { sql_query: statement + ';' });
        
        if (stmtError) {
          console.error(`Error in statement ${i + 1}:`, stmtError);
        } else {
          console.log(`Statement ${i + 1} executed successfully`);
        }
      }
    } else {
      console.log('SQL executed successfully!');
      console.log('Result:', data);
    }
  } catch (error) {
    console.error('Script error:', error);
  }
}

runSQL();
