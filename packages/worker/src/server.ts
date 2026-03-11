import {
  initDatabase,
  MockAnalysisAdapter,
  createLogger,
} from '@incident-copilot/shared';
import { processNextJob } from './processor.js';

const logger = createLogger('worker');
const DB_PATH = process.env.DB_PATH || './data/incident-copilot.db';
const POLL_INTERVAL = parseInt(process.env.POLL_INTERVAL || '2000', 10);

initDatabase(DB_PATH);
logger.info({ dbPath: DB_PATH, pollInterval: POLL_INTERVAL }, 'Worker started');

const adapter = new MockAnalysisAdapter();
let running = true;

process.on('SIGINT', () => {
  logger.info('Shutting down worker');
  running = false;
});

process.on('SIGTERM', () => {
  logger.info('Shutting down worker');
  running = false;
});

async function poll() {
  while (running) {
    try {
      const processed = await processNextJob(adapter);
      if (!processed) {
        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL));
      }
    } catch (err) {
      logger.error({ error: err }, 'Poll error');
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL));
    }
  }
}

poll();
