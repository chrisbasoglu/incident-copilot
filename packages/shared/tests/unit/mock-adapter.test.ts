import { describe, it, expect } from 'vitest';
import { MockAnalysisAdapter } from '../../src/analysis/mock-adapter.js';

describe('MockAnalysisAdapter', () => {
  it('returns summary, root cause, severity, and remediation actions', async () => {
    const adapter = new MockAnalysisAdapter();
    const result = await adapter.analyze({
      incidentTitle: 'Server crash',
      incidentDescription: 'App server crashed at 3am',
      logContent: 'ERROR: OutOfMemoryError\nFATAL: process terminated',
    });
    expect(result.summary).toBeDefined();
    expect(result.summary.length).toBeGreaterThan(10);
    expect(result.rootCause).toBeDefined();
    expect(result.severity).toMatch(/^(low|medium|high|critical)$/);
    expect(result.remediationActions).toBeInstanceOf(Array);
    expect(result.remediationActions.length).toBeGreaterThanOrEqual(1);
  });

  it('produces deterministic output for same input', async () => {
    const adapter = new MockAnalysisAdapter();
    const input = {
      incidentTitle: 'DB timeout',
      incidentDescription: 'Database queries timing out',
      logContent: 'WARN: connection pool exhausted',
    };
    const r1 = await adapter.analyze(input);
    const r2 = await adapter.analyze(input);
    expect(r1.summary).toBe(r2.summary);
    expect(r1.rootCause).toBe(r2.rootCause);
    expect(r1.severity).toBe(r2.severity);
  });
});
