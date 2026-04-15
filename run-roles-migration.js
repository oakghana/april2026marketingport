require('dotenv').config({ path: '.env.local' });
const { Client } = require('pg');
const fs = require('fs');

(async () => {
  const client = new Client({
    connectionString: process.env.POSTGRES_URL_NON_POOLING,
    ssl: { rejectUnauthorized: false }
  });
  
  await client.connect();
  
  const sql = fs.readFileSync('ADD_IS_ACTIVE_TO_ROLES.sql', 'utf8');
  
  console.log('Running migration...\n');
  const res = await client.query(sql);
  
  console.log('Migration completed successfully!');
  if (res && res.rows) {
    console.log(JSON.stringify(res.rows, null, 2));
  }
  
  await client.end();
})().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
