<!--
  Sync Impact Report
  ==================
  Version change: 0.0.0 (template) → 1.0.0
  Bump rationale: MAJOR — initial adoption of project constitution.

  Modified principles: N/A (initial creation)

  Added sections:
    - Core Principles (9 engineering principles)
    - Execution Principles (5 rules)
    - Quality Requirements (testing tiers + final verification)
    - Governance

  Removed sections: None

  Templates requiring updates:
    - .specify/templates/plan-template.md ✅ no update needed
      (Constitution Check section is dynamically filled at plan time)
    - .specify/templates/spec-template.md ✅ no update needed
      (User Scenarios & Requirements sections already align)
    - .specify/templates/tasks-template.md ✅ no update needed
      (Test phases and parallel markers already compatible)
    - .specify/templates/agent-file-template.md ✅ no update needed
      (Generic placeholder structure; populated at runtime)

  Follow-up TODOs: None
-->

# Incident Copilot Constitution

## Core Principles

### I. API-First Design

All functionality MUST be defined as API contracts before
implementation begins. Contracts (OpenAPI, JSON Schema, or
equivalent) serve as the single source of truth for inter-service
communication. UI and worker components MUST consume only published
API surfaces — no backdoor access to internals.

### II. Clear Separation of Concerns

The system MUST maintain strict boundaries between four layers:
- **UI** — presentation and user interaction only.
- **API** — HTTP surface, request validation, response shaping.
- **Worker** — asynchronous processing and background jobs.
- **Shared Contracts** — types, DTOs, and schemas shared across
  layers via a dedicated contracts package.

No layer may import implementation details from another layer.
Cross-layer communication MUST occur through published contracts
and well-defined interfaces.

### III. Test-First Development (NON-NEGOTIABLE)

Core domain logic MUST follow a test-first workflow:
1. Write a failing test that captures the requirement.
2. Implement the minimum code to make the test pass.
3. Refactor while keeping tests green.

Tests MUST be committed alongside or before the implementation
they cover. A pull request that adds domain logic without
corresponding tests MUST NOT be merged.

### IV. Local-First Development

Every developer MUST be able to start the full system locally
with a single command (or a documented short sequence). Startup
time SHOULD remain under 30 seconds. External cloud services
MUST be replaceable with local stubs, emulators, or in-memory
equivalents for development.

### V. Minimal External Dependencies

New third-party dependencies MUST be justified against the
cost of maintenance, licensing, and supply-chain risk. Prefer
standard-library or well-maintained, narrowly-scoped packages.
Frameworks MUST NOT dictate the domain model.

### VI. Deterministic Behavior with Seeded Demo Data

The system MUST ship with seeded demo data that produces
repeatable, deterministic results across runs. Demo mode MUST
be activatable via a single environment variable or CLI flag.
All randomness (UUIDs, timestamps, AI responses) MUST be
overridable with fixed seeds in demo/test contexts.

### VII. Structured Logs and Observable Behavior

All services MUST emit structured logs (JSON) with at minimum:
timestamp, severity, correlation ID, and message. Logs MUST
be sufficient to trace a request end-to-end across UI → API →
Worker without attaching a debugger. Health-check endpoints
MUST be exposed by every long-running process.

### VIII. Small, Reviewable Increments

Each pull request MUST represent a single logical change that
can be reviewed in isolation. Large features MUST be decomposed
into a sequence of incremental PRs, each leaving the system in
a working state. A PR SHOULD NOT exceed ~400 lines of
meaningful diff (excluding generated files).

### IX. AI Adapter Isolation

All AI/LLM components MUST be accessed through a clean adapter
interface. The adapter contract MUST define inputs, outputs,
and error types without exposing provider-specific details.
Swapping an AI provider (e.g., Azure OpenAI → local model)
MUST require changes only within the adapter implementation,
not in consuming code. Tests MUST be able to run against a
deterministic stub adapter with no network calls.

## Execution Principles

- The system MUST always be runnable locally with no cloud
  dependencies required for the default development workflow.
- Every phase of development MUST produce a working system.
  Broken intermediate states are not acceptable on the main
  branch.
- End-to-end testing is required before any implementation
  phase is considered complete.
- Agents (automated or human) MUST verify the system by
  starting the services and sending real HTTP requests — not
  solely by running unit tests.
- The repository MUST contain scripts or commands to start
  all services locally (e.g., `docker compose up`, `make run`,
  or equivalent).

## Quality Requirements

### Testing Tiers

All features MUST be covered by three tiers of tests:

1. **Unit tests** — isolated logic, no I/O, fast execution.
2. **API tests** — HTTP-level contract verification against
   running service(s).
3. **End-to-end workflow tests** — multi-service scenario
   exercising the full request lifecycle.

### Final Verification Protocol

Before an implementation increment is declared complete, the
following verification sequence MUST pass:

1. Start all services (API, Worker, UI).
2. Create an incident via the API.
3. Submit logs/diagnostics for the incident.
4. Observe asynchronous analysis completing (poll or event).
5. Verify the API responses contain expected analysis results.
6. Verify the UI reflects the incident state and analysis
   output.

This sequence MUST be automatable and reproducible from a
single command or script.

## Governance

This constitution is the authoritative guide for all
engineering and process decisions in the Incident Copilot
project. It supersedes ad-hoc conventions, verbal agreements,
and individual preferences.

- **Amendments**: Any change to this constitution MUST be
  proposed as a pull request, reviewed by at least one other
  contributor, and documented with a version bump.
- **Versioning**: The constitution follows Semantic Versioning
  (MAJOR.MINOR.PATCH). MAJOR for principle removals or
  redefinitions, MINOR for new principles or material
  expansions, PATCH for wording clarifications.
- **Compliance review**: Every pull request MUST be evaluated
  against the active principles. Violations MUST be resolved
  or explicitly justified in the PR description with a
  reference to a planned amendment.
- **Guidance file**: Runtime development guidance (tech stack,
  commands, code style) is maintained in a separate agent
  guidance file generated from feature plans. The constitution
  defines *what* and *why*; guidance defines *how*.

**Version**: 1.0.0 | **Ratified**: 2026-03-11 | **Last Amended**: 2026-03-11
