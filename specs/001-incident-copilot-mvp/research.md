# Research: Incident Copilot MVP

**Phase**: 0 — Outline & Research
**Date**: 2026-03-11
**Status**: Complete

## R1: TypeScript Monorepo with npm Workspaces

**Decision**: Use npm workspaces with a root `package.json` that
references `packages/*`. Each package has its own `package.json`,
`tsconfig.json`, and build scripts.

**Rationale**: npm workspaces are built into Node.js 20+ — no
extra tooling (Lerna, Turborepo, Nx) needed. This aligns with
Principle V (Minimal External Dependencies). TypeScript project
references enable incremental builds across packages.

**Alternatives considered**:
- **pnpm workspaces**: Faster installs but adds a non-standard
  package manager dependency. Rejected per Principle V.
- **Turborepo**: Adds build caching and task orchestration but
  is overkill for 4 packages. Rejected per Principle V.
- **Nx**: Full-featured monorepo tool, heavy dependency footprint.
  Rejected per Principle V.

## R2: SQLite Persistence via better-sqlite3

**Decision**: Use `better-sqlite3` for synchronous SQLite access.
Store the database file at `data/incident-copilot.db` (gitignored).
Use simple SQL migrations in `packages/shared/src/db/migrations/`.

**Rationale**: Synchronous API simplifies data access code and
avoids callback/promise complexity. No external database server
needed — aligns with Principle IV (Local-First Development).
Single-file database enables easy reset and seeding.

**Alternatives considered**:
- **sql.js (WASM SQLite)**: Runs in-memory or browser but lacks
  file persistence and is slower. Rejected for server-side use.
- **Prisma/Drizzle ORM**: Adds abstraction layer, schema DSL, and
  code generation. Rejected per Principle V — raw SQL with typed
  repository functions is simpler for 4 entities.
- **JSON file storage**: No query capability, manual indexing
  needed. Rejected — SQLite gives SQL queries for free.

## R3: Express for REST API

**Decision**: Use Express 4 with a thin routing layer. Routes
delegate to service functions that use the shared data access layer.

**Rationale**: Express is the most widely used Node.js HTTP
framework with minimal API surface. It has excellent TypeScript
support and a massive ecosystem of middleware.

**Alternatives considered**:
- **Fastify**: Slightly faster, schema-based validation built in.
  However, Express is more familiar and has broader ecosystem
  support. Either would work; Express chosen for simplicity.
- **Hono**: Lightweight, edge-first. Less mature ecosystem for
  server-side Node.js. Rejected for stability.
- **tRPC**: Type-safe API layer but adds coupling between client
  and server. Rejected — REST contracts are more universal and
  align with Principle I (API-First Design).

## R4: Worker Communication Pattern

**Decision**: The worker polls the SQLite database directly via the
shared data access layer. It queries for jobs with status "queued",
transitions them to "processing", runs analysis, and writes results.

**Rationale**: Both `api` and `worker` import from `packages/shared`
which IS the contracts layer. This avoids HTTP overhead, extra
processes, or message queue infrastructure. SQLite's write-ahead
logging (WAL mode) supports concurrent readers with one writer,
which is sufficient for single-user MVP.

**Alternatives considered**:
- **Worker polls API via HTTP**: Clean separation but adds network
  overhead and requires the API to expose internal job management
  endpoints. Rejected as unnecessary complexity for local-only MVP.
- **Redis/BullMQ queue**: Production-grade job queue but adds an
  external dependency (Redis server). Rejected per Principles IV
  and V.
- **File-based queue**: Fragile, no atomic operations, race
  conditions. Rejected for reliability.

## R5: AI Adapter Interface

**Decision**: Define an `AnalysisAdapter` interface in `packages/shared`
with a single method: `analyze(logs: string): Promise<AnalysisResult>`.
Ship a `MockAnalysisAdapter` that returns deterministic results based
on keyword matching in log content. The interface accepts an optional
`seed` parameter for reproducibility.

**Rationale**: Principle IX (AI Adapter Isolation) requires a clean
adapter boundary. The mock returns plausible, deterministic output
so tests can assert on exact values. Swapping to Azure OpenAI later
requires only a new adapter implementation.

**Alternatives considered**:
- **Abstract class with template method**: More rigid than an
  interface. Rejected — interface gives maximum flexibility.
- **Strategy pattern with DI container**: Adds DI framework
  dependency. Rejected per Principle V — constructor injection
  with manual wiring is sufficient.

## R6: Frontend API Communication

**Decision**: Use Vite's dev server proxy to forward `/api/*`
requests to the Express backend during development. The frontend
uses plain `fetch()` wrapped in typed service functions — no
additional HTTP client library.

**Rationale**: Vite proxy avoids CORS configuration during
development. Plain `fetch()` is built into the browser — no
Axios/ky dependency needed (Principle V). Typed service functions
in `packages/frontend/src/services/` provide a clean API client
layer.

**Alternatives considered**:
- **Axios**: Popular but adds a dependency for functionality
  `fetch()` already provides. Rejected per Principle V.
- **React Query/TanStack Query**: Adds caching and refetching
  logic. Useful but overkill for MVP with single user and
  simple polling. Rejected per Principle V.

## R7: Structured Logging

**Decision**: Use `pino` for structured JSON logging in API and
worker services. Each request gets a correlation ID (UUID) passed
via `X-Correlation-ID` header and propagated to the worker via
the job record.

**Rationale**: `pino` is the fastest Node.js JSON logger with
minimal API surface. Correlation IDs enable end-to-end request
tracing per Principle VII. The frontend logs to the browser console
(no server-side log library needed).

**Alternatives considered**:
- **Winston**: Feature-rich but heavier, more configuration
  needed. Rejected per Principle V.
- **console.log with JSON.stringify**: Works but lacks log levels,
  timestamp formatting, and serialization safety. Rejected for
  production-readiness.

## R8: Testing Strategy

**Decision**: Use Vitest for all three testing tiers:
1. **Unit tests**: Co-located in each package's `tests/unit/` dir.
   Test pure functions, validators, adapters in isolation.
2. **API tests**: In `packages/api/tests/api/`. Start the Express
   server, send real HTTP requests, assert on responses.
3. **E2E tests**: In `tests/e2e/` at repo root. Start all services,
   run the full verification protocol (create incident → submit
   logs → observe analysis → verify results).

**Rationale**: Single test runner across all packages reduces
tooling. Vitest is Vite-native, fast, and supports TypeScript
natively. API tests use `supertest` or direct `fetch()` against
a running server.

**Alternatives considered**:
- **Jest**: Works but requires additional TypeScript configuration
  (ts-jest or SWC transform). Vitest is faster and Vite-native.
- **Playwright for E2E**: Full browser automation. Overkill for
  MVP — API-level E2E tests verify the workflow without browser
  overhead. Can be added later for UI-specific testing.
