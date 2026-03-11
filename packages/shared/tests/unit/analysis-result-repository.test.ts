import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDatabase, closeDatabase } from '../../src/db/database.js';
import { IncidentRepository } from '../../src/db/incident-repository.js';
import { AnalysisJobRepository } from '../../src/db/analysis-job-repository.js';
import { AnalysisResultRepository } from '../../src/db/analysis-result-repository.js';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DB = path.join(import.meta.dirname, '../../data/test-result-repo.db');

describe('AnalysisResultRepository', () => {
  let incidentId: string;
  let jobId: string;

  beforeEach(() => {
    if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
    initDatabase(TEST_DB);
    const incidentRepo = new IncidentRepository();
    incidentId = incidentRepo.create({ title: 'Test', description: 'Desc' }).id;
    const jobRepo = new AnalysisJobRepository();
    jobId = jobRepo.create(incidentId).id;
  });

  afterEach(() => {
    closeDatabase();
    if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
  });

  it('creates an analysis result', () => {
    const repo = new AnalysisResultRepository();
    const result = repo.create({
      incidentId,
      jobId,
      summary: 'The server ran out of memory',
      rootCause: 'Memory leak in connection pool',
      severity: 'high',
      remediationActions: ['Restart service', 'Increase memory limit'],
    });
    expect(result.id).toBeDefined();
    expect(result.summary).toBe('The server ran out of memory');
    expect(result.rootCause).toBe('Memory leak in connection pool');
    expect(result.severity).toBe('high');
    expect(result.remediationActions).toEqual(['Restart service', 'Increase memory limit']);
  });

  it('getByIncidentId returns latest result', () => {
    const repo = new AnalysisResultRepository();
    repo.create({
      incidentId,
      jobId,
      summary: 'Summary 1',
      rootCause: 'Cause 1',
      severity: 'low',
      remediationActions: ['Action 1'],
    });
    const result = repo.getByIncidentId(incidentId);
    expect(result).not.toBeNull();
    expect(result!.summary).toBe('Summary 1');
  });

  it('getByIncidentId returns null when none exists', () => {
    const repo = new AnalysisResultRepository();
    const result = repo.getByIncidentId('nonexistent');
    expect(result).toBeNull();
  });
});
