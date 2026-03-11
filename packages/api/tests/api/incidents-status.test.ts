import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createApp } from '../../src/server.js';
import { initDatabase, closeDatabase, IncidentRepository } from '@incident-copilot/shared';
import type { Server } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DB = path.join(import.meta.dirname, '../../data/test-api-status.db');
let server: Server;
let baseUrl: string;
let testIncidentId: string;

beforeAll(async () => {
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
  initDatabase(TEST_DB);
  const repo = new IncidentRepository();
  testIncidentId = repo.create({ title: 'Status test', description: 'For status changes' }).id;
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

describe('PATCH /api/incidents/:id/status', () => {
  it('updates status and returns updated incident detail (200)', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${testIncidentId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'resolved' }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('resolved');
    expect(body.id).toBe(testIncidentId);
    expect(body.logs).toBeDefined();
    expect(body.analysisJobs).toBeDefined();
  });

  it('allows free transitions (resolved back to open)', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${testIncidentId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'open' }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('open');
  });

  it('rejects invalid status value (400)', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${testIncidentId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'invalid' }),
    });
    expect(res.status).toBe(400);
  });

  it('returns 404 for non-existent incident', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/nonexistent/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'resolved' }),
    });
    expect(res.status).toBe(404);
  });
});
