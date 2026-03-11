import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from './database.js';
import type { AnalysisResult, CreateAnalysisResultDTO, Severity } from '../types/index.js';

interface ResultRow {
  id: string;
  incident_id: string;
  job_id: string;
  summary: string;
  root_cause: string;
  severity: string;
  remediation_actions: string;
  created_at: string;
}

function rowToResult(row: ResultRow): AnalysisResult {
  return {
    id: row.id,
    incidentId: row.incident_id,
    jobId: row.job_id,
    summary: row.summary,
    rootCause: row.root_cause,
    severity: row.severity as Severity,
    remediationActions: JSON.parse(row.remediation_actions),
    createdAt: row.created_at,
  };
}

export class AnalysisResultRepository {
  create(dto: CreateAnalysisResultDTO): AnalysisResult {
    const db = getDatabase();
    const id = uuidv4();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO analysis_results (id, incident_id, job_id, summary, root_cause, severity, remediation_actions, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      dto.incidentId,
      dto.jobId,
      dto.summary,
      dto.rootCause,
      dto.severity,
      JSON.stringify(dto.remediationActions),
      now
    );
    return this.getById(id)!;
  }

  getById(id: string): AnalysisResult | null {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM analysis_results WHERE id = ?').get(id) as
      | ResultRow
      | undefined;
    return row ? rowToResult(row) : null;
  }

  getByIncidentId(incidentId: string): AnalysisResult | null {
    const db = getDatabase();
    const row = db
      .prepare('SELECT * FROM analysis_results WHERE incident_id = ? ORDER BY created_at DESC LIMIT 1')
      .get(incidentId) as ResultRow | undefined;
    return row ? rowToResult(row) : null;
  }
}
