import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDatabase, closeDatabase } from '../../src/db/database.js';
import { IncidentRepository } from '../../src/db/incident-repository.js';
import { LogEntryRepository } from '../../src/db/log-entry-repository.js';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DB = path.join(import.meta.dirname, '../../data/test-log-repo.db');

describe('LogEntryRepository', () => {
  let incidentId: string;

  beforeEach(() => {
    if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
    initDatabase(TEST_DB);
    const incidentRepo = new IncidentRepository();
    incidentId = incidentRepo.create({ title: 'Test', description: 'Desc' }).id;
  });

  afterEach(() => {
    closeDatabase();
    if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
  });

  it('creates a log entry with id and timestamp', () => {
    const repo = new LogEntryRepository();
    const entry = repo.create({
      incidentId,
      content: 'ERROR: something failed',
      sourceType: 'paste',
    });
    expect(entry.id).toBeDefined();
    expect(entry.incidentId).toBe(incidentId);
    expect(entry.content).toBe('ERROR: something failed');
    expect(entry.sourceType).toBe('paste');
    expect(entry.createdAt).toBeDefined();
  });

  it('getByIncidentId returns logs for incident', () => {
    const repo = new LogEntryRepository();
    repo.create({ incidentId, content: 'Log 1', sourceType: 'paste' });
    repo.create({ incidentId, content: 'Log 2', sourceType: 'upload', fileName: 'app.log' });
    const logs = repo.getByIncidentId(incidentId);
    expect(logs).toHaveLength(2);
  });

  it('getByIncidentId returns empty for unknown incident', () => {
    const repo = new LogEntryRepository();
    const logs = repo.getByIncidentId('unknown');
    expect(logs).toHaveLength(0);
  });
});
