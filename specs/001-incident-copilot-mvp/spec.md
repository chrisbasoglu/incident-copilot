# Feature Specification: Incident Copilot MVP

**Feature Branch**: `001-incident-copilot-mvp`
**Created**: 2026-03-11
**Status**: Draft
**Input**: Build an Azure Incident Copilot application

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create and View an Incident (Priority: P1)

An on-call engineer opens the Incident Copilot web UI, creates a
new incident by providing a title and description, and immediately
sees the incident details page with the information they entered.
The incident is persisted locally and survives a page refresh.

**Why this priority**: Without incident creation, no other feature
has a target entity to operate on. This is the foundational
building block.

**Independent Test**: Create an incident through the UI, refresh
the browser, and confirm the incident is still visible with the
correct title, description, and an auto-assigned status of "open".

**Acceptance Scenarios**:

1. **Given** the system is running locally, **When** a user fills
   in a title and description and submits the form, **Then** a new
   incident is created with status "open", a unique identifier, and
   a creation timestamp.
2. **Given** an incident exists, **When** the user navigates to its
   detail page, **Then** the title, description, status, and
   creation time are displayed.
3. **Given** an incident exists, **When** the user refreshes the
   page, **Then** the incident data is still present (persisted).

---

### User Story 2 - Submit Logs for Analysis (Priority: P2)

An engineer navigates to an existing incident and submits
diagnostic logs — either by pasting raw log text into a text area
or by uploading a log file. Upon submission the system acknowledges
receipt, stores the logs, and queues an asynchronous analysis job.
The user sees the job status change to "queued".

**Why this priority**: Log ingestion is the primary input that
drives the AI analysis pipeline. Without logs, the system has
nothing to analyze.

**Independent Test**: Create an incident, paste log text, submit,
and verify that the logs are associated with the incident and an
analysis job appears with status "queued".

**Acceptance Scenarios**:

1. **Given** an open incident, **When** the user pastes log text
   and submits, **Then** the logs are stored and linked to the
   incident, and an analysis job is created with status "queued".
2. **Given** an open incident, **When** the user uploads a log
   file, **Then** the file contents are stored and linked to the
   incident, and an analysis job is created with status "queued".
3. **Given** logs have been submitted, **When** the user views the
   incident, **Then** the submitted logs are visible on the
   incident detail page.

---

### User Story 3 - View AI-Generated Insights (Priority: P3)

After the asynchronous analysis completes, the engineer returns to
the incident detail page and sees AI-generated results: a plain-
language summary of the logs, a suggested root cause, a severity
recommendation, and a list of recommended remediation actions. In
this MVP the AI results are produced by a mock analyzer that
returns deterministic, plausible outputs.

**Why this priority**: This is the core value proposition — turning
raw logs into actionable insights. It depends on incidents (US1)
and log submission (US2) being in place first.

**Independent Test**: Submit logs to an incident, wait for
analysis to complete, and verify the detail page shows a summary,
root cause, severity, and at least one remediation action.

**Acceptance Scenarios**:

1. **Given** an analysis job has completed, **When** the user views
   the incident, **Then** the page displays a summary paragraph, a
   root cause statement, a severity level (e.g., low / medium /
   high / critical), and one or more remediation actions.
2. **Given** the mock analyzer is active, **When** analysis runs,
   **Then** the results are deterministic for the same input logs.
3. **Given** analysis is still in progress, **When** the user views
   the incident, **Then** the page indicates analysis is running
   (not blank or errored).

---

### User Story 4 - Track Analysis Job Progress (Priority: P4)

An engineer who has submitted logs wants to know when the analysis
will be ready. The incident detail page shows the current status of
each analysis job (queued → processing → completed or failed) and
updates without requiring a full page reload.

**Why this priority**: Async processing is invisible without status
tracking. This provides confidence that the system is working and
helps users know when results are ready.

**Independent Test**: Submit logs, observe status transition from
"queued" through "processing" to "completed" on the incident
detail page.

**Acceptance Scenarios**:

1. **Given** an analysis job exists, **When** the user views the
   incident, **Then** the job status is displayed (one of: queued,
   processing, completed, failed).
2. **Given** a job is processing, **When** it finishes, **Then**
   the status updates to "completed" and results become visible
   without a full page reload.
3. **Given** a job fails, **When** the user views the incident,
   **Then** the status shows "failed" with an error message.

---

### User Story 5 - Browse Incident History (Priority: P5)

An engineer opens the Incident Copilot home page and sees a list
of all incidents ordered by most recent first. Each row shows the
incident title, status, severity (if analyzed), and creation date.
The user can click any incident to navigate to its detail page.

**Why this priority**: Discoverability and navigation across
incidents. Lower priority because individual incident creation and
analysis deliver value even without a list view.

**Independent Test**: Create multiple incidents, navigate to the
home page, and verify all incidents appear in reverse-chronological
order with correct metadata.

**Acceptance Scenarios**:

1. **Given** multiple incidents exist, **When** the user visits the
   home page, **Then** all incidents are listed in reverse-
   chronological order.
2. **Given** the incident list is displayed, **When** the user
   clicks an incident row, **Then** they navigate to that
   incident's detail page.
3. **Given** an incident has completed analysis, **When** it
   appears in the list, **Then** the severity and status reflect
   the analysis outcome.

---

### User Story 6 - Demo Mode with Seeded Data (Priority: P6)

