import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db/database.js';
import { IncidentRepository } from '../db/incident-repository.js';
import { LogEntryRepository } from '../db/log-entry-repository.js';
import { AnalysisJobRepository } from '../db/analysis-job-repository.js';
import { AnalysisResultRepository } from '../db/analysis-result-repository.js';
import { SEED_INCIDENTS } from './demo-data.js';

export function seedDatabase(): void {
  const db = getDatabase();
  const incidentRepo = new IncidentRepository();
  const logRepo = new LogEntryRepository();
  const jobRepo = new AnalysisJobRepository();
  const resultRepo = new AnalysisResultRepository();

  for (const seed of SEED_INCIDENTS) {
    // Skip if already seeded (idempotent)
    const existing = incidentRepo.getById(seed.id);
    if (existing) continue;

    // Insert incident with fixed ID
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO incidents (id, title, description, status, severity, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(seed.id, seed.title, seed.description, seed.status, seed.severity, now, now);

    // Insert logs
    for (const log of seed.logs) {
      logRepo.create({
        incidentId: seed.id,
        content: log.content,
        sourceType: log.sourceType,
        fileName: log.fileName ?? null,
      });
    }

    // Insert job if specified
    if (seed.job) {
      const jobId = uuidv4();
      db.prepare(
        `INSERT INTO analysis_jobs (id, incident_id, status, created_at, started_at, completed_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        jobId,
        seed.id,
        seed.job.status,
        now,
        seed.job.status !== 'queued' ? now : null,
        seed.job.status === 'completed' ? now : null
      );

      // Insert analysis result if specified
      if (seed.analysis) {
        resultRepo.create({
          incidentId: seed.id,
          jobId,
          summary: seed.analysis.summary,
          rootCause: seed.analysis.rootCause,
          severity: seed.analysis.severity,
          remediationActions: seed.analysis.remediationActions,
        });
      }
    }
  }
}
