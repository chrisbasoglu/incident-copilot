import { useNavigate } from 'react-router-dom';
import IncidentForm from '../components/IncidentForm.tsx';
import { createIncident } from '../services/api.ts';

export default function CreateIncidentPage() {
  const navigate = useNavigate();

  const handleSubmit = async (title: string, description: string) => {
    const incident = await createIncident(title, description);
    navigate(`/incidents/${incident.id}`);
  };

  return (
    <div className="page">
      <h1>Create Incident</h1>
      <IncidentForm onSubmit={handleSubmit} />
    </div>
  );
}
