export default function StatusBadge({ status }) { return <span className={`status ${String(status).toLowerCase()}`}>{String(status).replace('_', ' ')}</span> }
