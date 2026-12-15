export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const excerpt = (text, n = 160) => (text.length > n ? text.slice(0, n).trim() + '…' : text);
