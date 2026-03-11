import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from './database.js';
import type {
  Incident,
  IncidentSummary,
  IncidentStatus,
  Severity,
  CreateIncidentDTO,
} from '../types/index.js';

interface IncidentRow {
  id: string;
  title: string;
  description: string;
  status: string;
  severity: string | null;
  created_at: string;
  updated_at: string;
}

function rowToIncident(row: IncidentRow): Incident {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status as IncidentStatus,
    severity: (row.severity as Severity) ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToSummary(row: IncidentRow): IncidentSummary {
  return {
    id: row.id,
    title: row.title,
    status: row.status as IncidentStatus,
    severity: (row.severity as Severity) ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class IncidentRepository {
  create(dto: CreateIncidentDTO): Incident {
    const db = getDatabase();
    const id = uuidv4();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO incidents (id, title, description, status, severity, created_at, updated_at)
       VALUES (?, ?, ?, 'open', NULL, ?, ?)`
    ).run(id, dto.title, dto.description, now, now);
    return this.getById(id)!;
  }

  getById(id: string): Incident | null {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM incidents WHERE id = ?').get(id) as
      | IncidentRow
      | undefined;
    return row ? rowToIncident(row) : null;
  }

  list(): IncidentSummary[] {
    const db = getDatabase();
    const rows = db
      .prepare('SELECT * FROM incidents ORDER BY created_at DESC')
      .all() as IncidentRow[];
    return rows.map(rowToSummary);
  }

  updateStatus(id: string, status: IncidentStatus): void {
    const db = getDatabase();
    const now = new Date().toISOString();
    db.prepare('UPDATE incidents SET status = ?, updated_at = ? WHERE id = ?').run(
      status,
      now,
      id
    );
  }

  updateSeverity(id: string, severity: Severity): void {
    const db = getDatabase();
    const now = new Date().toISOString();
    db.prepare('UPDATE incidents SET severity = ?, updated_at = ? WHERE id = ?').run(
      severity,
      now,
      id
    );
  }
}
