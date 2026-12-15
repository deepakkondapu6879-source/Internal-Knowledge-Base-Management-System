import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import Alert from '../components/Alert';
import { excerpt, fmtDate } from '../utils';

export default function Published() {
  const [articles, setArticles] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .published()
      .then((d) => setArticles(d.articles))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const q = query.trim().toLowerCase();
  const shown = q
    ? articles.filter((a) => (a.title + ' ' + a.content).toLowerCase().includes(q))
    : articles;

  return (
    <>
      <h1>Published Articles</h1>
      <p className="muted">Approved knowledge shared across the company.</p>
      <Alert>{error}</Alert>
      <input
        className="search"
        placeholder="🔍 Search articles…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {loading && <p className="muted">Loading…</p>}
      {!loading && shown.length === 0 && (
        <div className="empty">{q ? 'No articles match your search.' : 'Nothing has been published yet.'}</div>
      )}

      <div className="grid">
        {shown.map((a) => (
          <Link className="card article-link" key={a.id} to={`/articles/${a.id}`}>
            <h3>{a.title}</h3>
            <p className="muted">{excerpt(a.content, 140)}</p>
            <span className="muted small">
              {a.author.name} · {fmtDate(a.publishedAt)}
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
