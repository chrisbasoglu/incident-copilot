import { Router } from 'express';
import {
  IncidentRepository,
  LogEntryRepository,
  AnalysisJobRepository,
  AnalysisResultRepository,
  isValidIncidentStatus,
  validateTitle,
  validateDescription,
  type ErrorResponse,
  type IncidentDetail,
} from '@incident-copilot/shared';

export const incidentsRouter = Router();
const repo = new IncidentRepository();
const logRepo = new LogEntryRepository();
const jobRepo = new AnalysisJobRepository();
const resultRepo = new AnalysisResultRepository();

// POST /api/incidents
incidentsRouter.post('/incidents', (req, res) => {
  const { title, description } = req.body ?? {};

  const titleCheck = validateTitle(title ?? '');
  if (!titleCheck.valid) {
    const err: ErrorResponse = { error: { code: 'VALIDATION_ERROR', message: titleCheck.message! } };
    res.status(400).json(err);
    return;
  }

  const descCheck = validateDescription(description ?? '');
  if (!descCheck.valid) {
    const err: ErrorResponse = { error: { code: 'VALIDATION_ERROR', message: descCheck.message! } };
    res.status(400).json(err);
    return;
  }

  const incident = repo.create({ title, description });
  res.status(201).json(incident);
});

// GET /api/incidents/:id
incidentsRouter.get('/incidents/:id', (req, res) => {
  const incident = repo.getById(req.params.id);
  if (!incident) {
    const err: ErrorResponse = { error: { code: 'NOT_FOUND', message: 'Incident not found' } };
    res.status(404).json(err);
    return;
  }
  const detail: IncidentDetail = {
    ...incident,
    logs: logRepo.getByIncidentId(incident.id),
    analysisJobs: jobRepo.getByIncidentId(incident.id),
    analysisResult: resultRepo.getByIncidentId(incident.id),
  };
  res.json(detail);
});

// GET /api/incidents
incidentsRouter.get('/incidents', (_req, res) => {
  const incidents = repo.list();
  const summaries = incidents.map(({ description: _desc, ...summary }) => summary);
  res.json({ incidents: summaries });
});

// PATCH /api/incidents/:id/status
incidentsRouter.patch('/incidents/:id/status', (req, res) => {
  const incident = repo.getById(req.params.id);
  if (!incident) {
    const err: ErrorResponse = { error: { code: 'NOT_FOUND', message: 'Incident not found' } };
    res.status(404).json(err);
    return;
  }

  const { status } = req.body ?? {};
  if (!isValidIncidentStatus(status)) {
    const err: ErrorResponse = {
      error: { code: 'VALIDATION_ERROR', message: 'status must be "open", "analyzing", or "resolved"' },
    };
    res.status(400).json(err);
    return;
  }

  repo.updateStatus(incident.id, status);
  const updated = repo.getById(incident.id)!;
  const detail: IncidentDetail = {
    ...updated,
    logs: logRepo.getByIncidentId(updated.id),
    analysisJobs: jobRepo.getByIncidentId(updated.id),
    analysisResult: resultRepo.getByIncidentId(updated.id),
  };
  res.json(detail);
});
