import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

let db: DatabaseSync | null = null;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS incidents (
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

CREATE TABLE IF NOT EXISTS log_entries (
  id TEXT PRIMARY KEY,
  incident_id TEXT NOT NULL REFERENCES incidents(id),
  content TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK(source_type IN ('paste', 'upload')),
  file_name TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analysis_jobs (
  id TEXT PRIMARY KEY,
  incident_id TEXT NOT NULL REFERENCES incidents(id),
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK(status IN ('queued', 'processing', 'completed', 'failed')),
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  started_at TEXT,
  completed_at TEXT
);

CREATE TABLE IF NOT EXISTS analysis_results (
  id TEXT PRIMARY KEY,
  incident_id TEXT NOT NULL REFERENCES incidents(id),
  job_id TEXT NOT NULL REFERENCES analysis_jobs(id),
  summary TEXT NOT NULL,
  root_cause TEXT NOT NULL,
  severity TEXT NOT NULL
    CHECK(severity IN ('low', 'medium', 'high', 'critical')),
  remediation_actions TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_log_entries_incident ON log_entries(incident_id);
CREATE INDEX IF NOT EXISTS idx_analysis_jobs_incident ON analysis_jobs(incident_id);
CREATE INDEX IF NOT EXISTS idx_analysis_jobs_status ON analysis_jobs(status);
CREATE INDEX IF NOT EXISTS idx_analysis_results_incident ON analysis_results(incident_id);
`;

export function initDatabase(dbPath?: string): void {
  const resolvedPath = dbPath ?? process.env.DB_PATH ?? 'data/incident-copilot.db';
  const dir = path.dirname(resolvedPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  db = new DatabaseSync(resolvedPath);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(SCHEMA);
}

export function getDatabase(): DatabaseSync {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}
