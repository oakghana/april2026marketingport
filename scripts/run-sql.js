const { Client } = require("pg")
const fs = require("fs")
const path = require("path")

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0"

const envPath = path.resolve(process.cwd(), ".env.local")
if (fs.existsSync(envPath)) {
  require("dotenv").config({ path: envPath })
}

async function main() {
  const sqlPath = process.argv[2]
  if (!sqlPath) {
    console.error("Usage: node scripts/run-sql.js <sql-file>")
    process.exit(1)
  }

  const connectionString =
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.POSTGRES_URL ||
    process.env.SUPABASE_DB_URL ||
    process.env.DATABASE_URL

  if (!connectionString) {
    console.error("Missing database connection string env (POSTGRES_URL_NON_POOLING / POSTGRES_URL / SUPABASE_DB_URL / DATABASE_URL)")
    process.exit(1)
  }

  const sql = fs.readFileSync(path.resolve(sqlPath), "utf8")
  const client = new Client({
    connectionString,
    ssl: {
      rejectUnauthorized: false,
    },
  })

  try {
    await client.connect()
    const result = await client.query(sql)
    if (result && result.rows && result.rows.length > 0) {
      console.log(`[run-sql] Result rows: ${JSON.stringify(result.rows, null, 2)}`)
    } else {
      console.log(`[run-sql] Executed ${path.basename(sqlPath)} successfully`)
    }
  } finally {
    await client.end()
  }
}

main().catch((err) => {
  console.error("[run-sql] Failed to execute SQL", err)
  process.exit(1)
})
