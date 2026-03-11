import type { LogEntry } from '@incident-copilot/shared';

interface Props {
  logs: LogEntry[];
}

export default function LogEntryList({ logs }: Props) {
  if (logs.length === 0) {
    return (
      <section className="log-entry-list">
        <h2>Log Entries</h2>
        <p className="empty-state">No logs submitted yet.</p>
      </section>
    );
  }

  return (
    <section className="log-entry-list">
      <h2>Log Entries ({logs.length})</h2>
      {logs.map((log) => (
        <div key={log.id} className="log-entry-card">
          <div className="log-entry-meta">
            <span className="badge">{log.sourceType}</span>
            {log.fileName && <span className="file-name">{log.fileName}</span>}
            <span className="timestamp">{new Date(log.createdAt).toLocaleString()}</span>
          </div>
          <pre className="log-content">{log.content}</pre>
        </div>
      ))}
    </section>
  );
}