A developer or evaluator starts the system in demo mode. The
system pre-populates several incidents in various states — some
with logs, some with completed analysis, some still queued — so
the user can immediately explore the full feature set without
manually creating data.

**Why this priority**: Supports testing, onboarding, and
demonstration. Not required for core functionality but essential
for the developer experience defined in the project constitution.

**Independent Test**: Start the system in demo mode, verify that
at least 3 pre-seeded incidents exist covering open, analyzing,
and resolved states, each with appropriate log and analysis data.

**Acceptance Scenarios**:

1. **Given** the system starts in demo mode, **When** the user
   visits the home page, **Then** at least 3 pre-seeded incidents
   are visible.
2. **Given** demo mode is active, **When** the user views a seeded
   incident with completed analysis, **Then** summary, root cause,
   severity, and remediation actions are populated.
3. **Given** demo mode is active, **When** the user creates a new
   incident, **Then** it coexists with seeded data without
   conflicts.

---

### Edge Cases

- What happens when a user submits empty log text? The system MUST
  reject the submission with a clear validation message.
- What happens when log analysis fails (e.g., mock analyzer throws
  an error)? The job status MUST show "failed" with an error
  message; the incident remains usable.
- What happens when a user submits logs to an incident that already
  has a completed analysis? A new analysis job MUST be created,
  allowing re-analysis with additional data.
- What happens when the user creates an incident with a very long
  title or description? The system MUST accept up to 200 characters
  for the title and 5,000 characters for the description, rejecting
  longer values with a validation message.
- What happens when the worker process is not running? Log
  submission MUST still succeed (logs are persisted), and the job
  remains in "queued" status until the worker starts.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow users to create an incident with a
  title (up to 200 characters) and description (up to 5,000
  characters).
- **FR-002**: System MUST assign each incident a unique identifier
  and a creation timestamp automatically.
- **FR-003**: System MUST persist all incident data locally so it
  survives process restarts.
- **FR-004**: Users MUST be able to submit diagnostic logs for an
  incident by pasting raw text or uploading a file.
- **FR-005**: System MUST queue an asynchronous analysis job each
  time logs are submitted for an incident.
- **FR-006**: System MUST produce analysis results containing: a
  plain-language summary, a suggested root cause, a severity level
  (low, medium, high, critical), and one or more recommended
  remediation actions.
- **FR-007**: The AI analysis component MUST operate behind an
  adapter interface so that the mock implementation can be replaced
  with a real provider without changing consuming code.
- **FR-008**: System MUST track analysis job status through a
  defined lifecycle: queued → processing → completed | failed.
- **FR-009**: System MUST display a list of all incidents sorted by
  creation date (newest first).
- **FR-010**: System MUST provide a detail view for each incident
  showing its metadata, submitted logs, analysis job status, and
  analysis results (when available).
- **FR-011**: System MUST support a demo mode that pre-populates
  seeded incidents covering multiple states (open, analyzing,
  resolved) with deterministic data.
- **FR-012**: System MUST be fully operational when started locally
  with no external cloud services or authentication.
- **FR-013**: The web UI MUST reflect analysis job status changes
  without requiring a full page reload.
- **FR-014**: System MUST validate all user inputs (title length,
  description length, non-empty logs) and return clear error
  messages for invalid submissions.

### Key Entities

- **Incident**: Represents a reported issue. Attributes: unique
  identifier, title, description, status (open, analyzing,
  resolved), severity (unset until analysis), creation timestamp,
  last-updated timestamp.
- **Log Entry**: Raw diagnostic data associated with an incident.
  Attributes: unique identifier, parent incident reference, content
  (text body), submission timestamp, source type (pasted text or
  uploaded file).
- **Analysis Job**: Tracks the asynchronous processing of logs.
  Attributes: unique identifier, parent incident reference, status
  (queued, processing, completed, failed), error message (if
  failed), created timestamp, completed timestamp.
- **Analysis Result**: AI-generated insights for an incident.
  Attributes: unique identifier, parent incident reference,
  summary text, root cause statement, severity suggestion,
  list of remediation actions, generation timestamp.

## Assumptions

- No authentication or authorization is required for this MVP.
  All users have equal access to all incidents.
- Local file-based or embedded persistence is sufficient; no
  external database server is required.
- The mock AI analyzer produces deterministic results based on
  log content patterns, enabling repeatable test assertions.
- Log file uploads are limited to plain-text formats (e.g.,
  `.log`, `.txt`). Binary or compressed formats are out of scope.
- The system targets a single concurrent user for this MVP;
  multi-user concurrency is not a requirement.
- Demo mode is toggled by an environment variable or startup flag,
  not a runtime UI switch.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can create an incident and see its details
  within 5 seconds of submission.
- **SC-002**: Submitted logs appear on the incident detail page
  within 3 seconds of submission.
- **SC-003**: Analysis results (summary, root cause, severity,
  remediation) are available within 30 seconds of log submission.
- **SC-004**: 100% of the final verification protocol passes:
  start services → create incident → submit logs → observe async
  analysis → verify API responses → verify UI reflects results.
- **SC-005**: Demo mode starts with at least 3 pre-seeded
  incidents covering open, analyzing, and resolved states.
- **SC-006**: The entire system starts locally with a single
  command or documented sequence in under 30 seconds.
- **SC-007**: All three testing tiers (unit, API, end-to-end) pass
  with zero failures before an increment is considered complete.
