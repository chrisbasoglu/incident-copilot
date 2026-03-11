import type { Severity } from '../types/index.js';

export interface AnalysisInput {
  incidentTitle: string;
  incidentDescription: string;
  logContent: string;
}

export interface AnalysisOutput {
  summary: string;
  rootCause: string;
  severity: Severity;
  remediationActions: string[];
}

export interface AnalysisAdapter {
  analyze(input: AnalysisInput): Promise<AnalysisOutput>;
}
