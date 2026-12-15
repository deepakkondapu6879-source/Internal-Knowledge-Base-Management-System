const mongoose = require('mongoose');

const STATUSES = ['PENDING', 'APPROVED', 'REJECTED'];

const articleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: String, required: true },
    // Every article starts as PENDING. Only an ADMIN review can change it.
    status: { type: String, enum: STATUSES, default: 'PENDING', required: true, index: true },
    rejectionReason: { type: String, maxlength: 500, default: null },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const Article = mongoose.model('Article', articleSchema);
Article.STATUSES = STATUSES;
module.exports = Article;
