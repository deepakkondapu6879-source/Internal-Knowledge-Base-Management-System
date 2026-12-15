const { mongoose, Article } = require('../models');
const { HttpError, asyncHandler } = require('../utils/httpError');
const { articleToJSON } = require('../utils/serialize');

const populateAuthor = { path: 'author', select: 'name' };

function validateArticle(body) {
  const title = String(body.title || '').trim();
  const content = String(body.content || '').trim();
  if (title.length < 3 || title.length > 200)
    throw new HttpError(400, 'Title must be between 3 and 200 characters');
  if (content.length < 10) throw new HttpError(400, 'Content must be at least 10 characters');
  return { title, content };
}

// Unknown / malformed ids behave exactly like "not found"
const requireValidId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Article not found');
};

// POST /api/articles   (CONTRIBUTOR) -> always saved as PENDING
const createArticle = asyncHandler(async (req, res) => {
  const { title, content } = validateArticle(req.body);
  // status is NOT read from the request body - the server decides.
  const article = await Article.create({ title, content, status: 'PENDING', author: req.user._id });
  await article.populate(populateAuthor);
  res.status(201).json({ article: articleToJSON(article) });
});

// GET /api/articles/mine   (CONTRIBUTOR) -> own articles with their status
const myArticles = asyncHandler(async (req, res) => {
  const articles = await Article.find({ author: req.user._id })
    .populate(populateAuthor)
    .sort({ createdAt: -1 });
  res.json({ articles: articles.map(articleToJSON) });
});

// GET /api/articles/published   (any logged-in user) -> APPROVED only
const publishedArticles = asyncHandler(async (_req, res) => {
  const articles = await Article.find({ status: 'APPROVED' })
    .populate(populateAuthor)
    .sort({ publishedAt: -1 });
  res.json({ articles: articles.map(articleToJSON) });
});

// GET /api/articles/review?status=PENDING|APPROVED|REJECTED|ALL   (ADMIN)
const reviewQueue = asyncHandler(async (req, res) => {
  const status = String(req.query.status || 'PENDING').toUpperCase();
  const filter = {};
  if (status !== 'ALL') {
    if (!Article.STATUSES.includes(status)) throw new HttpError(400, 'Invalid status filter');
    filter.status = status;
  }
  const articles = await Article.find(filter).populate(populateAuthor).sort({ createdAt: 1 });
  res.json({ articles: articles.map(articleToJSON) });
});

// GET /api/articles/:id
// Business rule: an unapproved article is visible ONLY to its author and to admins.
const getArticle = asyncHandler(async (req, res) => {
  requireValidId(req.params.id);
  const article = await Article.findById(req.params.id).populate(populateAuthor);
  if (!article) throw new HttpError(404, 'Article not found');

  const isOwner = String(article.author._id) === String(req.user._id);
  const isAdmin = req.user.role === 'ADMIN';
  if (article.status !== 'APPROVED' && !isOwner && !isAdmin) {
    throw new HttpError(404, 'Article not found'); // 404 so existence is not leaked
  }
  res.json({ article: articleToJSON(article) });
});

// PUT /api/articles/:id   (CONTRIBUTOR, owner) -> edit & resubmit. Approved articles are locked.
const updateArticle = asyncHandler(async (req, res) => {
  requireValidId(req.params.id);
  const article = await Article.findById(req.params.id);
  if (!article || String(article.author) !== String(req.user._id))
    throw new HttpError(404, 'Article not found');
  if (article.status === 'APPROVED')
    throw new HttpError(409, 'Published articles cannot be edited');

  const { title, content } = validateArticle(req.body);
  article.title = title;
  article.content = content;
  article.status = 'PENDING'; // any edit sends it back to the review queue
  article.rejectionReason = null;
  article.reviewedAt = null;
  article.reviewedBy = null;
  await article.save();
  await article.populate(populateAuthor);
  res.json({ article: articleToJSON(article) });
});

// PATCH /api/articles/:id/approve | /reject   (ADMIN)
// Uses one atomic update (only if still PENDING) so two admins cannot review the same article twice.
const review = (decision) =>
  asyncHandler(async (req, res) => {
    requireValidId(req.params.id);
    const now = new Date();
    const update =
      decision === 'APPROVED'
        ? { status: 'APPROVED', publishedAt: now, rejectionReason: null }
        : {
            status: 'REJECTED',
            rejectionReason: String(req.body.reason || '').trim().slice(0, 500) || null,
          };
    update.reviewedAt = now;
    update.reviewedBy = req.user._id;

    const article = await Article.findOneAndUpdate(
      { _id: req.params.id, status: 'PENDING' },
      { $set: update },
      { new: true }
    ).populate(populateAuthor);

    if (!article) {
      const existing = await Article.findById(req.params.id);
      if (!existing) throw new HttpError(404, 'Article not found');
      throw new HttpError(409, `Article was already ${existing.status.toLowerCase()}`);
    }
    res.json({ article: articleToJSON(article) });
  });

module.exports = {
  createArticle,
  myArticles,
  publishedArticles,
  reviewQueue,
  getArticle,
  updateArticle,
  approveArticle: review('APPROVED'),
  rejectArticle: review('REJECTED'),
};
