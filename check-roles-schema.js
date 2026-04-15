require('dotenv').config({ path: '.env.local' });
const { Client } = require('pg');

(async () => {
  const client = new Client({
    connectionString: process.env.POSTGRES_URL_NON_POOLING,
    ssl: { rejectUnauthorized: false }
  });
  
  await client.connect();
  
  const res = await client.query(
    `SELECT column_name, data_type, is_nullable 
     FROM information_schema.columns 
     WHERE table_name = 'roles' 
     ORDER BY ordinal_position`
  );
  
  console.log(JSON.stringify(res.rows, null, 2));
  
  await client.end();
})().catch(err => {
  console.error(err);
  process.exit(1);
});
