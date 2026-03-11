import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDatabase, closeDatabase } from '../../src/db/database.js';
import { IncidentRepository } from '../../src/db/incident-repository.js';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DB_PATH = path.join(import.meta.dirname, '../../data/test-incident-repo.db');

describe('IncidentRepository', () => {
  let repo: IncidentRepository;

  beforeEach(() => {
    if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
    initDatabase(TEST_DB_PATH);
    repo = new IncidentRepository();
  });

  afterEach(() => {
    closeDatabase();
    if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
  });

  it('creates an incident with id and timestamps', () => {
    const incident = repo.create({
      title: 'Test incident',
      description: 'A test description',
    });
    expect(incident.id).toBeDefined();
    expect(incident.title).toBe('Test incident');
    expect(incident.description).toBe('A test description');
    expect(incident.status).toBe('open');
    expect(incident.severity).toBeNull();
    expect(incident.createdAt).toBeDefined();
    expect(incident.updatedAt).toBeDefined();
  });

  it('getById returns incident when found', () => {
    const created = repo.create({ title: 'Find me', description: 'Desc' });
    const found = repo.getById(created.id);
    expect(found).not.toBeNull();
    expect(found!.title).toBe('Find me');
  });

  it('getById returns null when not found', () => {
    const found = repo.getById('non-existent-id');
    expect(found).toBeNull();
  });

  it('list returns incidents ordered by created_at DESC', () => {
    repo.create({ title: 'First', description: 'Desc 1' });
    repo.create({ title: 'Second', description: 'Desc 2' });
    repo.create({ title: 'Third', description: 'Desc 3' });
    const list = repo.list();
    expect(list).toHaveLength(3);
    expect(list[0].title).toBe('Third');
    expect(list[2].title).toBe('First');
  });

  it('updateStatus changes the status', () => {
    const incident = repo.create({ title: 'Status test', description: 'D' });
    repo.updateStatus(incident.id, 'analyzing');
    const updated = repo.getById(incident.id);
    expect(updated!.status).toBe('analyzing');
  });

  it('updateSeverity changes the severity', () => {
    const incident = repo.create({ title: 'Severity test', description: 'D' });
    repo.updateSeverity(incident.id, 'high');
    const updated = repo.getById(incident.id);
    expect(updated!.severity).toBe('high');
  });
});
