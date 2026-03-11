import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getIncident, updateIncidentStatus } from '../services/api.ts';
import LogSubmitForm from '../components/LogSubmitForm.tsx';
import LogEntryList from '../components/LogEntryList.tsx';
import AnalysisResultCard from '../components/AnalysisResultCard.tsx';
import JobStatusList from '../components/JobStatusList.tsx';
import type { IncidentDetail, IncidentStatus } from '@incident-copilot/shared';

const POLL_INTERVAL = 3000;

export default function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [incident, setIncident] = useState<IncidentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadIncident = useCallback(() => {
    if (!id) return;
    getIncident(id)
      .then((data) => {
        setIncident(data);
        setLoading(false);
        // Stop polling when no jobs are pending
        const hasPending = data.analysisJobs.some(
          (j) => j.status === 'queued' || j.status === 'processing'
        );
        if (!hasPending && pollRef.current) {
          clearInterval(pollRef.current);
          pollRef.current = null;
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load');
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    loadIncident();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [loadIncident]);

  function startPolling() {
    if (pollRef.current) return;
    pollRef.current = setInterval(loadIncident, POLL_INTERVAL);
  }

  function handleLogSubmitted() {
    loadIncident();
    startPolling();
  }

  async function handleStatusChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newStatus = e.target.value as IncidentStatus;
    if (!incident || newStatus === incident.status) return;
    setStatusUpdating(true);
    try {
      const updated = await updateIncidentStatus(incident.id, newStatus);
      setIncident(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setStatusUpdating(false);
    }
  }

  if (loading) return <div className="page">Loading...</div>;
  if (error) return <div className="page error-message">Error: {error}</div>;
  if (!incident) return <div className="page">Incident not found</div>;

  return (
    <div className="page">
      <Link to="/">&larr; Back to incidents</Link>
      <h1>{incident.title}</h1>
      <div className="incident-meta">
        <select
          className={`status-select status-${incident.status}`}
          value={incident.status}
          onChange={handleStatusChange}
          disabled={statusUpdating}
        >
          <option value="open">open</option>
          <option value="analyzing">analyzing</option>
          <option value="resolved">resolved</option>
        </select>
        {incident.severity && (
          <span className={`badge severity-${incident.severity}`}>{incident.severity}</span>
        )}
        <span className="timestamp">Created: {new Date(incident.createdAt).toLocaleString()}</span>
      </div>
      <section className="incident-description">
        <h2>Description</h2>
        <p>{incident.description}</p>
      </section>
      {incident.analysisResult && <AnalysisResultCard result={incident.analysisResult} />}
      <JobStatusList jobs={incident.analysisJobs} />
      <LogSubmitForm incidentId={incident.id} onLogSubmitted={handleLogSubmitted} />
      <LogEntryList logs={incident.logs} />
    </div>
  );
}
