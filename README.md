# HyperSat

**HyperSat** is the satellite and streaming infrastructure project by **HyperSoft**.

## Backend stack

- Node.js (CommonJS)
- Express 5 REST API
- PostgreSQL via `pg`
- Helmet and CORS security middleware
- Designed for deployment on Clever Cloud without Docker

## Deployment

1. Create a Node.js application on Clever Cloud and connect this repository.
2. Attach a PostgreSQL addon to the application.
3. Confirm the environment variable `POSTGRESQL_ADDON_URI` is available. Clever Cloud normally injects it when the addon is linked.
4. Set the application build/start configuration to use the repository root and `npm start`.
5. Deploy the `main` branch.

Never commit database credentials or a real `.env` file.

## Endpoints

- `GET /` — API information
- `GET /health` — application and PostgreSQL connectivity check
- `GET /api/v1/status` — service status stored in PostgreSQL

On startup, HyperSat creates its minimal initial schema automatically. The first version is infrastructure only; channel ingestion and streaming features will be added separately for sources the operator is authorized to distribute.
