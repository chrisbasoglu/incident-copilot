import { Link } from 'react-router-dom';
import type { IncidentSummary } from '@incident-copilot/shared';

interface Props {
  incident: IncidentSummary;
}

export default function IncidentRow({ incident }: Props) {
  return (
    <Link to={`/incidents/${incident.id}`} className="incident-row">
      <span className="incident-title">{incident.title}</span>
      <span className={`badge status-${incident.status}`}>{incident.status}</span>
      {incident.severity && (
        <span className={`badge severity-${incident.severity}`}>{incident.severity}</span>
      )}
      <span className="timestamp">{new Date(incident.createdAt).toLocaleString()}</span>
    </Link>
  );
}
