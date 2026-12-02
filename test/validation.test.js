const test = require("node:test");
const assert = require("node:assert/strict");
const { validateRecord } = require("../src/services/validation");

test("satellite requires a name and orbital position", () => {
  assert.deepEqual(validateRecord("satellites", { name: "Amos" }), {
    error: "REQUIRED_FIELD",
    field: "orbital_position",
  });
});

test("satellite accepts optional coverage metadata", () => {
  const result = validateRecord("satellites", {
    name: "Amos 3",
    orbital_position: "4°W",
    coverage: { regions: ["Middle East"] },
  });
  assert.equal(result.value.name, "Amos 3");
  assert.deepEqual(result.value.coverage, { regions: ["Middle East"] });
});

test("frequency rejects unsupported polarization", () => {
  const result = validateRecord("frequencies", {
    satellite_id: 1,
    frequency_mhz: 11747,
    polarization: "X",
    symbol_rate: 27500,
    fec: "3/4",
  });
  assert.equal(result.error, "INVALID_FIELD");
  assert.equal(result.field, "polarization");
});

test("channel rejects non-HTTP logo URLs", () => {
  const result = validateRecord("channels", {
    frequency_id: 1,
    name: "Test Channel",
    logo_url: "javascript:alert(1)",
    encryption_status: "free",
  });
  assert.equal(result.error, "INVALID_URL");
});

test("channel defaults status to active", () => {
  const result = validateRecord("channels", {
    frequency_id: 1,
    name: "Test Channel",
    encryption_status: "free",
  });
  assert.equal(result.value.status, "active");
});

test("partial update rejects unknown fields", () => {
  const result = validateRecord("satellites", { secret: "value" }, { partial: true });
  assert.equal(result.error, "UNKNOWN_FIELD");
});
