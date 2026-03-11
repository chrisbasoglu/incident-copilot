import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startServer } from '../../packages/api/src/server.js';
import {
  initDatabase,
  closeDatabase,
  MockAnalysisAdapter,
} from '@incident-copilot/shared';
import { processNextJob } from '../../packages/worker/src/processor.js';
import type { Server } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DB = path.join(import.meta.dirname, '../../data/test-e2e.db');
let server: Server;
let baseUrl: string;

beforeAll(async () => {
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
  process.env.SEED = '0';
  initDatabase(TEST_DB);
  const { createApp } = await import('../../packages/api/src/server.js');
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

describe('E2E: Full incident workflow', () => {
  let incidentId: string;

  it('Step 1: Create an incident', async () => {
    const res = await fetch(`${baseUrl}/api/incidents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'E2E Test: Production outage',
        description: 'Complete system failure requiring investigation',
      }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    incidentId = body.id;
    expect(incidentId).toBeDefined();
    expect(body.status).toBe('open');
  });

  it('Step 2: Submit logs to trigger analysis', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${incidentId}/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: `2024-01-15T10:00:00Z ERROR [app] OutOfMemoryError: Java heap space
2024-01-15T10:00:01Z FATAL [app] Service crashed - initiating restart
2024-01-15T10:00:05Z INFO  [supervisor] Service restart attempt 1/3`,
        sourceType: 'paste',
      }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.log.content).toContain('OutOfMemoryError');
    expect(body.analysisJob.status).toBe('queued');
  });

  it('Step 3: Verify incident is in analyzing state', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${incidentId}`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('analyzing');
    expect(body.logs).toHaveLength(1);
    expect(body.analysisJobs).toHaveLength(1);
    expect(body.analysisJobs[0].status).toBe('queued');
  });

  it('Step 4: Process job (simulating worker)', async () => {
    const adapter = new MockAnalysisAdapter();
    const processed = await processNextJob(adapter);
    expect(processed).toBe(true);
  });

  it('Step 5: Verify analysis results are available', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${incidentId}`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('resolved');
    expect(body.severity).toBeDefined();
    expect(body.analysisResult).not.toBeNull();
    expect(body.analysisResult.summary).toBeDefined();
    expect(body.analysisResult.rootCause).toBeDefined();
    expect(body.analysisResult.severity).toMatch(/^(low|medium|high|critical)$/);
    expect(body.analysisResult.remediationActions.length).toBeGreaterThanOrEqual(1);
  });

  it('Step 6: Verify incident appears in list', async () => {
    const res = await fetch(`${baseUrl}/api/incidents`);
    expect(res.status).toBe(200);
    const body = await res.json();
    const found = body.incidents.find(
      (i: { id: string }) => i.id === incidentId
    );
    expect(found).toBeDefined();
    expect(found.title).toBe('E2E Test: Production outage');
    expect(found.status).toBe('resolved');
  });

  it('Step 7: Verify jobs endpoint shows completed job', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${incidentId}/jobs`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.jobs).toHaveLength(1);
    expect(body.jobs[0].status).toBe('completed');
    expect(body.jobs[0].completedAt).toBeDefined();
  });

  it('Step 8: Change incident status back to open', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${incidentId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'open' }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('open');
    // Analysis result should still be present
    expect(body.analysisResult).not.toBeNull();
  });
});
