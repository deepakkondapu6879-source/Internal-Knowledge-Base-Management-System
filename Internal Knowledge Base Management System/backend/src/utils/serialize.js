// Converts a DB document to the JSON shape sent to clients (never leaks emails / hashes).
const authorToJSON = (author) => {
  if (!author) return null;
  // populated user document
  if (author.name !== undefined) return { id: String(author._id), name: author.name };
  // plain ObjectId (not populated)
  return { id: String(author) };
};

const articleToJSON = (a) => ({
  id: String(a._id),
  title: a.title,
  content: a.content,
  status: a.status,
  rejectionReason: a.rejectionReason || null,
  author: authorToJSON(a.author),
  createdAt: a.createdAt,
  updatedAt: a.updatedAt,
  reviewedAt: a.reviewedAt || null,
  publishedAt: a.publishedAt || null,
});

const userToJSON = (u) => ({ id: String(u._id), name: u.name, email: u.email, role: u.role });

module.exports = { articleToJSON, userToJSON };
