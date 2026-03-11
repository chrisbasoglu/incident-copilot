import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createApp } from '../../src/server.js';
import { initDatabase, closeDatabase, IncidentRepository } from '@incident-copilot/shared';
import type { Server } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DB = path.join(import.meta.dirname, '../../data/test-api-logs.db');
let server: Server;
let baseUrl: string;
let testIncidentId: string;

beforeAll(async () => {
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
  initDatabase(TEST_DB);
  const repo = new IncidentRepository();
  testIncidentId = repo.create({ title: 'Log test', description: 'For logs' }).id;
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

describe('POST /api/incidents/:id/logs', () => {
  it('creates log and queued job for paste (201)', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${testIncidentId}/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'ERROR: OOM killed', sourceType: 'paste' }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.log.content).toBe('ERROR: OOM killed');
    expect(body.log.sourceType).toBe('paste');
    expect(body.analysisJob.status).toBe('queued');
  });

  it('creates log for upload with fileName (201)', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${testIncidentId}/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: 'log line 1\nlog line 2',
        sourceType: 'upload',
        fileName: 'server.log',
      }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.log.fileName).toBe('server.log');
  });

  it('rejects empty content (400)', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${testIncidentId}/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: '', sourceType: 'paste' }),
    });
    expect(res.status).toBe(400);
  });

  it('rejects whitespace-only content (400)', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${testIncidentId}/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: '   \n  ', sourceType: 'paste' }),
    });
    expect(res.status).toBe(400);
  });

  it('returns 404 for non-existent incident', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/no-such-id/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'some log', sourceType: 'paste' }),
    });
    expect(res.status).toBe(404);
  });
});
