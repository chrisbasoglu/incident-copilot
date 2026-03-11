import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createApp } from '../../src/server.js';
import { initDatabase, closeDatabase, IncidentRepository, LogEntryRepository, AnalysisJobRepository } from '@incident-copilot/shared';
import type { Server } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DB = path.join(import.meta.dirname, '../../data/test-api-jobs.db');
let server: Server;
let baseUrl: string;
let testIncidentId: string;

beforeAll(async () => {
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
  initDatabase(TEST_DB);
  const repo = new IncidentRepository();
  testIncidentId = repo.create({ title: 'Job test', description: 'For jobs' }).id;
  const logRepo = new LogEntryRepository();
  logRepo.create({ incidentId: testIncidentId, content: 'test log', sourceType: 'paste' });
  const jobRepo = new AnalysisJobRepository();
  jobRepo.create(testIncidentId);
  jobRepo.create(testIncidentId);
  const app = createApp();
  server = await new Promise<Server>((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  baseUrl = `http://localhost:${port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  closeDatabase();
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
});

describe('GET /api/incidents/:id/jobs', () => {
  it('returns jobs for incident', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${testIncidentId}/jobs`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.jobs).toHaveLength(2);
    expect(body.jobs[0].status).toBe('queued');
  });

  it('returns 404 for non-existent incident', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/nonexistent/jobs`);
    expect(res.status).toBe(404);
  });

  it('returns empty array for incident with no jobs', async () => {
    const repo = new IncidentRepository();
    const noJobsIncident = repo.create({ title: 'No jobs', description: 'No jobs here' });
    const res = await fetch(`${baseUrl}/api/incidents/${noJobsIncident.id}/jobs`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.jobs).toHaveLength(0);
  });
});
