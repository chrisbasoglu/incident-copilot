import { Router } from 'express';
import {
  IncidentRepository,
  AnalysisJobRepository,
  type ErrorResponse,
} from '@incident-copilot/shared';

export const jobsRouter = Router();
const incidentRepo = new IncidentRepository();
const jobRepo = new AnalysisJobRepository();

// GET /api/incidents/:id/jobs
jobsRouter.get('/incidents/:id/jobs', (req, res) => {
  const incident = incidentRepo.getById(req.params.id);
  if (!incident) {
    const err: ErrorResponse = { error: { code: 'NOT_FOUND', message: 'Incident not found' } };
    res.status(404).json(err);
    return;
  }
  const jobs = jobRepo.getByIncidentId(incident.id);
  res.json({ jobs });
});
