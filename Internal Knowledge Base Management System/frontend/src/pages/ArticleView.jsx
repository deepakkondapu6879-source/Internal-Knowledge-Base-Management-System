import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import Alert from '../components/Alert';
import StatusBadge from '../components/StatusBadge';
import { fmtDate } from '../utils';

export default function ArticleView() {
  const { id } = useParams();
  const [article, setArticle] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getArticle(id)
      .then((d) => setArticle(d.article))
      .catch((e) => setError(e.message));
  }, [id]);

  return (
    <>
      <Link to="/published" className="muted">← Back to published articles</Link>
      <Alert>{error}</Alert>
      {!article && !error && <p className="muted">Loading…</p>}
      {article && (
        <article className="card reader">
          <div className="article-top">
            <h1>{article.title}</h1>
            {article.status !== 'APPROVED' && <StatusBadge status={article.status} />}
          </div>
          <p className="muted small">
            By <b>{article.author.name}</b>
            {article.publishedAt ? ` · published ${fmtDate(article.publishedAt)}` : ` · submitted ${fmtDate(article.createdAt)}`}
          </p>
          <div className="full-text">{article.content}</div>
        </article>
      )}
    </>
  );
}
