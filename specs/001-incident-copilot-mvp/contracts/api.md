# REST API Contract: Incident Copilot MVP

**Base URL**: `http://localhost:3001/api`
**Content-Type**: `application/json`
**Date**: 2026-03-11

## Common Types

### Enums

```text
IncidentStatus: "open" | "analyzing" | "resolved"
Severity:       "low" | "medium" | "high" | "critical"
JobStatus:      "queued" | "processing" | "completed" | "failed"
SourceType:     "paste" | "upload"
```

### Error Response

All error responses follow this shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable description"
  }
}
```

Error codes: `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`

### Pagination

List endpoints return all results (no pagination for MVP scope
of single concurrent user with limited data volume).

---

## Endpoints

### Health Check

```
GET /api/health
```

**Response** `200 OK`:
```json
{
  "status": "ok",
  "timestamp": "2026-03-11T10:00:00.000Z"
}
```

---

### Incidents

#### Create Incident

```
POST /api/incidents
```

**Request body**:
```json
{
  "title": "Production API latency spike",
  "description": "Latency increased to 5s on /api/orders endpoint..."
}
```

**Validation**:
- `title`: required, non-empty, max 200 characters
- `description`: required, non-empty, max 5000 characters

**Response** `201 Created`:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Production API latency spike",
  "description": "Latency increased to 5s on /api/orders endpoint...",
  "status": "open",
  "severity": null,
  "createdAt": "2026-03-11T10:00:00.000Z",
  "updatedAt": "2026-03-11T10:00:00.000Z"
}
```

**Error** `400 Bad Request`:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Title must be between 1 and 200 characters"
  }
}
```

#### List Incidents

```
GET /api/incidents
```

**Response** `200 OK`:
```json
{
  "incidents": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "Production API latency spike",
      "status": "resolved",
      "severity": "high",
      "createdAt": "2026-03-11T10:00:00.000Z",
      "updatedAt": "2026-03-11T10:05:00.000Z"
    }
  ]
}
```

Note: List response uses a summary shape (no `description` field)
to keep payload small.

#### Get Incident

```
GET /api/incidents/:id
```

**Response** `200 OK`:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Production API latency spike",
  "description": "Latency increased to 5s on /api/orders endpoint...",
  "status": "resolved",
  "severity": "high",
  "createdAt": "2026-03-11T10:00:00.000Z",
  "updatedAt": "2026-03-11T10:05:00.000Z",
  "logs": [
    {
      "id": "log-001",
      "content": "2026-03-11 09:55:00 ERROR ...",
      "sourceType": "paste",
      "fileName": null,
      "createdAt": "2026-03-11T10:01:00.000Z"
    }
  ],
  "analysisJobs": [
    {
      "id": "job-001",
      "status": "completed",
      "errorMessage": null,
      "createdAt": "2026-03-11T10:01:00.000Z",
      "startedAt": "2026-03-11T10:01:05.000Z",
      "completedAt": "2026-03-11T10:01:15.000Z"
    }
  ],
  "analysisResult": {
    "id": "result-001",
    "summary": "The API experienced elevated latency due to...",
    "rootCause": "Memory leak in the connection pool manager...",
    "severity": "high",
    "remediationActions": [
      "Restart the affected service pods",
      "Apply connection pool size limits",
      "Deploy the memory leak fix from PR #1234"
    ],
    "createdAt": "2026-03-11T10:01:15.000Z"
  }
}
```

Note: The detail response embeds related logs, jobs, and the
latest analysis result to minimize round-trips for the detail page.

**Error** `404 Not Found`:
```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Incident not found"
  }
}
```

---

### Logs

#### Submit Logs (paste)

```
POST /api/incidents/:id/logs
```

**Request body**:
```json
{
  "content": "2026-03-11 09:55:00 ERROR OOM killed process...",
  "sourceType": "paste"
}
```

