import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import Alert from '../components/Alert';
import StatusBadge from '../components/StatusBadge';
import { fmtDate } from '../utils';

const TABS = [
  ['PENDING', 'Pending'],
  ['APPROVED', 'Approved'],
  ['REJECTED', 'Rejected'],
  ['ALL', 'All'],
];

export default function AdminDashboard() {
  const [status, setStatus] = useState('PENDING');
  const [articles, setArticles] = useState([]);
  const [pendingCount, setPendingCount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [openId, setOpenId] = useState(null); // article whose full text is expanded
  const [rejectingId, setRejectingId] = useState(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, pending] = await Promise.all([api.reviewQueue(status), api.reviewQueue('PENDING')]);
      setArticles(list.articles);
      setPendingCount(pending.articles.length);
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (id, action) => {
    setBusyId(id);
    setMsg({ type: '', text: '' });
    try {
      if (action === 'approve') {
        await api.approve(id);
        setMsg({ type: 'success', text: 'Article approved and published.' });
      } else {
        await api.reject(id, reason);
        setMsg({ type: 'success', text: 'Article rejected. The author can see your feedback.' });
      }
      setRejectingId(null);
      setReason('');
      await load();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <h1>Admin Dashboard</h1>
      <p className="muted">
        {pendingCount === null
          ? 'Checking the review queue…'
          : pendingCount === 0
          ? '🎉 Nothing waiting for review.'
          : `${pendingCount} article${pendingCount > 1 ? 's' : ''} waiting for your review.`}
      </p>

      <Alert type={msg.type || 'error'} onClose={() => setMsg({ type: '', text: '' })}>
        {msg.text}
      </Alert>

      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button key={key} className={`tab ${status === key ? 'active' : ''}`} onClick={() => setStatus(key)}>
            {label}
          </button>
        ))}
      </div>

      {loading && <p className="muted">Loading…</p>}
      {!loading && articles.length === 0 && <div className="empty">No articles in this view.</div>}

      {articles.map((a) => (
        <article className="card article" key={a.id}>
          <div className="article-top">
            <h3>{a.title}</h3>
            <StatusBadge status={a.status} />
          </div>
          <p className="muted small">
            By <b>{a.author.name}</b> · submitted {fmtDate(a.createdAt)}
            {a.reviewedAt && ` · reviewed ${fmtDate(a.reviewedAt)}`}
          </p>

          <p className={openId === a.id ? 'full-text' : 'clamp'}>{a.content}</p>
          <button className="link-btn" onClick={() => setOpenId(openId === a.id ? null : a.id)}>
            {openId === a.id ? 'Show less' : 'Read full article'}
          </button>

          {a.status === 'REJECTED' && a.rejectionReason && (
            <div className="reason"><b>Reason:</b> {a.rejectionReason}</div>
          )}

          {a.status === 'PENDING' && rejectingId !== a.id && (
            <div className="row">
              <button className="btn btn-success" disabled={busyId === a.id} onClick={() => decide(a.id, 'approve')}>
                ✓ Approve & publish
              </button>
              <button className="btn btn-danger" disabled={busyId === a.id} onClick={() => setRejectingId(a.id)}>
                ✕ Reject
              </button>
            </div>
          )}

          {rejectingId === a.id && (
            <div className="reject-box">
              <label>
                Reason for rejection <span className="muted small">(shown to the author)</span>
                <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} autoFocus />
              </label>
              <div className="row">
                <button className="btn btn-danger" disabled={busyId === a.id} onClick={() => decide(a.id, 'reject')}>
                  Confirm rejection
                </button>
                <button className="btn btn-ghost" onClick={() => { setRejectingId(null); setReason(''); }}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </article>
      ))}
    </>
  );
}
