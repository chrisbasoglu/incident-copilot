import {
  AnalysisJobRepository,
  AnalysisResultRepository,
  IncidentRepository,
  LogEntryRepository,
  type AnalysisAdapter,
  createLogger,
} from '@incident-copilot/shared';

const logger = createLogger('worker');

export async function processNextJob(adapter: AnalysisAdapter): Promise<boolean> {
  const jobRepo = new AnalysisJobRepository();
  const job = jobRepo.claimNextJob();

  if (!job) return false;

  logger.info({ jobId: job.id, incidentId: job.incidentId }, 'Processing job');

  try {
    const incidentRepo = new IncidentRepository();
    const logRepo = new LogEntryRepository();
    const resultRepo = new AnalysisResultRepository();

    const incident = incidentRepo.getById(job.incidentId);
    if (!incident) {
      jobRepo.fail(job.id, 'Incident not found');
      return true;
    }

    const logs = logRepo.getByIncidentId(job.incidentId);
    const logContent = logs.map((l) => l.content).join('\n---\n');

    const output = await adapter.analyze({
      incidentTitle: incident.title,
      incidentDescription: incident.description,
      logContent,
    });

    resultRepo.create({
      incidentId: job.incidentId,
      jobId: job.id,
      summary: output.summary,
      rootCause: output.rootCause,
      severity: output.severity,
      remediationActions: output.remediationActions,
    });

    incidentRepo.updateSeverity(job.incidentId, output.severity);
    incidentRepo.updateStatus(job.incidentId, 'resolved');
    jobRepo.complete(job.id);

    logger.info({ jobId: job.id }, 'Job completed');
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    logger.error({ jobId: job.id, error: message }, 'Job failed');
    jobRepo.fail(job.id, message);
    return true;
  }
}