**Validation**:
- `content`: required, non-empty (whitespace-only rejected)
- `sourceType`: required, one of `paste` or `upload`
- `fileName`: required when `sourceType` is `upload`

**Response** `201 Created`:
```json
{
  "log": {
    "id": "log-002",
    "incidentId": "550e8400-e29b-41d4-a716-446655440000",
    "content": "2026-03-11 09:55:00 ERROR OOM killed process...",
    "sourceType": "paste",
    "fileName": null,
    "createdAt": "2026-03-11T10:02:00.000Z"
  },
  "analysisJob": {
    "id": "job-002",
    "incidentId": "550e8400-e29b-41d4-a716-446655440000",
    "status": "queued",
    "createdAt": "2026-03-11T10:02:00.000Z"
  }
}
```

Note: Submitting logs automatically creates an analysis job. The
response includes both the log entry and the new job.

**Error** `400 Bad Request`:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Log content must not be empty"
  }
}
```

**Error** `404 Not Found`: Incident does not exist.

#### Submit Logs (upload)

```
POST /api/incidents/:id/logs
```

**Request body**:
```json
{
  "content": "<file contents as string>",
  "sourceType": "upload",
  "fileName": "app-server.log"
}
```

Same response shape as paste. The frontend reads the file and
sends the content as a string in the JSON body.

---

### Analysis Jobs

#### Get Jobs for Incident

```
GET /api/incidents/:id/jobs
```

**Response** `200 OK`:
```json
{
  "jobs": [
    {
      "id": "job-001",
      "incidentId": "550e8400-e29b-41d4-a716-446655440000",
      "status": "completed",
      "errorMessage": null,
      "createdAt": "2026-03-11T10:01:00.000Z",
      "startedAt": "2026-03-11T10:01:05.000Z",
      "completedAt": "2026-03-11T10:01:15.000Z"
    }
  ]
}
```

---

### Analysis Results

#### Get Latest Result for Incident

```
GET /api/incidents/:id/analysis
```

**Response** `200 OK`:
```json
{
  "id": "result-001",
  "incidentId": "550e8400-e29b-41d4-a716-446655440000",
  "jobId": "job-001",
  "summary": "The API experienced elevated latency due to...",
  "rootCause": "Memory leak in the connection pool manager...",
  "severity": "high",
  "remediationActions": [
    "Restart the affected service pods",
    "Apply connection pool size limits",
    "Deploy the memory leak fix from PR #1234"
  ],
  "createdAt": "2026-03-11T10:01:15.000Z"
}
```

**Response** `404 Not Found`: No analysis result available yet.

---

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| Content-Type | Yes (POST) | `application/json` |
| X-Correlation-ID | No | UUID for request tracing; auto-generated if absent |

## Response Headers

| Header | Description |
|--------|-------------|
| X-Correlation-ID | Echoed or generated correlation ID |
| Content-Type | `application/json` |

---

## Worker Internal Contract

The worker does NOT expose a public API. It interacts with the
shared data access layer directly:

1. **Poll**: Query `analysis_jobs` where `status = 'queued'`
   ordered by `created_at ASC`, limit 1.
2. **Claim**: Update job `status` to `processing`, set `started_at`.
3. **Analyze**: Gather all `log_entries` for the job's `incident_id`,
   pass concatenated content to the `AnalysisAdapter`.
4. **Complete**: Insert `analysis_result`, update job `status` to
   `completed`, set `completed_at`, update incident `severity` and
   `status` to `resolved`.
5. **Fail**: On error, update job `status` to `failed`, set
   `error_message` and `completed_at`.

**Poll interval**: 2 seconds (configurable via `POLL_INTERVAL_MS`).

### Health Endpoint

```
GET http://localhost:3002/health
```

**Response** `200 OK`:
```json
{
  "status": "ok",
  "timestamp": "2026-03-11T10:00:00.000Z",
  "jobsProcessed": 42
}
```
