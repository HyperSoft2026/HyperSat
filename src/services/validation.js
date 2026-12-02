const schemas = {
  satellites: {
    name: { type: "string", required: true, max: 120 },
    orbital_position: { type: "string", required: true, max: 40 },
    operator: { type: "string", max: 120, nullable: true },
    coverage: { type: "object", nullable: true },
    notes: { type: "string", max: 2000, nullable: true },
  },
  frequencies: {
    satellite_id: { type: "integer", required: true, min: 1 },
    frequency_mhz: { type: "number", required: true, min: 1, max: 100000 },
    polarization: { type: "enum", required: true, values: ["H", "V", "L", "R"] },
    symbol_rate: { type: "integer", required: true, min: 1, max: 100000000 },
    fec: { type: "string", required: true, max: 20 },
    modulation: { type: "string", max: 30, nullable: true },
    notes: { type: "string", max: 2000, nullable: true },
  },
  channels: {
    frequency_id: { type: "integer", required: true, min: 1 },
    name: { type: "string", required: true, max: 160 },
    logo_url: { type: "url", nullable: true },
    encryption_status: { type: "enum", required: true, values: ["free", "encrypted"] },
    status: { type: "enum", values: ["active", "inactive"], default: "active" },
    metadata: { type: "object", nullable: true },
  },
};

function validateRecord(resource, input, { partial = false } = {}) {
  const schema = schemas[resource];
  if (!schema || !input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "INVALID_BODY" };
  }

  const keys = Object.keys(input);
  if (keys.length === 0) return { error: "EMPTY_BODY" };

  for (const key of keys) {
    if (!Object.hasOwn(schema, key)) return { error: "UNKNOWN_FIELD", field: key };
  }

  const output = {};
  for (const [key, rule] of Object.entries(schema)) {
    const present = Object.hasOwn(input, key);
    if (!present) {
      if (!partial && rule.required) return { error: "REQUIRED_FIELD", field: key };
      if (!partial && Object.hasOwn(rule, "default")) output[key] = rule.default;
      continue;
    }

    const value = input[key];
    if (value === null && rule.nullable) {
      output[key] = null;
      continue;
    }

    if (rule.type === "string" || rule.type === "url") {
      if (typeof value !== "string" || value.trim().length === 0) {
        return { error: "INVALID_FIELD", field: key };
      }
      const normalized = value.trim();
      if (rule.max && normalized.length > rule.max) return { error: "FIELD_TOO_LONG", field: key };
      if (rule.type === "url") {
        try {
          const url = new URL(normalized);
          if (!["http:", "https:"].includes(url.protocol)) throw new Error("scheme");
        } catch {
          return { error: "INVALID_URL", field: key };
        }
      }
      output[key] = normalized;
    } else if (rule.type === "integer") {
      if (!Number.isSafeInteger(value) || value < rule.min || (rule.max && value > rule.max)) {
        return { error: "INVALID_FIELD", field: key };
      }
      output[key] = value;
    } else if (rule.type === "number") {
      if (typeof value !== "number" || !Number.isFinite(value) || value < rule.min || value > rule.max) {
        return { error: "INVALID_FIELD", field: key };
      }
      output[key] = value;
    } else if (rule.type === "enum") {
      if (!rule.values.includes(value)) return { error: "INVALID_FIELD", field: key, allowed: rule.values };
      output[key] = value;
    } else if (rule.type === "object") {
      if (typeof value !== "object" || Array.isArray(value)) {
        return { error: "INVALID_FIELD", field: key };
      }
      output[key] = value;
    }
  }

  return { value: output };
}

module.exports = { validateRecord };
