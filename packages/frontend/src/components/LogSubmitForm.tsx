import { useState, useRef } from 'react';
import { submitLog } from '../services/api.ts';

interface Props {
  incidentId: string;
  onLogSubmitted: () => void;
}

export default function LogSubmitForm({ incidentId, onLogSubmitted }: Props) {
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handlePaste() {
    if (!content.trim()) {
      setError('Log content cannot be empty');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await submitLog(incidentId, content, 'paste');
      setContent('');
      onLogSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubmitting(true);
    setError(null);
    try {
      const text = await file.text();
      await submitLog(incidentId, text, 'upload', file.name);
      if (fileInputRef.current) fileInputRef.current.value = '';
      onLogSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="log-submit-form">
      <h2>Submit Logs</h2>
      {error && <div className="error-message">{error}</div>}
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Paste log content here..."
        rows={6}
        disabled={submitting}
      />
      <div className="form-actions">
        <button onClick={handlePaste} disabled={submitting}>
          {submitting ? 'Submitting...' : 'Submit Pasted Logs'}
        </button>
        <label className="file-upload-label">
          Upload File
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".log,.txt,.json,.csv"
            disabled={submitting}
            hidden
          />
        </label>
      </div>
    </section>
  );
}
