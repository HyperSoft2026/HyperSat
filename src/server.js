const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { pool, initializeDatabase } = require("./db");

const app = express();
const port = Number.parseInt(process.env.PORT || "8080", 10);

app.disable("x-powered-by");
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "100kb" }));

app.get("/", (_req, res) => {
  res.json({
    name: "HyperSat API",
    version: require("../package.json").version,
    developer: "HyperSoft",
    status: "running",
    documentation: "/api/v1/status",
    health: "/health",
  });
});

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.status(200).json({ status: "ok", database: "connected" });
  } catch (error) {
    console.error("[health] Database check failed:", error.message);
    res.status(503).json({ status: "degraded", database: "unavailable" });
  }
});

app.get("/api/v1/status", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT service_name, created_at, updated_at FROM service_status WHERE id = 1"
    );
    res.json({
      service: result.rows[0] || { service_name: "HyperSat" },
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[status] Query failed:", error.message);
    res.status(503).json({ error: "DATABASE_UNAVAILABLE" });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: "NOT_FOUND", path: req.path });
});

app.use((error, _req, res, _next) => {
  console.error("[http] Request error:", error.message);
  res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
});

let server;

async function shutdown(signal) {
  console.log(`[server] ${signal} received; shutting down`);
  if (server) {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  } else {
    await pool.end();
    process.exit(0);
  }
  setTimeout(() => process.exit(1), 10_000).unref();
}

async function start() {
  await initializeDatabase();
  server = app.listen(port, "0.0.0.0", () => {
    console.log(`[server] HyperSat API listening on port ${port}`);
    console.log("[database] PostgreSQL schema initialized");
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

start().catch(async (error) => {
  console.error("[startup] Failed to start HyperSat:", error.message);
  await pool.end().catch(() => {});
  process.exit(1);
});
