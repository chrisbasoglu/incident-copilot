import type { AnalysisResult } from '@incident-copilot/shared';

interface Props {
  result: AnalysisResult;
}

export default function AnalysisResultCard({ result }: Props) {
  return (
    <section className="analysis-result-card">
      <h2>AI Analysis</h2>
      <div className="analysis-section">
        <h3>Summary</h3>
        <p>{result.summary}</p>
      </div>
      <div className="analysis-section">
        <h3>Root Cause</h3>
        <p>{result.rootCause}</p>
      </div>
      <div className="analysis-section">
        <h3>Severity</h3>
        <span className={`badge severity-${result.severity}`}>{result.severity}</span>
      </div>
      <div className="analysis-section">
        <h3>Recommended Actions</h3>
        <ol>
          {result.remediationActions.map((action, i) => (
            <li key={i}>{action}</li>
          ))}
        </ol>
      </div>
    </section>
  );
}
