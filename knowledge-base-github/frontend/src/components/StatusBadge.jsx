const LABELS = { PENDING: '⏳ Pending review', APPROVED: '✅ Published', REJECTED: '❌ Rejected' };

export default function StatusBadge({ status }) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{LABELS[status] || status}</span>;
}
