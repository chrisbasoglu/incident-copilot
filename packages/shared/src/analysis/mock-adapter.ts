import type { AnalysisAdapter, AnalysisInput, AnalysisOutput } from './adapter.js';
import type { Severity } from '../types/index.js';

// Simple hash to produce deterministic but varied results
function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

const SEVERITIES: Severity[] = ['low', 'medium', 'high', 'critical'];

const ROOT_CAUSES = [
  'Memory leak in application service causing gradual resource exhaustion',
  'Database connection pool exhaustion due to unreleased connections',
  'Misconfigured timeout settings leading to cascading failures',
  'Unhandled exception in async request processing pipeline',
  'DNS resolution failure causing intermittent connectivity issues',
];

const REMEDIATION_SETS = [
  ['Restart the affected service', 'Increase memory allocation', 'Deploy memory leak fix'],
  ['Reset database connection pool', 'Review connection lifecycle management', 'Add connection timeout monitoring'],
  ['Update timeout configuration to recommended values', 'Implement circuit breaker pattern', 'Add health check endpoints'],
  ['Deploy exception handling fix', 'Add global error boundary', 'Enable structured error logging'],
  ['Flush DNS cache', 'Verify DNS resolver configuration', 'Add DNS failover configuration'],
];

export class MockAnalysisAdapter implements AnalysisAdapter {
  async analyze(input: AnalysisInput): Promise<AnalysisOutput> {
    // Simulate processing delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    const hash = simpleHash(input.incidentTitle + input.logContent);
    const idx = hash % ROOT_CAUSES.length;
    const severity = SEVERITIES[hash % SEVERITIES.length];

    return {
      summary: `Analysis of incident "${input.incidentTitle}": ${ROOT_CAUSES[idx].toLowerCase()}. ` +
        `The log data (${input.logContent.length} chars) indicates ${severity}-severity impact. ` +
        `Immediate attention ${severity === 'critical' || severity === 'high' ? 'is required' : 'is recommended'}.`,
      rootCause: ROOT_CAUSES[idx],
      severity,
      remediationActions: REMEDIATION_SETS[idx],
    };
  }
}
