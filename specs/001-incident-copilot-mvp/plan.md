# Implementation Plan: Incident Copilot MVP

**Branch**: `001-incident-copilot-mvp` | **Date**: 2026-03-11 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-incident-copilot-mvp/spec.md`

## Summary

Build an Azure Incident Copilot — a local-first web application
where on-call engineers create incidents, submit diagnostic logs,
and receive AI-generated analysis (summary, root cause, severity,
remediation). The system uses a TypeScript monorepo with React+Vite
frontend, Node.js REST API, Node.js async worker, shared contracts
package, and SQLite persistence. AI analysis is mocked initially
behind a clean adapter interface with a seam for Azure OpenAI.

## Technical Context

**Language/Version**: TypeScript 5.x, Node.js 20+
**Primary Dependencies**: React 18, Vite 5, Express 4, better-sqlite3
**Storage**: SQLite via better-sqlite3 (file-based, no server)
**Testing**: Vitest (unit + API + E2E)
**Target Platform**: Local development (Node.js server + browser)
**Project Type**: Web application (TypeScript monorepo, npm workspaces)
**Performance Goals**: Full startup <30s, incident creation <5s,
analysis completion <30s
**Constraints**: No cloud services, no authentication, local only,
single concurrent user
**Scale/Scope**: 4 entities, ~6 UI pages/views, 3 services + shared pkg

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | Principle | Status | Evidence |
|---|-----------|--------|----------|
| I | API-First Design | ✅ PASS | REST contracts defined in `contracts/` before implementation |
| II | Clear Separation of Concerns | ✅ PASS | 4 packages: `frontend`, `api`, `worker`, `shared` |
| III | Test-First Development | ✅ PASS | Vitest across all packages; test tasks precede implementation |
| IV | Local-First Development | ✅ PASS | SQLite file DB, no cloud deps, single start command |
| V | Minimal External Dependencies | ✅ PASS | React, Vite, Express, better-sqlite3 — all well-maintained, narrowly-scoped |
| VI | Deterministic Demo Data | ✅ PASS | Seeded fixtures with fixed UUIDs/timestamps, mock AI returns deterministic results |
| VII | Structured Logs & Observability | ✅ PASS | JSON structured logging, correlation IDs, `/health` endpoints |
| VIII | Small Increments | ✅ PASS | 7 incremental phases, each producing a working system |
| IX | AI Adapter Isolation | ✅ PASS | `AnalysisAdapter` interface in shared pkg; `MockAnalysisAdapter` for dev/test |

All gates pass. No complexity tracking entries required.

## Project Structure

### Documentation (this feature)

```text
specs/001-incident-copilot-mvp/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── api.md           # REST API contract
└── tasks.md             # Phase 2 output (/speckit.tasks)
```

### Source Code (repository root)

```text
packages/
├── shared/                  # Shared contracts & data access
│   ├── src/
│   │   ├── types/           # DTOs, enums, interfaces
│   │   ├── db/              # SQLite schema, migrations, repositories
│   │   ├── adapters/        # AI adapter interface + mock impl
│   │   └── seed/            # Demo data seeding
│   └── tests/
│       └── unit/
├── api/                     # REST API service
│   ├── src/
│   │   ├── routes/          # Express route handlers
│   │   ├── middleware/      # Validation, logging, error handling
│   │   └── server.ts        # Entry point
│   └── tests/
│       ├── unit/
│       └── api/             # HTTP-level contract tests
├── worker/                  # Async analysis worker
│   ├── src/
│   │   ├── processor.ts     # Job polling & processing loop
│   │   └── server.ts        # Entry point (health endpoint)
│   └── tests/
│       └── unit/
└── frontend/                # React + Vite UI
    ├── src/
    │   ├── components/      # Reusable UI components
    │   ├── pages/           # Route-level page components
    │   ├── services/        # API client functions
    │   └── App.tsx          # Root component + routing
    ├── tests/
    └── vite.config.ts

scripts/                     # Dev scripts at repo root
├── dev.sh                   # Start all services locally
├── seed.sh                  # Seed demo data
└── verify.sh                # End-to-end verification

tests/
└── e2e/                     # End-to-end workflow tests
```

**Structure Decision**: TypeScript monorepo using npm workspaces with
four packages (`shared`, `api`, `worker`, `frontend`). The `shared`
package contains types, database access, and the AI adapter interface.
Both `api` and `worker` depend on `shared` for data access — this
avoids HTTP overhead for job polling while respecting separation of
concerns (shared IS the contracts layer). The frontend communicates
with the API exclusively via HTTP, proxied through Vite in development.

## Complexity Tracking

> No violations — all constitution gates pass.
