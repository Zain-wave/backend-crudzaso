const express = require('express');
const router = express.Router();
const {
  listPublicArticles, getPublicArticle,
  listArticles, getArticle, createArticle, updateArticle, deleteArticle
} = require('../controllers/knowledgeController');
const { authenticate, requireWorkspaceMember } = require('../middleware/auth');
const { requireActiveWorkspace } = require('../middleware/workspace');
const { requireAddon } = require('../middleware/addon');

/**
 * @swagger
 * tags:
 *   name: Knowledge Base
 *   description: Base de conocimiento (requiere add-on knowledge_base)
 */

// ---- Public routes ----
/**
 * @swagger
 * /api/kb/{workspaceKey}/articles:
 *   get:
 *     summary: Listar artículos publicados (público)
 *     tags: [Knowledge Base]
 *     parameters:
 *       - in: path
 *         name: workspaceKey
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         description: Búsqueda por palabra clave
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 */
router.get('/:workspaceKey/articles', listPublicArticles);

/**
 * @swagger
 * /api/kb/{workspaceKey}/articles/{slug}:
 *   get:
 *     summary: Ver artículo publicado por slug (público)
 *     tags: [Knowledge Base]
 */
router.get('/:workspaceKey/articles/:slug', getPublicArticle);

// ---- Workspace routes (authenticated + active workspace + addon) ----
router.use(authenticate, requireWorkspaceMember, requireActiveWorkspace, requireAddon('knowledge_base'));

/**
 * @swagger
 * /api/kb/articles:
 *   get:
 *     summary: Listar todos los artículos del workspace
 *     tags: [Knowledge Base]
 *     security:
 *       - bearerAuth: []
 */
router.get('/articles', listArticles);

/**
 * @swagger
 * /api/kb/articles:
 *   post:
 *     summary: Crear artículo
 *     tags: [Knowledge Base]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, content]
 *             properties:
 *               title: { type: string }
 *               content: { type: string }
 *               tags:
 *                 type: array
 *                 items: { type: string }
 *               isPublished:
 *                 type: boolean
 *                 default: false
 */
router.post('/articles', createArticle);

/**
 * @swagger
 * /api/kb/articles/{id}:
 *   get:
 *     summary: Ver artículo por ID
 *     tags: [Knowledge Base]
 *     security:
 *       - bearerAuth: []
 *   patch:
 *     summary: Actualizar artículo (publicar/despublicar)
 *     tags: [Knowledge Base]
 *     security:
 *       - bearerAuth: []
 *   delete:
 *     summary: Eliminar artículo
 *     tags: [Knowledge Base]
 *     security:
 *       - bearerAuth: []
 */
router.get('/articles/:id', getArticle);
router.patch('/articles/:id', updateArticle);
router.delete('/articles/:id', deleteArticle);

module.exports = router;
