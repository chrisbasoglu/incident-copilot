import type { AnalysisJob } from '@incident-copilot/shared';

interface Props {
  jobs: AnalysisJob[];
}

export default function JobStatusList({ jobs }: Props) {
  if (jobs.length === 0) return null;

  return (
    <section className="job-status-list">
      <h2>Analysis Jobs</h2>
      {jobs.map((job) => (
        <div key={job.id} className="job-status-item">
          <span className={`badge job-${job.status}`}>{job.status}</span>
          <span className="timestamp">{new Date(job.createdAt).toLocaleString()}</span>
          {job.errorMessage && <span className="error-message">{job.errorMessage}</span>}
        </div>
      ))}
    </section>
  );
}
