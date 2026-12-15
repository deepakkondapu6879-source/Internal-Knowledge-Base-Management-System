import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import Alert from '../components/Alert';
import StatusBadge from '../components/StatusBadge';
import { excerpt, fmtDate } from '../utils';

const EMPTY = { title: '', content: '' };
const FILTERS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED'];

export default function ContributorDashboard() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState('ALL');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setArticles((await api.myArticles()).articles);
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      if (editingId) {
        await api.updateArticle(editingId, form);
        setMsg({ type: 'success', text: 'Article updated and sent for review again.' });
      } else {
        await api.createArticle(form);
        setMsg({ type: 'success', text: 'Article submitted! An admin will review it soon.' });
      }
      setForm(EMPTY);
      setEditingId(null);
      await load();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (a) => {
    setEditingId(a.id);
    setForm({ title: a.title, content: a.content });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY);
  };

  const counts = articles.reduce((acc, a) => ({ ...acc, [a.status]: (acc[a.status] || 0) + 1 }), {});
  const visible = filter === 'ALL' ? articles : articles.filter((a) => a.status === filter);

  return (
    <>
      <h1>Contributor Dashboard</h1>
      <div className="stats">
        <div className="stat"><b>{articles.length}</b><span>Total</span></div>
        <div className="stat pending"><b>{counts.PENDING || 0}</b><span>Pending</span></div>
        <div className="stat approved"><b>{counts.APPROVED || 0}</b><span>Published</span></div>
        <div className="stat rejected"><b>{counts.REJECTED || 0}</b><span>Rejected</span></div>
      </div>

      <form className="card" onSubmit={submit}>
        <h2>{editingId ? 'Edit & resubmit article' : 'Write a new article'}</h2>
        <p className="muted small">
          Every article is reviewed by an admin before it becomes visible to others.
        </p>
        <Alert type={msg.type || 'error'} onClose={() => setMsg({ type: '', text: '' })}>
          {msg.text}
        </Alert>
        <label>
          Title
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. How to request VPN access"
            maxLength={200}
            required
          />
        </label>
        <label>
          Content
          <textarea
            rows={7}
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            placeholder="Write the article here…"
            required
          />
        </label>
        <div className="row">
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : editingId ? 'Resubmit for review' : 'Submit for review'}
          </button>
          {editingId && (
            <button type="button" className="btn btn-ghost" onClick={cancelEdit}>
              Cancel edit
            </button>
          )}
        </div>
      </form>

      <div className="section-head">
        <h2>My articles</h2>
        <div className="tabs">
          {FILTERS.map((f) => (
            <button key={f} className={`tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
              {f === 'ALL' ? 'All' : f[0] + f.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {loading && <p className="muted">Loading…</p>}
      {!loading && visible.length === 0 && (
        <div className="empty">No articles here yet. Write your first one above ☝️</div>
      )}

      {visible.map((a) => (
        <article className="card article" key={a.id}>
          <div className="article-top">
            <h3>{a.title}</h3>
            <StatusBadge status={a.status} />
          </div>
          <p className="muted">{excerpt(a.content)}</p>
          {a.status === 'REJECTED' && (
            <div className="reason">
              <b>Admin feedback:</b> {a.rejectionReason || 'No reason provided.'}
            </div>
          )}
          <div className="article-foot">
            <span className="muted small">Submitted {fmtDate(a.createdAt)}</span>
            <span className="row">
              {a.status === 'APPROVED' ? (
                <Link className="btn btn-ghost" to={`/articles/${a.id}`}>View</Link>
              ) : (
                <>
                  <Link className="btn btn-ghost" to={`/articles/${a.id}`}>View</Link>
                  <button className="btn btn-ghost" onClick={() => startEdit(a)}>
                    {a.status === 'REJECTED' ? 'Fix & resubmit' : 'Edit'}
                  </button>
                </>
              )}
            </span>
          </div>
        </article>
      ))}
    </>
  );
}
