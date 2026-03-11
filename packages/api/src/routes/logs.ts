import { Router } from 'express';
import {
  IncidentRepository,
  LogEntryRepository,
  AnalysisJobRepository,
  validateLogContent,
  isValidSourceType,
  type ErrorResponse,
} from '@incident-copilot/shared';

export const logsRouter = Router();
const incidentRepo = new IncidentRepository();
const logRepo = new LogEntryRepository();
const jobRepo = new AnalysisJobRepository();

// POST /api/incidents/:id/logs
logsRouter.post('/incidents/:id/logs', (req, res) => {
  const incident = incidentRepo.getById(req.params.id);
  if (!incident) {
    const err: ErrorResponse = { error: { code: 'NOT_FOUND', message: 'Incident not found' } };
    res.status(404).json(err);
    return;
  }

  const { content, sourceType, fileName } = req.body ?? {};

  const contentCheck = validateLogContent(content ?? '');
  if (!contentCheck.valid) {
    const err: ErrorResponse = { error: { code: 'VALIDATION_ERROR', message: contentCheck.message! } };
    res.status(400).json(err);
    return;
  }

  if (!isValidSourceType(sourceType)) {
    const err: ErrorResponse = { error: { code: 'VALIDATION_ERROR', message: 'sourceType must be "paste" or "upload"' } };
    res.status(400).json(err);
    return;
  }

  const log = logRepo.create({
    incidentId: incident.id,
    content,
    sourceType,
    fileName: fileName ?? null,
  });
  const analysisJob = jobRepo.create(incident.id);
  incidentRepo.updateStatus(incident.id, 'analyzing');

  res.status(201).json({ log, analysisJob });
});
