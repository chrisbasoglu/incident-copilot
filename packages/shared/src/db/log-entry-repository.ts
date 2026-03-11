import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from './database.js';
import type { LogEntry, CreateLogEntryDTO, SourceType } from '../types/index.js';

interface LogEntryRow {
  id: string;
  incident_id: string;
  content: string;
  source_type: string;
  file_name: string | null;
  created_at: string;
}

function rowToLogEntry(row: LogEntryRow): LogEntry {
  return {
    id: row.id,
    incidentId: row.incident_id,
    content: row.content,
    sourceType: row.source_type as SourceType,
    fileName: row.file_name,
    createdAt: row.created_at,
  };
}

export class LogEntryRepository {
  create(dto: CreateLogEntryDTO): LogEntry {
    const db = getDatabase();
    const id = uuidv4();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO log_entries (id, incident_id, content, source_type, file_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, dto.incidentId, dto.content, dto.sourceType, dto.fileName ?? null, now);
    return this.getById(id)!;
  }

  getById(id: string): LogEntry | null {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM log_entries WHERE id = ?').get(id) as
      | LogEntryRow
      | undefined;
    return row ? rowToLogEntry(row) : null;
  }

  getByIncidentId(incidentId: string): LogEntry[] {
    const db = getDatabase();
    const rows = db
      .prepare('SELECT * FROM log_entries WHERE incident_id = ? ORDER BY created_at ASC')
      .all(incidentId) as LogEntryRow[];
    return rows.map(rowToLogEntry);
  }
}
