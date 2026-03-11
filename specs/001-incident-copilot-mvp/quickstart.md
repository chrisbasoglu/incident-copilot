# Quickstart: Incident Copilot MVP

**Date**: 2026-03-11

## Prerequisites

- Node.js 20+ (includes npm with workspace support)
- Git

## Initial Setup

```bash
# Clone and install
git clone <repo-url> incident-copilot
cd incident-copilot
npm install

# Build all packages (shared must build first)
npm run build
```

## Start All Services

```bash
# Start API, Worker, and Frontend in one command
npm run dev
```

This starts:
- **API** at `http://localhost:3001`
- **Worker** polling for jobs (health at `http://localhost:3002/health`)
- **Frontend** at `http://localhost:5173` (Vite dev server, proxies `/api` to port 3001)

## Start with Demo Data

```bash
# Seed demo incidents then start services
DEMO_MODE=true npm run dev
```

Demo mode pre-populates 3 incidents:
1. A resolved incident with completed analysis
2. An incident with analysis in progress
3. An open incident with no logs

## Start Services Individually

```bash
# Terminal 1: API
npm run dev --workspace=packages/api

# Terminal 2: Worker
npm run dev --workspace=packages/worker

# Terminal 3: Frontend
npm run dev --workspace=packages/frontend
```

## Run Tests

```bash
# All tests (unit + API + E2E)
npm test

# Unit tests only
npm run test:unit

# API contract tests
npm run test:api

# End-to-end verification
npm run test:e2e
```

## End-to-End Verification

The E2E verification script performs the full protocol:

```bash
npm run verify
```

This script:
1. Starts API, Worker, and Frontend
2. Creates an incident via `POST /api/incidents`
3. Submits logs via `POST /api/incidents/:id/logs`
4. Polls until analysis completes
5. Verifies API responses contain expected results
6. Verifies the UI reflects the incident state
7. Exits with code 0 on success, non-zero on failure

## Project Layout

```text
packages/
├── shared/      # Types, DB access, AI adapter
├── api/         # REST API (Express, port 3001)
├── worker/      # Async job processor (port 3002)
└── frontend/    # Web UI (Vite, port 5173)

scripts/         # Dev and verification scripts
tests/e2e/       # End-to-end workflow tests
data/            # SQLite database file (gitignored)
```

## Key Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | API server port |
| `WORKER_PORT` | `3002` | Worker health endpoint port |
| `DB_PATH` | `data/incident-copilot.db` | SQLite database file path |
| `DEMO_MODE` | `false` | Seed demo data on startup |
| `POLL_INTERVAL_MS` | `2000` | Worker job poll interval |
| `LOG_LEVEL` | `info` | Logging level (debug, info, warn, error) |

## Reset Database

```bash
# Delete the database file and restart
rm -f data/incident-copilot.db
npm run dev
```

The schema is automatically created on first startup.
