# Tasks: Incident Copilot MVP

**Input**: Design documents from `/specs/001-incident-copilot-mvp/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md, quickstart.md

**Tests**: Tests are included per constitution Principle III (Test-First Development) and spec Quality Requirements. Tests MUST be written and FAIL before implementation within each phase.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Monorepo**: `packages/shared/`, `packages/api/`, `packages/worker/`, `packages/frontend/`
- **Scripts**: `scripts/` at repository root
- **E2E tests**: `tests/e2e/` at repository root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize the TypeScript monorepo, create all four packages, configure tooling.

- [x] T001 Initialize root package.json with npm workspaces referencing `packages/*`, add shared devDependencies (typescript ~5.x, vitest, concurrently), and create root tsconfig.json with project references for all four packages
- [x] T002 [P] Create packages/shared/ with package.json (dependencies: better-sqlite3, uuid, pino), tsconfig.json extending root, and directory structure: src/types/, src/db/, src/adapters/, src/seed/, tests/unit/
- [x] T003 [P] Create packages/api/ with package.json (dependencies: express, cors; devDependencies: @types/express, @types/cors, supertest), tsconfig.json extending root, and directory structure: src/routes/, src/middleware/, tests/unit/, tests/api/
- [x] T004 [P] Create packages/worker/ with package.json, tsconfig.json extending root, and directory structure: src/, tests/unit/
- [x] T005 [P] Create packages/frontend/ using Vite + React + TypeScript scaffold (npm create vite), configure API proxy in packages/frontend/vite.config.ts to forward /api/* requests to http://localhost:3001, and add directory structure: src/components/, src/pages/, src/services/
- [x] T006 [P] Configure Vitest workspace in vitest.workspace.ts at repo root to discover tests in all four packages and tests/e2e/
- [x] T007 [P] Create .gitignore (node_modules/, dist/, data/*.db, *.tsbuildinfo) and data/.gitkeep directory for SQLite database
- [x] T008 Create scripts/dev.sh that uses concurrently to start API (port 3001), Worker (port 3002), and Frontend (port 5173) services in parallel. Make executable. Add `npm run dev` script to root package.json.
- [x] T009 Run `npm install` and verify `npm run build` succeeds with empty source files in all packages

**Checkpoint**: Monorepo builds, all packages resolve, `npm run dev` starts (though services exit immediately since server code is not yet written).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared types, database layer, logging, Express skeleton — MUST be complete before ANY user story.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Tests for Foundational Phase ⚠️

> **NOTE**: Write these tests FIRST, ensure they FAIL before implementation.

- [x] T010 [P] Unit test for shared type enums and DTO type guards (isValidIncidentStatus, isValidSeverity, isValidJobStatus) in packages/shared/tests/unit/types.test.ts
- [x] T011 [P] Unit test for database initialization: verify schema creates all 4 tables and indexes, verify WAL mode is enabled, verify re-init is idempotent in packages/shared/tests/unit/database.test.ts
- [x] T012 [P] Unit test for IncidentRepository: test create (returns incident with id/timestamps), getById (found and not-found), list (ordered by created_at DESC), updateStatus, updateSeverity in packages/shared/tests/unit/incident-repository.test.ts
- [x] T013 [P] Unit test for validation functions: validateTitle (empty, too long, valid), validateDescription (empty, too long, valid), validateLogContent (empty, whitespace-only, valid) in packages/shared/tests/unit/validation.test.ts

### Implementation for Foundational Phase

- [x] T014 Define all shared TypeScript types, enums, and DTOs in packages/shared/src/types/index.ts: IncidentStatus enum (open, analyzing, resolved), Severity enum (low, medium, high, critical), JobStatus enum (queued, processing, completed, failed), SourceType enum (paste, upload), Incident interface, LogEntry interface, AnalysisJob interface, AnalysisResult interface, CreateIncidentDTO, CreateLogEntryDTO, ErrorResponse, HealthResponse. Export type guards for each enum.
- [x] T015 [P] Implement validation functions in packages/shared/src/validation.ts: validateTitle (1-200 chars), validateDescription (1-5000 chars), validateLogContent (non-empty, not whitespace-only). Each returns `{ valid: boolean; message?: string }`.
- [x] T016 Implement database initialization in packages/shared/src/db/database.ts: accept DB_PATH from env (default: data/incident-copilot.db), create better-sqlite3 instance, enable WAL mode, run CREATE TABLE IF NOT EXISTS for all 4 tables per data-model.md schema, create indexes. Export `getDatabase()` singleton. (depends on T014)
- [x] T017 Implement IncidentRepository in packages/shared/src/db/incident-repository.ts: create(dto) → Incident, getById(id) → Incident|null, list() → Incident[] (ORDER BY created_at DESC), updateStatus(id, status), updateSeverity(id, severity). Use UUID v4 for IDs, ISO timestamps. (depends on T016)
- [x] T018 [P] Create pino structured logger factory in packages/shared/src/logger.ts: accept LOG_LEVEL env (default: info), output JSON with timestamp, level, correlationId, and message fields. Export createLogger(name) function.
- [x] T019 Create Express server in packages/api/src/server.ts: JSON body parser (limit 6MB for log uploads), CORS middleware, correlation ID middleware (read X-Correlation-ID header or generate UUID, attach to req and echo in response), global error handler returning ErrorResponse shape, export createApp() and startServer(port). (depends on T018)
- [x] T020 Add health check route in packages/api/src/routes/health.ts: GET /api/health returning `{ status: "ok", timestamp: <ISO> }`. Register in server.ts. (depends on T019)
- [x] T021 Create shared package barrel exports in packages/shared/src/index.ts: re-export all types, repositories, validation, logger, database initialization.
- [x] T022 Verify foundational tests pass: run `npm test --workspace=packages/shared` and confirm all T010–T013 tests are green.

**Checkpoint**: Foundation ready — shared types compile, database initializes, IncidentRepository CRUD works, Express server starts with health endpoint. User story implementation can now begin.

---

## Phase 3: User Story 1 — Create and View an Incident (Priority: P1) 🎯 MVP

**Goal**: Users can create incidents via the UI and view their details. Data persists across restarts.

**Independent Test**: Create an incident through the API, retrieve it by ID, verify all fields are correct. Create via UI, refresh browser, confirm persistence.

### Tests for User Story 1 ⚠️

> **NOTE**: Write these tests FIRST, ensure they FAIL before implementation.

- [x] T023 [P] [US1] API test for POST /api/incidents: test valid creation (201, returns incident with id/status/timestamps), test missing title (400 VALIDATION_ERROR), test title >200 chars (400), test missing description (400) in packages/api/tests/api/incidents-create.test.ts
- [x] T024 [P] [US1] API test for GET /api/incidents/:id: test existing incident (200, full detail), test non-existent ID (404 NOT_FOUND) in packages/api/tests/api/incidents-get.test.ts

### Implementation for User Story 1

- [x] T025 [US1] Implement incident routes in packages/api/src/routes/incidents.ts: POST /api/incidents (validate input, create via IncidentRepository, return 201), GET /api/incidents/:id (fetch by ID, return 200 or 404). Register routes in server.ts. (depends on T017, T019)
- [x] T026 [US1] Create typed API client service in packages/frontend/src/services/api.ts: createIncident(title, description) → Incident, getIncident(id) → IncidentDetail. Use fetch() with /api base path (proxied by Vite). Include error handling that parses ErrorResponse.
- [x] T027 [US1] Create IncidentForm component in packages/frontend/src/components/IncidentForm.tsx: controlled inputs for title (max 200) and description (max 5000, textarea), submit button, client-side validation with error display, onSubmit callback.
- [x] T028 [US1] Create CreateIncidentPage in packages/frontend/src/pages/CreateIncidentPage.tsx: renders IncidentForm, calls createIncident API on submit, navigates to incident detail page on success.
- [x] T029 [US1] Create IncidentDetailPage in packages/frontend/src/pages/IncidentDetailPage.tsx: reads incident ID from URL params, fetches incident via getIncident API, displays title, description, status, severity (if set), created/updated timestamps. Shows loading and error states.
- [x] T030 [US1] Set up React Router in packages/frontend/src/App.tsx: route /create → CreateIncidentPage, route /incidents/:id → IncidentDetailPage, route / → redirect to /create (temporary until US5 adds list page). Add simple navigation header with "New Incident" link.
- [x] T031 [US1] Verify US1 API tests pass: run `npm test --workspace=packages/api` and confirm T023–T024 are green.

**Checkpoint**: User Story 1 is fully functional. Users can create an incident, see its detail page, and data survives restarts. System is independently testable and demonstrable.

---

## Phase 4: User Story 2 — Submit Logs for Analysis (Priority: P2)

**Goal**: Users can paste log text or upload a log file for an incident. Submission stores the log and creates a queued analysis job.

**Independent Test**: Create an incident, submit logs via API, verify log is stored and analysis job exists with status "queued".

### Tests for User Story 2 ⚠️

> **NOTE**: Write these tests FIRST, ensure they FAIL before implementation.

- [x] T032 [P] [US2] Unit test for LogEntryRepository: test create (returns log entry with id/timestamp), test getByIncidentId (returns logs for incident, empty for unknown) in packages/shared/tests/unit/log-entry-repository.test.ts
- [x] T033 [P] [US2] Unit test for AnalysisJobRepository: test create (returns job with status "queued"), test getByIncidentId, test claimNextJob (transitions queued→processing), test updateStatus in packages/shared/tests/unit/analysis-job-repository.test.ts
- [x] T034 [P] [US2] API test for POST /api/incidents/:id/logs: test paste submission (201, returns log + queued job), test upload with fileName (201), test empty content (400), test whitespace-only (400), test non-existent incident (404) in packages/api/tests/api/logs-submit.test.ts

### Implementation for User Story 2

- [x] T035 [P] [US2] Implement LogEntryRepository in packages/shared/src/db/log-entry-repository.ts: create(dto) → LogEntry, getByIncidentId(incidentId) → LogEntry[]. (depends on T016)
- [x] T036 [P] [US2] Implement AnalysisJobRepository in packages/shared/src/db/analysis-job-repository.ts: create(incidentId) → AnalysisJob, getByIncidentId(incidentId) → AnalysisJob[], claimNextJob() → AnalysisJob|null (atomic: SELECT queued ORDER BY created_at LIMIT 1 then UPDATE to processing), updateStatus(id, status, errorMessage?), complete(id). (depends on T016)
- [x] T037 [US2] Implement log submission route in packages/api/src/routes/logs.ts: POST /api/incidents/:id/logs — validate incident exists (404 if not), validate content not empty (400), create LogEntry, create AnalysisJob, update incident status to "analyzing", return 201 with { log, analysisJob }. Register in server.ts. (depends on T035, T036, T025)
- [x] T038 [US2] Add log submission API client functions in packages/frontend/src/services/api.ts: submitLogs(incidentId, content, sourceType, fileName?) → { log, analysisJob }.
- [x] T039 [US2] Create LogSubmitForm component in packages/frontend/src/components/LogSubmitForm.tsx: textarea for pasting log text, file input for .log/.txt upload (reads file as text), submit button, validation error display.
- [x] T040 [US2] Create LogEntryList component in packages/frontend/src/components/LogEntryList.tsx: displays submitted logs with timestamp and source type badge (paste/upload), shows log content in preformatted block.
- [x] T041 [US2] Add log submission form and log list to IncidentDetailPage in packages/frontend/src/pages/IncidentDetailPage.tsx: render LogSubmitForm below incident details, render LogEntryList showing previously submitted logs, refresh data after submission.
- [x] T042 [US2] Update shared package barrel exports in packages/shared/src/index.ts to include LogEntryRepository and AnalysisJobRepository.
- [x] T043 [US2] Verify US2 tests pass: run unit tests for shared and API tests for log submission, confirm T032–T034 are green.

**Checkpoint**: User Story 2 is fully functional. Users can submit logs (paste or upload), logs appear on the detail page, and an analysis job is queued. System remains independently testable.

---

## Phase 5: User Story 3 — View AI-Generated Insights (Priority: P3)

**Goal**: The worker processes queued jobs using the mock AI adapter, writes analysis results, and the UI displays summary, root cause, severity, and remediation actions.

**Independent Test**: Submit logs, wait for worker to process, verify analysis result contains summary, root cause, severity, and remediation actions via API and UI.

### Tests for User Story 3 ⚠️

> **NOTE**: Write these tests FIRST, ensure they FAIL before implementation.

- [x] T044 [P] [US3] Unit test for AnalysisAdapter interface and MockAnalysisAdapter: test analyze() returns deterministic results for known log patterns, test results contain summary/rootCause/severity/remediationActions, test same input produces same output in packages/shared/tests/unit/mock-analysis-adapter.test.ts
- [x] T045 [P] [US3] Unit test for AnalysisResultRepository: test create (returns result with id/timestamp), test getByIncidentId (returns latest result), test getByJobId in packages/shared/tests/unit/analysis-result-repository.test.ts
- [x] T046 [P] [US3] Unit test for worker processor: test processNextJob claims a queued job, calls adapter, writes result, updates job to completed and incident to resolved with severity. Test failure path: adapter throws → job marked failed with error message in packages/worker/tests/unit/processor.test.ts
- [x] T047 [P] [US3] API test for GET /api/incidents/:id/analysis: test returns latest result (200), test returns 404 when no analysis exists in packages/api/tests/api/analysis-get.test.ts

### Implementation for User Story 3

- [x] T048 [US3] Define AnalysisAdapter interface in packages/shared/src/adapters/analysis-adapter.ts: `analyze(logs: string): Promise<{ summary: string; rootCause: string; severity: Severity; remediationActions: string[] }>`.
- [x] T049 [US3] Implement MockAnalysisAdapter in packages/shared/src/adapters/mock-analysis-adapter.ts: keyword-based deterministic analysis — scan log content for patterns (OOM → high severity + memory remediation, timeout → medium + retry remediation, 503 → high + scaling remediation), return plausible summary/rootCause/severity/remediationActions. Same input always produces same output. (depends on T048)
- [x] T050 [US3] Implement AnalysisResultRepository in packages/shared/src/db/analysis-result-repository.ts: create(dto) → AnalysisResult (store remediationActions as JSON string), getByIncidentId(incidentId) → AnalysisResult|null (latest), getByJobId(jobId) → AnalysisResult|null. (depends on T016)
- [x] T051 [US3] Implement worker job processor in packages/worker/src/processor.ts: processNextJob() — call AnalysisJobRepository.claimNextJob(), gather logs via LogEntryRepository.getByIncidentId(), concatenate content, call AnalysisAdapter.analyze(), create AnalysisResult, update job to completed, update incident severity and status to resolved. On error: update job to failed with error message. Export startProcessingLoop(intervalMs) with configurable poll interval via POLL_INTERVAL_MS env. (depends on T049, T050, T036, T037)
- [x] T052 [US3] Create worker entry point in packages/worker/src/server.ts: initialize database, create MockAnalysisAdapter, start processing loop, expose health endpoint on WORKER_PORT (default 3002) with GET /health returning `{ status: "ok", timestamp, jobsProcessed }`. (depends on T051)
- [x] T053 [US3] Implement analysis result route in packages/api/src/routes/analysis.ts: GET /api/incidents/:id/analysis — fetch latest result by incident ID (200 or 404). Register in server.ts. (depends on T050)
- [x] T054 [US3] Enhance GET /api/incidents/:id response in packages/api/src/routes/incidents.ts to embed logs (LogEntryRepository), analysisJobs (AnalysisJobRepository), and analysisResult (AnalysisResultRepository) in the incident detail response per contracts/api.md.
- [x] T055 [US3] Create AnalysisResultCard component in packages/frontend/src/components/AnalysisResultCard.tsx: display summary paragraph, root cause statement, severity badge (color-coded: low=green, medium=yellow, high=orange, critical=red), and remediation actions as an ordered list.
- [x] T056 [US3] Add analysis results section to IncidentDetailPage in packages/frontend/src/pages/IncidentDetailPage.tsx: render AnalysisResultCard when analysis result is available, show "Analysis in progress..." when jobs exist but no result yet.
- [x] T057 [US3] Update shared package barrel exports in packages/shared/src/index.ts to include AnalysisAdapter, MockAnalysisAdapter, and AnalysisResultRepository.
- [x] T058 [US3] Verify US3 tests pass: run all unit tests (shared, worker) and API test for analysis endpoint, confirm T044–T047 are green.

**Checkpoint**: Full analysis pipeline works end-to-end. Submit logs → worker picks up job → mock AI produces results → API returns results → UI displays insights. System independently testable.

---

## Phase 6: User Story 4 — Track Analysis Job Progress (Priority: P4)

**Goal**: The incident detail page shows analysis job status and updates automatically via polling without full page reload.

**Independent Test**: Submit logs, observe job status transitions (queued → processing → completed) on the detail page without manual refresh.

### Tests for User Story 4 ⚠️

- [x] T059 [P] [US4] API test for GET /api/incidents/:id/jobs: test returns list of jobs with correct statuses, test empty list for incident with no jobs in packages/api/tests/api/jobs-list.test.ts

### Implementation for User Story 4

- [x] T060 [US4] Implement jobs list route in packages/api/src/routes/jobs.ts: GET /api/incidents/:id/jobs — return { jobs: AnalysisJob[] } for the incident. Register in server.ts. (depends on T036)
- [x] T061 [US4] Add getJobs(incidentId) and getAnalysis(incidentId) API client functions in packages/frontend/src/services/api.ts.
- [x] T062 [US4] Create JobStatusBadge component in packages/frontend/src/components/JobStatusBadge.tsx: display job status with color coding (queued=gray, processing=blue with spinner, completed=green, failed=red), show error message tooltip on failed.
- [x] T063 [US4] Create usePolling custom hook in packages/frontend/src/hooks/usePolling.ts: accept a fetch function and interval (default 3s), return latest data, auto-stop when job status reaches completed or failed.
- [x] T064 [US4] Add polling-based job status tracking to IncidentDetailPage in packages/frontend/src/pages/IncidentDetailPage.tsx: show JobStatusBadge for each analysis job, use usePolling hook to refresh job list and analysis result, auto-refresh incident data when analysis completes.
- [x] T065 [US4] Verify US4 tests pass: run API test for jobs endpoint, confirm T059 is green.

**Checkpoint**: Users can watch analysis progress in real time. Status updates appear without page reload. When analysis completes, results appear automatically.

---

## Phase 7: User Story 5 — Browse Incident History (Priority: P5)

**Goal**: Home page displays all incidents in reverse-chronological order with status, severity, and creation date. Users can click through to detail pages.

**Independent Test**: Create multiple incidents (some with analysis), visit home page, verify all appear sorted newest-first with correct metadata.

### Tests for User Story 5 ⚠️

- [x] T066 [P] [US5] API test for GET /api/incidents: test returns incidents sorted by created_at DESC, test summary shape (no description field), test empty list when no incidents in packages/api/tests/api/incidents-list.test.ts

### Implementation for User Story 5

- [x] T067 [US5] Add list incidents route in packages/api/src/routes/incidents.ts: GET /api/incidents — return `{ incidents: IncidentSummary[] }` using IncidentRepository.list(), map to summary shape (id, title, status, severity, createdAt, updatedAt — no description). (depends on T017)
- [x] T068 [US5] Add listIncidents() API client function in packages/frontend/src/services/api.ts.
- [x] T069 [US5] Create IncidentRow component in packages/frontend/src/components/IncidentRow.tsx: display title, status badge, severity badge (if set), formatted creation date. Entire row is clickable, navigating to /incidents/:id.
- [x] T070 [US5] Create IncidentListPage in packages/frontend/src/pages/IncidentListPage.tsx: fetch incidents via listIncidents(), render as table/list using IncidentRow components, show "No incidents yet" empty state with link to create page.
- [x] T071 [US5] Update React Router in packages/frontend/src/App.tsx: change / route to render IncidentListPage (home page), update navigation header with "Home" and "New Incident" links.
- [x] T072 [US5] Verify US5 tests pass: run API test for incidents list, confirm T066 is green.

**Checkpoint**: Full navigation works. Users browse incident history on home page, click through to details, and create new incidents. All stories independently functional.

---

## Phase 8: User Story 6 — Demo Mode with Seeded Data (Priority: P6)

**Goal**: System starts with pre-populated demo incidents when DEMO_MODE=true, covering open, analyzing, and resolved states.

**Independent Test**: Start system with DEMO_MODE=true, verify 3 seeded incidents exist with appropriate states, logs, and analysis data.

### Tests for User Story 6 ⚠️

- [x] T073 [P] [US6] Unit test for seed data module: verify seed creates exactly 3 incidents with fixed UUIDs, verify states (open, analyzing, resolved), verify resolved incident has analysis result with all fields, verify seeding is idempotent (running twice doesn't duplicate) in packages/shared/tests/unit/seed.test.ts

### Implementation for User Story 6

- [x] T074 [US6] Create demo data fixtures in packages/shared/src/seed/demo-data.ts: define 3 incidents with fixed UUIDs (00000000-0000-0000-0000-00000000000N pattern), fixed timestamps, associated log entries and analysis results per data-model.md Seeded Demo Data section. Export as typed constants.
- [x] T075 [US6] Implement seed runner in packages/shared/src/seed/seed-runner.ts: check if seed data already exists (idempotent), insert demo incidents/logs/jobs/results using repositories, export seedDemoData(db) function. (depends on T074)
- [x] T076 [US6] Integrate seed runner into API server startup in packages/api/src/server.ts: if DEMO_MODE env is "true", call seedDemoData() after database initialization. (depends on T075)
- [x] T077 [US6] Integrate seed runner into worker startup in packages/worker/src/server.ts: if DEMO_MODE env is "true", ensure database is seeded before starting processing loop. (depends on T075)
- [x] T078 [US6] Create scripts/seed.sh: standalone script to seed demo data by running seed-runner directly, for use outside of service startup. Make executable.
- [x] T079 [US6] Update shared package barrel exports in packages/shared/src/index.ts to include seedDemoData.
- [x] T080 [US6] Verify US6 tests pass: run seed unit test, start system with DEMO_MODE=true and verify seeded incidents appear, confirm T073 is green.

**Checkpoint**: Demo mode fully functional. All 6 user stories independently working.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: End-to-end testing, verification scripts, styling, documentation.

- [x] T081 [P] Create end-to-end workflow test in tests/e2e/full-workflow.test.ts: start API and worker programmatically, execute full verification protocol (create incident → submit logs → poll until analysis completes → verify API response contains summary/rootCause/severity/remediationActions → verify incident status is resolved), clean up.
- [x] T082 Create UI verification test in tests/e2e/ui-verification.test.ts: add Playwright as a root devDependency, write a single browser smoke test that starts all services (API, worker, frontend), navigates to the home page, creates an incident via the UI form, submits log text, waits for the analysis status to show "completed" on the detail page, and asserts the rendered page contains the summary paragraph, root cause text, a severity badge, and at least one remediation action. This satisfies constitution Final Verification Protocol step 6 ("Verify the UI reflects the incident state and analysis output") and spec SC-004's UI clause.
- [x] T083 Create verification script scripts/verify.sh: start all services (API, worker, frontend), wait for health checks to pass, run E2E test suite (both API-level and UI-level), capture exit code, stop all services, exit with test result. Add `npm run verify` to root package.json. Make executable.
- [x] T084 [P] Add basic CSS layout and styling to packages/frontend/src/App.css: responsive layout, consistent spacing, status/severity badge colors, form styling, preformatted log display, navigation bar.
- [x] T085 [P] Create root README.md with project overview, architecture diagram (text), constitution reference, and quickstart instructions (reference specs/001-incident-copilot-mvp/quickstart.md).
- [x] T086 Run full test suite (`npm test` — all unit, API, and E2E tests) and fix any failures.
- [x] T087 Run end-to-end verification (`npm run verify`) with DEMO_MODE=true and confirm all checks pass including seeded data validation and UI verification.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories
- **US1 (Phase 3)**: Depends on Foundational
- **US2 (Phase 4)**: Depends on US1 (needs incident routes and detail page)
- **US3 (Phase 5)**: Depends on US2 (needs log and job repositories)
- **US4 (Phase 6)**: Depends on US3 (needs worker processing jobs to show transitions)
- **US5 (Phase 7)**: Depends on US1 only (can parallel with US2-US4 if needed)
- **US6 (Phase 8)**: Depends on US3 (needs all entities and repositories to seed)
- **Polish (Phase 9)**: Depends on all user stories complete

### Within Each User Story

- Tests MUST be written and FAIL before implementation
- Repositories/models before routes/services
- Backend routes before frontend API client
- API client before UI components
- Components before page integration
- Story complete before next priority (unless parallelizing)

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel (T002–T007)
- All Foundational tests marked [P] can run in parallel (T010–T013)
- Foundational implementation T015, T018 can parallel with T014 (no deps)
- Within each user story, tests marked [P] can run in parallel
- US5 can run in parallel with US2–US4 (only depends on Foundational)

---

## Parallel Example: Foundational Phase

```bash
# Launch all foundational tests together:
Task: "Unit test for types in packages/shared/tests/unit/types.test.ts"
Task: "Unit test for database in packages/shared/tests/unit/database.test.ts"
Task: "Unit test for IncidentRepository in packages/shared/tests/unit/incident-repository.test.ts"
Task: "Unit test for validation in packages/shared/tests/unit/validation.test.ts"

# Then launch parallelizable implementations:
Task: "Define shared types in packages/shared/src/types/index.ts"
Task: "Implement validation in packages/shared/src/validation.ts"
Task: "Create pino logger in packages/shared/src/logger.ts"
```

## Parallel Example: User Story 2

```bash
# Launch all US2 tests together:
Task: "Unit test LogEntryRepository in packages/shared/tests/unit/log-entry-repository.test.ts"
Task: "Unit test AnalysisJobRepository in packages/shared/tests/unit/analysis-job-repository.test.ts"
Task: "API test POST /api/incidents/:id/logs in packages/api/tests/api/logs-submit.test.ts"

# Then launch parallelizable implementations:
Task: "Implement LogEntryRepository in packages/shared/src/db/log-entry-repository.ts"
Task: "Implement AnalysisJobRepository in packages/shared/src/db/analysis-job-repository.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Create an incident via API and UI, verify persistence
5. Deploy/demo if ready

### Incremental Delivery

1. Setup + Foundational → Foundation ready
2. Add US1 → Create/view incidents → MVP! ✅
3. Add US2 → Submit logs, jobs queued ✅
4. Add US3 → Full analysis pipeline works ✅
5. Add US4 → Live status tracking ✅
6. Add US5 → Browseable incident history ✅
7. Add US6 → Demo mode with seeded data ✅
8. Polish → E2E tests, verification, docs ✅

### Notes

- [P] tasks = different files, no dependencies on incomplete tasks
- [Story] label maps task to specific user story for traceability
- Each user story is independently completable and testable
- Verify tests fail before implementing (TDD per constitution)
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
