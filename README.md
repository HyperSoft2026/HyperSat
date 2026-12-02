# HyperSat

**HyperSat** is the satellite and channel catalog management API by **HyperSoft**.

## Stack

- Node.js (CommonJS) and Express 5
- PostgreSQL via `pg`
- Helmet and configurable CORS
- REST API under `/api/v1`

## Deployment

1. Connect this repository to a Node.js application on Clever Cloud.
2. Attach a PostgreSQL addon and confirm `POSTGRESQL_ADDON_URI` is injected.
3. Configure `ADMIN_API_TOKEN` as a long, random secret in the application environment. Do not commit it.
4. Deploy the `main` branch with `npm start`.

The server applies the versioned SQL migration at startup. Existing `service_status` and migration history are preserved. Never commit database credentials or a real `.env` file.

## Health and status

- `GET /` — API information
- `GET /health` — application and PostgreSQL connectivity
- `GET /api/v1/status` — service status

## Administrative API

All catalog endpoints require `Authorization: Bearer <ADMIN_API_TOKEN>`. If the token is not configured, administrative routes fail closed with HTTP 503.

| Resource | Base path |
| --- | --- |
| Satellites | `/api/v1/admin/satellites` |
| Frequencies | `/api/v1/admin/frequencies` |
| Channels | `/api/v1/admin/channels` |
| Audit history | `/api/v1/admin/audit` |

Each catalog resource supports `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, and `DELETE /:id`. Lists support `page` (default 1), `limit` (default 25, max 100), `search`, and documented exact-match filters.

### Data model

- Satellites store name, orbital position (for example, `4°W`), operator, coverage JSON, and notes.
- Frequencies belong to a satellite and store MHz, polarization (H/V/L/R), symbol rate, FEC, modulation, and notes.
- Channels belong to a frequency and store name, optional HTTP(S) logo URL, free/encrypted classification, active/inactive status, and metadata.
- Catalog create/update/delete actions are recorded in `audit_events`.

Foreign keys use RESTRICT to prevent accidental deletion of satellites or frequencies that still have dependent records. No channel sources, decryption, or unauthorized stream access are implemented.

## Example

```sh
curl -H "Authorization: Bearer $ADMIN_API_TOKEN" \
  "https://YOUR_HOST/api/v1/admin/satellites?page=1&limit=25"
```
