CREATE TABLE IF NOT EXISTS satellites (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  orbital_position VARCHAR(40) NOT NULL,
  operator VARCHAR(120),
  coverage JSONB,
  notes VARCHAR(2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (name, orbital_position)
);

CREATE TABLE IF NOT EXISTS frequencies (
  id BIGSERIAL PRIMARY KEY,
  satellite_id BIGINT NOT NULL REFERENCES satellites(id) ON DELETE RESTRICT,
  frequency_mhz NUMERIC(10, 3) NOT NULL CHECK (frequency_mhz > 0),
  polarization VARCHAR(1) NOT NULL CHECK (polarization IN ('H', 'V', 'L', 'R')),
  symbol_rate INTEGER NOT NULL CHECK (symbol_rate > 0),
  fec VARCHAR(20) NOT NULL,
  modulation VARCHAR(30),
  notes VARCHAR(2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (satellite_id, frequency_mhz, polarization, symbol_rate)
);

CREATE TABLE IF NOT EXISTS channels (
  id BIGSERIAL PRIMARY KEY,
  frequency_id BIGINT NOT NULL REFERENCES frequencies(id) ON DELETE RESTRICT,
  name VARCHAR(160) NOT NULL,
  logo_url TEXT,
  encryption_status VARCHAR(10) NOT NULL CHECK (encryption_status IN ('free', 'encrypted')),
  status VARCHAR(10) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (frequency_id, name)
);

CREATE TABLE IF NOT EXISTS audit_events (
  id BIGSERIAL PRIMARY KEY,
  action VARCHAR(20) NOT NULL CHECK (action IN ('create', 'update', 'delete')),
  resource VARCHAR(40) NOT NULL,
  record_id BIGINT NOT NULL,
  actor VARCHAR(80) NOT NULL DEFAULT 'admin-token',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_frequencies_satellite_id ON frequencies(satellite_id);
CREATE INDEX IF NOT EXISTS idx_channels_frequency_id ON channels(frequency_id);
CREATE INDEX IF NOT EXISTS idx_channels_status ON channels(status);
CREATE INDEX IF NOT EXISTS idx_audit_events_created_at ON audit_events(created_at DESC);
