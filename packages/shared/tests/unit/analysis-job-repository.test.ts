import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDatabase, closeDatabase } from '../../src/db/database.js';
import { IncidentRepository } from '../../src/db/incident-repository.js';
import { AnalysisJobRepository } from '../../src/db/analysis-job-repository.js';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DB = path.join(import.meta.dirname, '../../data/test-job-repo.db');

describe('AnalysisJobRepository', () => {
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

  it('creates a job with status queued', () => {
    const repo = new AnalysisJobRepository();
    const job = repo.create(incidentId);
    expect(job.id).toBeDefined();
    expect(job.status).toBe('queued');
    expect(job.incidentId).toBe(incidentId);
  });

  it('getByIncidentId returns jobs for incident', () => {
    const repo = new AnalysisJobRepository();
    repo.create(incidentId);
    repo.create(incidentId);
    const jobs = repo.getByIncidentId(incidentId);
    expect(jobs).toHaveLength(2);
  });

  it('claimNextJob transitions queued to processing', () => {
    const repo = new AnalysisJobRepository();
    repo.create(incidentId);
    const claimed = repo.claimNextJob();
    expect(claimed).not.toBeNull();
    expect(claimed!.status).toBe('processing');
    expect(claimed!.startedAt).toBeDefined();
  });

  it('claimNextJob returns null when no queued jobs', () => {
    const repo = new AnalysisJobRepository();
    const claimed = repo.claimNextJob();
    expect(claimed).toBeNull();
  });

  it('updateStatus changes job status', () => {
    const repo = new AnalysisJobRepository();
    const job = repo.create(incidentId);
    repo.claimNextJob();
    repo.complete(job.id);
    const jobs = repo.getByIncidentId(incidentId);
    expect(jobs[0].status).toBe('completed');
    expect(jobs[0].completedAt).toBeDefined();
  });
});
