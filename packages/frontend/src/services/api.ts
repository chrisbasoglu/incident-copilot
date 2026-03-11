import type {
  Incident,
  IncidentStatus,
  IncidentSummary,
  IncidentDetail,
  LogEntry,
  AnalysisJob,
  ErrorResponse,
  SourceType,
} from '@incident-copilot/shared';

const BASE = '/api';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = (await res.json()) as ErrorResponse;
    throw new Error(body.error.message);
  }
  return res.json() as Promise<T>;
}

export async function createIncident(
  title: string,
  description: string
): Promise<Incident> {
  const res = await fetch(`${BASE}/incidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, description }),
  });
  return handleResponse<Incident>(res);
}

export async function getIncident(id: string): Promise<IncidentDetail> {
  const res = await fetch(`${BASE}/incidents/${id}`);
  return handleResponse<IncidentDetail>(res);
}

export async function listIncidents(): Promise<IncidentSummary[]> {
  const res = await fetch(`${BASE}/incidents`);
  const data = await handleResponse<{ incidents: IncidentSummary[] }>(res);
  return data.incidents;
}

export async function submitLog(
  incidentId: string,
  content: string,
  sourceType: SourceType,
  fileName?: string
): Promise<{ log: LogEntry; analysisJob: AnalysisJob }> {
  const res = await fetch(`${BASE}/incidents/${incidentId}/logs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content, sourceType, fileName }),
  });
  return handleResponse<{ log: LogEntry; analysisJob: AnalysisJob }>(res);
}

export async function updateIncidentStatus(
  id: string,
  status: IncidentStatus
): Promise<IncidentDetail> {
  const res = await fetch(`${BASE}/incidents/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  return handleResponse<IncidentDetail>(res);
}
