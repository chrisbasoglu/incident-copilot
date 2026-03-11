import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createApp } from '../../src/server.js';
import { initDatabase, closeDatabase, IncidentRepository } from '@incident-copilot/shared';
import type { Server } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DB = path.join(import.meta.dirname, '../../data/test-api-list.db');
let server: Server;
let baseUrl: string;

beforeAll(async () => {
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
  initDatabase(TEST_DB);
  const repo = new IncidentRepository();
  repo.create({ title: 'Incident A', description: 'First' });
  repo.create({ title: 'Incident B', description: 'Second' });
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

describe('GET /api/incidents', () => {
  it('returns incidents sorted by created_at DESC', async () => {
    const res = await fetch(`${baseUrl}/api/incidents`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.incidents).toHaveLength(2);
    expect(body.incidents[0].title).toBe('Incident B');
    expect(body.incidents[1].title).toBe('Incident A');
  });

  it('returns summary shape without description', async () => {
    const res = await fetch(`${baseUrl}/api/incidents`);
    const body = await res.json();
    const incident = body.incidents[0];
    expect(incident.id).toBeDefined();
    expect(incident.title).toBeDefined();
    expect(incident.status).toBeDefined();
    expect(incident.createdAt).toBeDefined();
    // Summary should not include description
    expect(incident.description).toBeUndefined();
  });
});
