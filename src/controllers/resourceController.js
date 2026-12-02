const { pool } = require("../db");
const { validateRecord } = require("../services/validation");

function createResourceController({ resource, table, columns, searchColumns, filterColumns = [] }) {
  const selectColumns = columns.join(", ");

  async function audit(action, id) {
    try {
      await pool.query(
        "INSERT INTO audit_events (action, resource, record_id) VALUES ($1, $2, $3)",
        [action, resource, id]
      );
    } catch (error) {
      console.error("[audit] Failed to record catalog operation:", error.message);
    }
  }

  async function list(req, res) {
    const page = Number.parseInt(req.query.page || "1", 10);
    const limit = Number.parseInt(req.query.limit || "25", 10);
    if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({ error: "INVALID_PAGINATION", message: "page must be >= 1 and limit must be 1..100." });
    }

    const where = [];
    const values = [];
    const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 120) : "";
    if (search) {
      values.push(`%${search}%`);
      const placeholder = `$${values.length}`;
      where.push(`(${searchColumns.map((column) => `${column} ILIKE ${placeholder}`).join(" OR ")})`);
    }

    for (const column of filterColumns) {
      if (typeof req.query[column] === "string" && req.query[column].trim()) {
        values.push(req.query[column].trim());
        where.push(`${column} = $${values.length}`);
      }
    }

    const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const offset = (page - 1) * limit;
    const dataValues = [...values, limit, offset];
    try {
      const [items, count] = await Promise.all([
        pool.query(`SELECT ${selectColumns} FROM ${table} ${clause} ORDER BY id DESC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`, dataValues),
        pool.query(`SELECT COUNT(*)::int AS total FROM ${table} ${clause}`, values),
      ]);
      return res.json({ data: items.rows, pagination: { page, limit, total: count.rows[0].total } });
    } catch (error) {
      console.error(`[${resource}] List failed:`, error.message);
      return res.status(500).json({ error: "DATABASE_ERROR" });
    }
  }

  async function get(req, res) {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: "INVALID_ID" });
    try {
      const result = await pool.query(`SELECT ${selectColumns} FROM ${table} WHERE id = $1`, [id]);
      if (!result.rowCount) return res.status(404).json({ error: "NOT_FOUND" });
      return res.json({ data: result.rows[0] });
    } catch (error) {
      console.error(`[${resource}] Read failed:`, error.message);
      return res.status(500).json({ error: "DATABASE_ERROR" });
    }
  }

  async function create(req, res) {
    const validated = validateRecord(resource, req.body);
    if (validated.error) return res.status(400).json(validated);
    const entries = Object.entries(validated.value);
    const fields = entries.map(([key]) => key);
    const values = entries.map(([, value]) => value);
    const placeholders = values.map((_, index) => `$${index + 1}`);
    try {
      const result = await pool.query(
        `INSERT INTO ${table} (${fields.join(", ")}) VALUES (${placeholders.join(", ")}) RETURNING ${selectColumns}`,
        values
      );
      await audit("create", result.rows[0].id);
      return res.status(201).json({ data: result.rows[0] });
    } catch (error) {
      return handleDatabaseError(error, res, resource);
    }
  }

  async function update(req, res) {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: "INVALID_ID" });
    const validated = validateRecord(resource, req.body, { partial: true });
    if (validated.error) return res.status(400).json(validated);
    const entries = Object.entries(validated.value);
    if (!entries.length) return res.status(400).json({ error: "EMPTY_BODY" });
    const assignments = entries.map(([key], index) => `${key} = $${index + 1}`);
    const values = entries.map(([, value]) => value);
    values.push(id);
    try {
      const result = await pool.query(
        `UPDATE ${table} SET ${assignments.join(", ")}, updated_at = NOW() WHERE id = $${values.length} RETURNING ${selectColumns}`,
        values
      );
      if (!result.rowCount) return res.status(404).json({ error: "NOT_FOUND" });
      await audit("update", id);
      return res.json({ data: result.rows[0] });
    } catch (error) {
      return handleDatabaseError(error, res, resource);
    }
  }

  async function remove(req, res) {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: "INVALID_ID" });
    try {
      const result = await pool.query(`DELETE FROM ${table} WHERE id = $1 RETURNING id`, [id]);
      if (!result.rowCount) return res.status(404).json({ error: "NOT_FOUND" });
      await audit("delete", id);
      return res.status(200).json({ deleted: true, id });
    } catch (error) {
      return handleDatabaseError(error, res, resource);
    }
  }

  return { list, get, create, update, remove };
}

function handleDatabaseError(error, res, resource) {
  if (error.code === "23503") return res.status(409).json({ error: "RELATED_RECORD_EXISTS", message: "Cannot complete this operation while related records exist." });
  if (error.code === "23505") return res.status(409).json({ error: "DUPLICATE_RECORD" });
  if (error.code === "23514" || error.code === "22P02") return res.status(400).json({ error: "INVALID_FIELD_VALUE" });
  console.error(`[${resource}] Write failed:`, error.message);
  return res.status(500).json({ error: "DATABASE_ERROR" });
}

module.exports = { createResourceController };
