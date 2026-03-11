# Data Model: Incident Copilot MVP

**Phase**: 1 — Design & Contracts
**Date**: 2026-03-11
**Source**: [spec.md](spec.md) Key Entities section

## Entity Relationship Overview

```text
┌──────────────┐       ┌──────────────┐
│   Incident   │──1:N──│   LogEntry   │
│              │       └──────────────┘
│              │       ┌──────────────┐
│              │──1:N──│ AnalysisJob  │
│              │       └──────┬───────┘
│              │              │ 1:1
│              │       ┌──────┴───────┐
│              │──1:N──│AnalysisResult│
└──────────────┘       └──────────────┘
```

An Incident has many LogEntries and many AnalysisJobs. Each
AnalysisJob produces at most one AnalysisResult upon completion.

## Entities

### Incident

Represents a reported operational issue.

| Field | Type | Constraints |
|-------|------|-------------|
| id | string (UUID) | Primary key, auto-generated |
| title | string | Required, max 200 chars |
| description | string | Required, max 5000 chars |
| status | enum | Required, one of: `open`, `analyzing`, `resolved` |
| severity | enum \| null | Null until analysis; one of: `low`, `medium`, `high`, `critical` |
| createdAt | ISO 8601 datetime | Auto-set on creation |
| updatedAt | ISO 8601 datetime | Auto-set on creation and every update |

**State transitions**:
```text
open ──[logs submitted]──→ analyzing ──[analysis complete]──→ resolved
                              │
                              └──[new logs submitted]──→ analyzing (stays)
```

**Validation rules**:
- `title` MUST be non-empty and ≤200 characters.
- `description` MUST be non-empty and ≤5000 characters.
- `status` defaults to `open` on creation.
- `severity` is null until set by analysis; cannot be manually set.

### LogEntry

Raw diagnostic data submitted for an incident.

| Field | Type | Constraints |
|-------|------|-------------|
| id | string (UUID) | Primary key, auto-generated |
| incidentId | string (UUID) | Foreign key → Incident.id, required |
| content | string | Required, non-empty |
| sourceType | enum | Required, one of: `paste`, `upload` |
| fileName | string \| null | Set when sourceType is `upload` |
| createdAt | ISO 8601 datetime | Auto-set on creation |

**Validation rules**:
- `content` MUST be non-empty (whitespace-only rejected).
- `fileName` MUST be set when `sourceType` is `upload`.
- `incidentId` MUST reference an existing Incident.

### AnalysisJob

Tracks the asynchronous processing of logs.

| Field | Type | Constraints |
|-------|------|-------------|
| id | string (UUID) | Primary key, auto-generated |
| incidentId | string (UUID) | Foreign key → Incident.id, required |
| status | enum | Required, one of: `queued`, `processing`, `completed`, `failed` |
| errorMessage | string \| null | Set when status is `failed` |
| createdAt | ISO 8601 datetime | Auto-set on creation |
| startedAt | ISO 8601 datetime \| null | Set when status transitions to `processing` |
| completedAt | ISO 8601 datetime \| null | Set when status transitions to `completed` or `failed` |

**State transitions**:
```text
queued ──[worker picks up]──→ processing ──[success]──→ completed
                                   │
                                   └──[error]──→ failed
```

**Validation rules**:
- `status` defaults to `queued` on creation.
- `errorMessage` MUST be set when status is `failed`.
- `startedAt` MUST be set when transitioning to `processing`.
- `completedAt` MUST be set when transitioning to `completed` or
  `failed`.

### AnalysisResult

AI-generated insights produced by analyzing an incident's logs.

| Field | Type | Constraints |
|-------|------|-------------|
| id | string (UUID) | Primary key, auto-generated |
| incidentId | string (UUID) | Foreign key → Incident.id, required |
| jobId | string (UUID) | Foreign key → AnalysisJob.id, required |
| summary | string | Required, non-empty |
| rootCause | string | Required, non-empty |
| severity | enum | Required, one of: `low`, `medium`, `high`, `critical` |
| remediationActions | string[] | Required, at least one action |
| createdAt | ISO 8601 datetime | Auto-set on creation |

**Validation rules**:
- `remediationActions` MUST contain at least one entry.
- `severity` MUST be a valid enum value.
- `jobId` MUST reference an existing AnalysisJob with status
  `completed`.

## SQLite Schema

```sql
CREATE TABLE incidents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK(length(title) <= 200),
  description TEXT NOT NULL CHECK(length(description) <= 5000),
  status TEXT NOT NULL DEFAULT 'open'
    CHECK(status IN ('open', 'analyzing', 'resolved')),
  severity TEXT
    CHECK(severity IN ('low', 'medium', 'high', 'critical')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE log_entries (
  id TEXT PRIMARY KEY,
  incident_id TEXT NOT NULL REFERENCES incidents(id),
  content TEXT NOT NULL CHECK(length(trim(content)) > 0),
  source_type TEXT NOT NULL CHECK(source_type IN ('paste', 'upload')),
  file_name TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE analysis_jobs (
  id TEXT PRIMARY KEY,
  incident_id TEXT NOT NULL REFERENCES incidents(id),
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK(status IN ('queued', 'processing', 'completed', 'failed')),
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  started_at TEXT,
  completed_at TEXT
);

CREATE TABLE analysis_results (
  id TEXT PRIMARY KEY,
  incident_id TEXT NOT NULL REFERENCES incidents(id),
  job_id TEXT NOT NULL REFERENCES analysis_jobs(id),
  summary TEXT NOT NULL,
  root_cause TEXT NOT NULL,
  severity TEXT NOT NULL
    CHECK(severity IN ('low', 'medium', 'high', 'critical')),
  remediation_actions TEXT NOT NULL,  -- JSON array of strings
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_log_entries_incident ON log_entries(incident_id);
CREATE INDEX idx_analysis_jobs_incident ON analysis_jobs(incident_id);
CREATE INDEX idx_analysis_jobs_status ON analysis_jobs(status);
CREATE INDEX idx_analysis_results_incident ON analysis_results(incident_id);
```

## Seeded Demo Data

Demo mode (activated via `DEMO_MODE=true`) inserts 3 incidents:

1. **"Production API latency spike"** — status `resolved`, severity
   `high`, with completed analysis showing memory leak root cause.
2. **"Database connection pool exhaustion"** — status `analyzing`,
   severity null, with a `processing` analysis job (no result yet).
3. **"Intermittent 503 errors on checkout"** — status `open`, no
   logs submitted, no analysis.

All seeded data uses fixed UUIDs and timestamps for deterministic
assertions in tests. UUIDs follow the pattern
`00000000-0000-0000-0000-00000000000N` for easy identification.
