const mongoose = require('mongoose');

const articleSchema = new mongoose.Schema({
  workspaceId: {
    type: Number,
    required: true,
    index: true
  },
  workspaceKey: {
    type: String,
    required: true
  },
  title: { type: String, required: true },
  content: { type: String, required: true },
  excerpt: { type: String },
  tags: [String],
  isPublished: { type: Boolean, default: false },
  publishedAt: { type: Date, default: null },
  authorId: { type: Number },
  authorName: { type: String },
  slug: { type: String, index: true }
}, {
  timestamps: true
});

articleSchema.index({ workspaceId: 1, isPublished: 1 });
articleSchema.index({ workspaceId: 1, title: 'text', content: 'text', tags: 'text' });

module.exports = mongoose.model('Article', articleSchema);
