import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import {
  initDatabase,
  seedDatabase,
  createLogger,
  type ErrorResponse,
} from '@incident-copilot/shared';
import { healthRouter } from './routes/health.js';
import { incidentsRouter } from './routes/incidents.js';
import { logsRouter } from './routes/logs.js';
import { jobsRouter } from './routes/jobs.js';

const logger = createLogger('api');

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '6mb' }));

  // Correlation ID middleware
  app.use((req, res, next) => {
    const correlationId = (req.headers['x-correlation-id'] as string) ?? uuidv4();
    req.headers['x-correlation-id'] = correlationId;
    res.setHeader('X-Correlation-ID', correlationId);
    next();
  });

  // Routes
  app.use('/api', healthRouter);
  app.use('/api', incidentsRouter);
  app.use('/api', logsRouter);
  app.use('/api', jobsRouter);

  // Global error handler
  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      logger.error({ err }, 'Unhandled error');
      const response: ErrorResponse = {
        error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
      };
      res.status(500).json(response);
    }
  );

  return app;
}

export function startServer(port?: number) {
  const resolvedPort = port ?? Number(process.env.PORT ?? '3001');
  initDatabase();
  if (process.env.SEED !== '0') {
    seedDatabase();
    logger.info('Demo data seeded');
  }
  const app = createApp();
  const server = app.listen(resolvedPort, () => {
    logger.info(`API server listening on port ${resolvedPort}`);
  });
  return server;
}

// Start when run directly (not imported by tests)
const isDirectRun = process.argv[1]?.includes('server');
if (isDirectRun) {
  startServer();
}
