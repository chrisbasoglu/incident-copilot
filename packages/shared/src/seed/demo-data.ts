import type { Severity, SourceType, JobStatus } from '../types/index.js';

export interface SeedIncident {
  id: string;
  title: string;
  description: string;
  status: 'open' | 'analyzing' | 'resolved';
  severity: Severity | null;
  logs: { content: string; sourceType: SourceType; fileName?: string }[];
  job?: { status: JobStatus };
  analysis?: {
    summary: string;
    rootCause: string;
    severity: Severity;
    remediationActions: string[];
  };
}

export const SEED_INCIDENTS: SeedIncident[] = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    title: 'Production API gateway 502 errors',
    description:
      'Multiple 502 Bad Gateway errors reported on the production API gateway starting at 02:15 UTC. Customer-facing endpoints returning intermittent failures.',
    status: 'resolved',
    severity: 'critical',
    logs: [
      {
        content: `2024-01-15T02:15:33Z ERROR [api-gateway] upstream connect error or disconnect/reset before headers. reset reason: connection termination
2024-01-15T02:15:34Z ERROR [api-gateway] 502 Bad Gateway - POST /api/v2/orders - upstream timeout
2024-01-15T02:15:35Z WARN  [health-check] backend-service-3 health check failed (3/3 attempts)
2024-01-15T02:15:36Z ERROR [api-gateway] no healthy upstream hosts
2024-01-15T02:16:01Z INFO  [auto-scaler] scaling event triggered: backend-service-3 instances 2 -> 4
2024-01-15T02:18:45Z INFO  [health-check] backend-service-3 health check passed`,
        sourceType: 'paste',
      },
    ],
    job: { status: 'completed' },
    analysis: {
      summary:
        'Production API gateway experienced cascading 502 errors due to backend service health check failures. The upstream service (backend-service-3) became unreachable, causing the gateway to return 502 responses. Auto-scaling remediated the issue within 3 minutes.',
      rootCause:
        'Memory leak in backend-service-3 caused gradual resource exhaustion, leading to failed health checks and upstream connection timeouts.',
      severity: 'critical',
      remediationActions: [
        'Deploy memory leak fix for backend-service-3',
        'Increase health check failure threshold to prevent premature removal',
        'Add memory usage alerting at 80% threshold',
        'Implement graceful degradation in API gateway',
      ],
    },
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    title: 'Database connection pool exhaustion',
    description:
      'Application experiencing intermittent database connection timeouts. Connection pool appears to be exhausted under moderate load.',
    status: 'analyzing',
    severity: null,
    logs: [
      {
        content: `2024-01-16T14:22:10Z WARN  [db-pool] Connection pool utilization at 95% (47/50 connections)
2024-01-16T14:22:15Z ERROR [order-service] Failed to acquire database connection within 5000ms
2024-01-16T14:22:16Z ERROR [user-service] Failed to acquire database connection within 5000ms
2024-01-16T14:22:20Z WARN  [db-pool] Connection pool utilization at 100% (50/50 connections)
2024-01-16T14:22:25Z ERROR [db-pool] Connection leak detected: connection held for 120000ms by query "SELECT * FROM audit_logs WHERE..."
2024-01-16T14:22:30Z INFO  [db-pool] Forcefully closing leaked connection #42`,
        sourceType: 'upload',
        fileName: 'db-pool-errors.log',
      },
    ],
    job: { status: 'processing' },
  },
  {
    id: '00000000-0000-0000-0000-000000000003',
    title: 'Elevated error rates on checkout flow',
    description:
      'Customer reports of failed checkouts increasing. Need to investigate payment processing and order creation services.',
    status: 'open',
    severity: null,
    logs: [],
  },
];
