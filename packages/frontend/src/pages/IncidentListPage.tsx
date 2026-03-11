import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listIncidents } from '../services/api.ts';
import IncidentRow from '../components/IncidentRow.tsx';
import type { IncidentSummary } from '@incident-copilot/shared';

export default function IncidentListPage() {
  const [incidents, setIncidents] = useState<IncidentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listIncidents()
      .then(setIncidents)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page">Loading...</div>;
  if (error) return <div className="page error-message">Error: {error}</div>;

  return (
    <div className="page">
      <h1>Incidents</h1>
      {incidents.length === 0 ? (
        <div className="empty-state">
          <p>No incidents yet.</p>
          <Link to="/create">Create your first incident</Link>
        </div>
      ) : (
        <div className="incident-list">
          {incidents.map((inc) => (
            <IncidentRow key={inc.id} incident={inc} />
          ))}
        </div>
      )}
    </div>
  );
}
