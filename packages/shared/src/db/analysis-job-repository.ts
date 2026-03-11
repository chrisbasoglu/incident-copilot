import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from './database.js';
import type { AnalysisJob, JobStatus } from '../types/index.js';

interface JobRow {
  id: string;
  incident_id: string;
  status: string;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

function rowToJob(row: JobRow): AnalysisJob {
  return {
    id: row.id,
    incidentId: row.incident_id,
    status: row.status as JobStatus,
    errorMessage: row.error_message,
    createdAt: row.created_at,
    startedAt: row.started_at,
    completedAt: row.completed_at,
  };
}

export class AnalysisJobRepository {
  create(incidentId: string): AnalysisJob {
    const db = getDatabase();
    const id = uuidv4();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO analysis_jobs (id, incident_id, status, created_at)
       VALUES (?, ?, 'queued', ?)`
    ).run(id, incidentId, now);
    return this.getById(id)!;
  }

  getById(id: string): AnalysisJob | null {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM analysis_jobs WHERE id = ?').get(id) as
      | JobRow
      | undefined;
    return row ? rowToJob(row) : null;
  }

  getByIncidentId(incidentId: string): AnalysisJob[] {
    const db = getDatabase();
    const rows = db
      .prepare('SELECT * FROM analysis_jobs WHERE incident_id = ? ORDER BY created_at DESC')
      .all(incidentId) as JobRow[];
    return rows.map(rowToJob);
  }

  claimNextJob(): AnalysisJob | null {
    const db = getDatabase();
    const row = db
      .prepare("SELECT * FROM analysis_jobs WHERE status = 'queued' ORDER BY created_at ASC LIMIT 1")
      .get() as JobRow | undefined;
    if (!row) return null;
    const now = new Date().toISOString();
    db.prepare(
      "UPDATE analysis_jobs SET status = 'processing', started_at = ? WHERE id = ?"
    ).run(now, row.id);
    return this.getById(row.id)!;
  }

  complete(id: string): void {
    const db = getDatabase();
    const now = new Date().toISOString();
    db.prepare(
      "UPDATE analysis_jobs SET status = 'completed', completed_at = ? WHERE id = ?"
    ).run(now, id);
  }

  fail(id: string, errorMessage: string): void {
    const db = getDatabase();
    const now = new Date().toISOString();
    db.prepare(
      "UPDATE analysis_jobs SET status = 'failed', error_message = ?, completed_at = ? WHERE id = ?"
    ).run(errorMessage, now, id);
  }
}
