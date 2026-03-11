import { useState } from 'react';

interface IncidentFormProps {
  onSubmit: (title: string, description: string) => Promise<void>;
}

export default function IncidentForm({ onSubmit }: IncidentFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    if (title.length > 200) {
      setError('Title must be 200 characters or less');
      return;
    }
    if (!description.trim()) {
      setError('Description is required');
      return;
    }
    if (description.length > 5000) {
      setError('Description must be 5000 characters or less');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(title, description);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create incident');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="incident-form">
      <div className="form-group">
        <label htmlFor="title">Title</label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          placeholder="Brief description of the incident"
          disabled={submitting}
        />
        <span className="char-count">{title.length}/200</span>
      </div>
      <div className="form-group">
        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={5000}
          rows={6}
          placeholder="Detailed description of what happened..."
          disabled={submitting}
        />
        <span className="char-count">{description.length}/5000</span>
      </div>
      {error && <div className="error-message">{error}</div>}
      <button type="submit" disabled={submitting}>
        {submitting ? 'Creating...' : 'Create Incident'}
      </button>
    </form>
  );
}
