const fs = require("node:fs");
const path = require("node:path");
const { Pool } = require("pg");

const connectionString = process.env.POSTGRESQL_ADDON_URI;

if (!connectionString) {
  throw new Error("POSTGRESQL_ADDON_URI is not set. Attach a PostgreSQL addon or configure the variable.");
}

const pool = new Pool({
  connectionString,
  max: Number.parseInt(process.env.PGPOOL_MAX || "10", 10),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  keepAlive: true,
});

pool.on("error", (error) => {
  console.error("[database] Unexpected idle client error:", error.message);
});

async function applyMigration(name, filename) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(20261202)");
    const existing = await client.query(
      "SELECT 1 FROM hypersat_schema_migrations WHERE migration = $1",
      [name]
    );
    if (existing.rowCount) {
      await client.query("COMMIT");
      return;
    }

    const sql = fs.readFileSync(path.join(__dirname, "..", "migrations", filename), "utf8");
    await client.query(sql);
    await client.query(
      "INSERT INTO hypersat_schema_migrations (migration) VALUES ($1)",
      [name]
    );
    await client.query("COMMIT");
    console.log(`[database] Applied migration ${name}`);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS hypersat_schema_migrations (
      id BIGSERIAL PRIMARY KEY,
      migration VARCHAR(120) NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS service_status (
      id SMALLINT PRIMARY KEY CHECK (id = 1),
      service_name VARCHAR(80) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    INSERT INTO service_status (id, service_name)
    VALUES (1, 'HyperSat')
    ON CONFLICT (id) DO UPDATE
      SET service_name = EXCLUDED.service_name,
          updated_at = NOW()
  `);

  await pool.query(`
    INSERT INTO hypersat_schema_migrations (migration)
    VALUES ('001_initial_schema')
    ON CONFLICT (migration) DO NOTHING
  `);

  await applyMigration("002_satellite_catalog", "002_satellite_catalog.sql");
}

module.exports = { pool, initializeDatabase };
