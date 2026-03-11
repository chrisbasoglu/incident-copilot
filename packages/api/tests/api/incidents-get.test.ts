import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createApp } from '../../src/server.js';
import { initDatabase, closeDatabase, IncidentRepository } from '@incident-copilot/shared';
import type { Server } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DB = path.join(import.meta.dirname, '../../data/test-api-get.db');
let server: Server;
let baseUrl: string;
let testIncidentId: string;

beforeAll(async () => {
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
  initDatabase(TEST_DB);
  const repo = new IncidentRepository();
  const incident = repo.create({ title: 'Existing', description: 'Already here' });
  testIncidentId = incident.id;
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

describe('GET /api/incidents/:id', () => {
  it('returns existing incident (200)', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/${testIncidentId}`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.id).toBe(testIncidentId);
    expect(body.title).toBe('Existing');
    expect(body.description).toBe('Already here');
    expect(body.status).toBe('open');
  });

  it('returns 404 for non-existent ID', async () => {
    const res = await fetch(`${baseUrl}/api/incidents/non-existent`);
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe('NOT_FOUND');
  });
});
