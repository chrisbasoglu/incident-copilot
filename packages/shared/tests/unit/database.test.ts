import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDatabase, getDatabase, closeDatabase } from '../../src/db/database.js';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DB_PATH = path.join(import.meta.dirname, '../../data/test-database.db');

describe('Database Initialization', () => {
  beforeEach(() => {
    if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
  });

  afterEach(() => {
    closeDatabase();
    if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
  });

  it('creates all 4 tables', () => {
    initDatabase(TEST_DB_PATH);
    const db = getDatabase();
    const tables = db.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    ).all() as Array<{ name: string }>;
    const tableNames = tables.map((t) => t.name);
    expect(tableNames).toContain('incidents');
    expect(tableNames).toContain('log_entries');
    expect(tableNames).toContain('analysis_jobs');
    expect(tableNames).toContain('analysis_results');
  });

  it('creates indexes', () => {
    initDatabase(TEST_DB_PATH);
    const db = getDatabase();
    const indexes = db.prepare(
      "SELECT name FROM sqlite_master WHERE type='index' AND name LIKE 'idx_%'"
    ).all() as Array<{ name: string }>;
    const indexNames = indexes.map((i) => i.name);
    expect(indexNames).toContain('idx_log_entries_incident');
    expect(indexNames).toContain('idx_analysis_jobs_incident');
    expect(indexNames).toContain('idx_analysis_jobs_status');
    expect(indexNames).toContain('idx_analysis_results_incident');
  });

  it('is idempotent (re-init does not error)', () => {
    initDatabase(TEST_DB_PATH);
    expect(() => initDatabase(TEST_DB_PATH)).not.toThrow();
  });
});
