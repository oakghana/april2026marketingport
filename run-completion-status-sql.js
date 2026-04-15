const { createClient } = require("@supabase/supabase-js")
const fs = require("fs")

const supabaseUrl = "https://llwbwxwqcjgbwsbabbjt.supabase.co"
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxsd2J3eHdxY2pnYndzYmFiYmp0Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczMDEyMDEzNiwiZXhwIjoyMDQ1Njk2MTM2fQ.yaVcshXoK8OUMNyx-ioFGOT0RBxh7bVPCnLEJCk5FBc"

const supabase = createClient(supabaseUrl, supabaseKey)

async function runSQL() {
  console.log("Reading SQL file...")
  const sql = fs.readFileSync("ADD_COMPLETION_STATUS_TO_ASSIGNMENTS.sql", "utf-8")
  
  // Split by semicolons and filter out empty statements
  const statements = sql
    .split(";")
    .map(s => s.trim())
    .filter(s => s && !s.startsWith("--") && s !== "")
  
  console.log(`Found ${statements.length} SQL statements to execute\n`)
  
  let successCount = 0
  let errorCount = 0
  
  for (let i = 0; i < statements.length; i++) {
    const statement = statements[i]
    if (statement.length < 10) continue // Skip very short statements
    
    console.log(`[${i + 1}/${statements.length}] Executing: ${statement.substring(0, 60)}...`)
    
    try {
      const { data, error } = await supabase.rpc('exec_sql', { 
        sql_query: statement + ";" 
      })
      
      if (error) {
        // Try direct query for SELECT statements
        if (statement.trim().toUpperCase().startsWith('SELECT')) {
          const { data: selectData, error: selectError } = await supabase
            .from('marketing_team_assignments')
            .select('*')
            .limit(5)
          
          if (selectError) {
            console.log(`   ⚠️  ${selectError.message}`)
            errorCount++
          } else {
            console.log(`   ✅ Query returned ${selectData?.length || 0} rows`)
            successCount++
          }
        } else {
          console.log(`   ⚠️  ${error.message}`)
          errorCount++
        }
      } else {
        console.log(`   ✅ Success`)
        successCount++
      }
    } catch (err) {
      console.log(`   ❌ Error: ${err.message}`)
      errorCount++
    }
    
    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  
  console.log(`\n✅ Completed: ${successCount} successful, ${errorCount} errors`)
  
  // Verify the changes
  console.log("\nVerifying marketing_team_assignments table structure...")
  const { data: columns, error: colError } = await supabase
    .from('information_schema.columns')
    .select('column_name, data_type, column_default')
    .eq('table_name', 'marketing_team_assignments')
    .in('column_name', ['completion_status', 'completed_at', 'completed_by', 'approved_by', 'approved_at', 'completion_notes'])
  
  if (colError) {
    console.log("Could not verify via query, checking table directly...")
    // Try to select from the table with new columns
    const { data: testData, error: testError } = await supabase
      .from('marketing_team_assignments')
      .select('id, completion_status, completed_at')
      .limit(1)
    
    if (testError) {
      console.log(`❌ Table verification failed: ${testError.message}`)
    } else {
      console.log(`✅ Table has new columns! Test query returned:`, testData)
    }
  } else {
    console.log(`✅ Found ${columns?.length || 0} new columns:`, columns)
  }
}

runSQL().catch(console.error)
