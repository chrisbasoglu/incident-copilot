import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDatabase, closeDatabase } from '../../src/db/database.js';
import { IncidentRepository } from '../../src/db/incident-repository.js';
import { LogEntryRepository } from '../../src/db/log-entry-repository.js';
import { AnalysisJobRepository } from '../../src/db/analysis-job-repository.js';
import { AnalysisResultRepository } from '../../src/db/analysis-result-repository.js';
import { seedDatabase } from '../../src/seed/index.js';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DB = path.join(import.meta.dirname, '../../data/test-seed.db');

describe('seedDatabase', () => {
  beforeEach(() => {
    if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
    initDatabase(TEST_DB);
  });

  afterEach(() => {
    closeDatabase();
    if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
  });

  it('creates exactly 3 incidents with fixed UUIDs', () => {
    seedDatabase();
    const repo = new IncidentRepository();
    const incidents = repo.list();
    expect(incidents).toHaveLength(3);
    const ids = incidents.map((i) => i.id).sort();
    expect(ids).toContain('00000000-0000-0000-0000-000000000001');
    expect(ids).toContain('00000000-0000-0000-0000-000000000002');
    expect(ids).toContain('00000000-0000-0000-0000-000000000003');
  });

  it('sets correct states: resolved, analyzing, open', () => {
    seedDatabase();
    const repo = new IncidentRepository();
    expect(repo.getById('00000000-0000-0000-0000-000000000001')!.status).toBe('resolved');
    expect(repo.getById('00000000-0000-0000-0000-000000000002')!.status).toBe('analyzing');
    expect(repo.getById('00000000-0000-0000-0000-000000000003')!.status).toBe('open');
  });

  it('resolved incident has analysis result with all fields', () => {
    seedDatabase();
    const resultRepo = new AnalysisResultRepository();
    const result = resultRepo.getByIncidentId('00000000-0000-0000-0000-000000000001');
    expect(result).not.toBeNull();
    expect(result!.summary).toBeDefined();
    expect(result!.rootCause).toBeDefined();
    expect(result!.severity).toBe('critical');
    expect(result!.remediationActions.length).toBeGreaterThanOrEqual(1);
  });

  it('is idempotent (running twice does not duplicate)', () => {
    seedDatabase();
    seedDatabase();
    const repo = new IncidentRepository();
    expect(repo.list()).toHaveLength(3);
  });
});
