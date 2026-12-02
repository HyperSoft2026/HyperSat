const crypto = require("node:crypto");

function requireAdmin(req, res, next) {
  const expected = process.env.ADMIN_API_TOKEN;
  if (!expected) {
    return res.status(503).json({
      error: "ADMIN_AUTH_NOT_CONFIGURED",
      message: "Set ADMIN_API_TOKEN before using administrative endpoints.",
    });
  }

  const authorization = req.get("authorization") || "";
  const supplied = authorization.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : "";
  const expectedBuffer = Buffer.from(expected);
  const suppliedBuffer = Buffer.from(supplied);

  const valid = suppliedBuffer.length === expectedBuffer.length
    && crypto.timingSafeEqual(suppliedBuffer, expectedBuffer);

  if (!valid) {
    return res.status(401).json({ error: "UNAUTHORIZED" });
  }

  next();
}

module.exports = { requireAdmin };
