const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const TOKEN_KEY = 'kb_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function request(path, { method = 'GET', body } = {}) {
  const token = tokenStore.get();
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Expired / invalid token on a protected call -> force logout
    if (res.status === 401 && token) window.dispatchEvent(new Event('kb:unauthorized'));
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  me: () => request('/auth/me'),

  createArticle: (body) => request('/articles', { method: 'POST', body }),
  updateArticle: (id, body) => request(`/articles/${id}`, { method: 'PUT', body }),
  myArticles: () => request('/articles/mine'),
  published: () => request('/articles/published'),
  getArticle: (id) => request(`/articles/${id}`),

  reviewQueue: (status = 'PENDING') => request(`/articles/review?status=${status}`),
  approve: (id) => request(`/articles/${id}/approve`, { method: 'PATCH' }),
  reject: (id, reason) => request(`/articles/${id}/reject`, { method: 'PATCH', body: { reason } }),
};
