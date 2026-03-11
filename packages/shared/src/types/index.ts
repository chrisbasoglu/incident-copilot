// Incident status
export type IncidentStatus = 'open' | 'analyzing' | 'resolved';
const INCIDENT_STATUSES: IncidentStatus[] = ['open', 'analyzing', 'resolved'];
export function isValidIncidentStatus(value: unknown): value is IncidentStatus {
  return typeof value === 'string' && INCIDENT_STATUSES.includes(value as IncidentStatus);
}

// Severity
export type Severity = 'low' | 'medium' | 'high' | 'critical';
const SEVERITIES: Severity[] = ['low', 'medium', 'high', 'critical'];
export function isValidSeverity(value: unknown): value is Severity {
  return typeof value === 'string' && SEVERITIES.includes(value as Severity);
}

// Job status
export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed';
const JOB_STATUSES: JobStatus[] = ['queued', 'processing', 'completed', 'failed'];
export function isValidJobStatus(value: unknown): value is JobStatus {
  return typeof value === 'string' && JOB_STATUSES.includes(value as JobStatus);
}

// Source type
export type SourceType = 'paste' | 'upload';
const SOURCE_TYPES: SourceType[] = ['paste', 'upload'];
export function isValidSourceType(value: unknown): value is SourceType {
  return typeof value === 'string' && SOURCE_TYPES.includes(value as SourceType);
}

// Entity interfaces
export interface Incident {
  id: string;
  title: string;
  description: string;
  status: IncidentStatus;
  severity: Severity | null;
  createdAt: string;
  updatedAt: string;
}

export interface IncidentSummary {
  id: string;
  title: string;
  status: IncidentStatus;
  severity: Severity | null;
  createdAt: string;
  updatedAt: string;
}

export interface LogEntry {
  id: string;
  incidentId: string;
  content: string;
  sourceType: SourceType;
  fileName: string | null;
  createdAt: string;
}

export interface AnalysisJob {
  id: string;
  incidentId: string;
  status: JobStatus;
  errorMessage: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface AnalysisResult {
  id: string;
  incidentId: string;
  jobId: string;
  summary: string;
  rootCause: string;
  severity: Severity;
  remediationActions: string[];
  createdAt: string;
}

// DTOs
export interface CreateIncidentDTO {
  title: string;
  description: string;
}

export interface CreateLogEntryDTO {
  incidentId: string;
  content: string;
  sourceType: SourceType;
  fileName?: string | null;
}

export interface CreateAnalysisResultDTO {
  incidentId: string;
  jobId: string;
  summary: string;
  rootCause: string;
  severity: Severity;
  remediationActions: string[];
}

// Incident detail with embedded relations
export interface IncidentDetail extends Incident {
  logs: LogEntry[];
  analysisJobs: AnalysisJob[];
  analysisResult: AnalysisResult | null;
}

// API response types
export interface ErrorResponse {
  error: {
    code: 'VALIDATION_ERROR' | 'NOT_FOUND' | 'INTERNAL_ERROR';
    message: string;
  };
}

export interface HealthResponse {
  status: 'ok';
  timestamp: string;
}

export interface ValidationResult {
  valid: boolean;
  message?: string;
}
