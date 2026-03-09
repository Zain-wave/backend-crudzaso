const Article = require('../models/mongo/Article');
const { generateSlug } = require('../utils/slug');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/response');

// ---- Public: List published articles for a workspace ----
const listPublicArticles = async (req, res) => {
  try {
    const { workspaceKey } = req.params;
    const { q, page = 1, limit = 20 } = req.query;

    const query = { workspaceKey: workspaceKey.toLowerCase(), isPublished: true };
    if (q) query.$text = { $search: q };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [articles, total] = await Promise.all([
      Article.find(query)
        .select('title excerpt tags publishedAt slug')
        .sort({ publishedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Article.countDocuments(query)
    ]);

    return paginatedResponse(res, articles, {
      total, page: parseInt(page), limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit))
    });
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const getPublicArticle = async (req, res) => {
  try {
    const { workspaceKey, slug } = req.params;
    const article = await Article.findOne({ workspaceKey: workspaceKey.toLowerCase(), slug, isPublished: true });
    if (!article) return errorResponse(res, 'Artículo no encontrado', 404);
    return successResponse(res, article);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// ---- Workspace: CRUD articles ----
const listArticles = async (req, res) => {
  try {
    const { q, isPublished, page = 1, limit = 20 } = req.query;
    const query = { workspaceId: req.user.workspaceId };
    if (q) query.$text = { $search: q };
    if (isPublished !== undefined) query.isPublished = isPublished === 'true';

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [articles, total] = await Promise.all([
      Article.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Article.countDocuments(query)
    ]);

    return paginatedResponse(res, articles, {
      total, page: parseInt(page), limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit))
    });
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const getArticle = async (req, res) => {
  try {
    const { id } = req.params;
    const article = await Article.findOne({ _id: id, workspaceId: req.user.workspaceId });
    if (!article) return errorResponse(res, 'Artículo no encontrado', 404);
    return successResponse(res, article);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const createArticle = async (req, res) => {
  try {
    const { title, content, tags, isPublished = false } = req.body;
    if (!title || !content) return errorResponse(res, 'title y content requeridos', 400);

    const workspace = req.workspace;
    const slug = generateSlug(title);
    const excerpt = content.replace(/<[^>]+>/g, '').substring(0, 200);

    const article = await Article.create({
      workspaceId: req.user.workspaceId,
      workspaceKey: workspace.workspaceKey,
      title, content, tags, isPublished, slug, excerpt,
      authorId: req.user.id,
      authorName: req.user.name,
      publishedAt: isPublished ? new Date() : null
    });

    return successResponse(res, article, 'Artículo creado', 201);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const updateArticle = async (req, res) => {
  try {
    const { id } = req.params;
    const article = await Article.findOne({ _id: id, workspaceId: req.user.workspaceId });
    if (!article) return errorResponse(res, 'Artículo no encontrado', 404);

    const { title, content, tags, isPublished } = req.body;
    if (title) { article.title = title; article.slug = generateSlug(title); }
    if (content) { article.content = content; article.excerpt = content.replace(/<[^>]+>/g, '').substring(0, 200); }
    if (tags !== undefined) article.tags = tags;
    if (isPublished !== undefined) {
      const wasPublished = article.isPublished;
      article.isPublished = isPublished;
      if (isPublished && !wasPublished) article.publishedAt = new Date();
      if (!isPublished) article.publishedAt = null;
    }

    await article.save();
    return successResponse(res, article, 'Artículo actualizado');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const deleteArticle = async (req, res) => {
  try {
    const { id } = req.params;
    const article = await Article.findOneAndDelete({ _id: id, workspaceId: req.user.workspaceId });
    if (!article) return errorResponse(res, 'Artículo no encontrado', 404);
    return successResponse(res, null, 'Artículo eliminado');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

module.exports = { listPublicArticles, getPublicArticle, listArticles, getArticle, createArticle, updateArticle, deleteArticle };
