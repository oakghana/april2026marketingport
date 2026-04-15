require('dotenv').config({ path: '.env.local' });
const { Client } = require('pg');

(async () => {
  const client = new Client({
    connectionString: process.env.POSTGRES_URL_NON_POOLING,
    ssl: { rejectUnauthorized: false }
  });
  
  await client.connect();
  
  const res = await client.query(`
    SELECT id, name, display_name, description 
    FROM roles 
    WHERE name LIKE '%marketing%' 
    ORDER BY name
  `);
  
  console.log('\nMarketing Roles:');
  console.log('================');
  res.rows.forEach(r => {
    console.log(`${r.name}`);
    console.log(`  Display: ${r.display_name}`);
    console.log(`  Description: ${r.description}`);
    console.log('');
  });
  
  await client.end();
})().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
