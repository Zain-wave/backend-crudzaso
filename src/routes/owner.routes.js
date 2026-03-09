const express = require('express');
const router = express.Router();
const {
  listWorkspaces, updateWorkspaceStatus, getMetrics, createWorkspace,
  listAddons, createAddon, updateAddon, deleteAddon
} = require('../controllers/ownerController');
const { authenticate, requireOwner } = require('../middleware/auth');

// All routes require Owner auth
router.use(authenticate, requireOwner);

/**
 * @swagger
 * tags:
 *   name: Owner Panel
 *   description: Panel de administración global (solo Owner)
 */

/**
 * @swagger
 * /api/owner/workspaces:
 *   get:
 *     summary: Listar todos los workspaces
 *     tags: [Owner Panel]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [ACTIVE, SUSPENDED]
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Lista paginada de workspaces
 */
router.get('/workspaces', listWorkspaces);

/**
 * @swagger
 * /api/owner/workspaces:
 *   post:
 *     summary: Crear workspace (desde Owner)
 *     tags: [Owner Panel]
 *     security:
 *       - bearerAuth: []
 */
router.post('/workspaces', createWorkspace);

/**
 * @swagger
 * /api/owner/workspaces/{id}/status:
 *   patch:
 *     summary: Suspender o reactivar workspace
 *     tags: [Owner Panel]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [ACTIVE, SUSPENDED]
 *     responses:
 *       200:
 *         description: Workspace actualizado
 */
router.patch('/workspaces/:id/status', updateWorkspaceStatus);

/**
 * @swagger
 * /api/owner/metrics:
 *   get:
 *     summary: Métricas globales por workspace
 *     tags: [Owner Panel]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Métricas
 */
router.get('/metrics', getMetrics);

/**
 * @swagger
 * /api/owner/addons:
 *   get:
 *     summary: Listar catálogo de add-ons
 *     tags: [Owner Panel]
 *     security:
 *       - bearerAuth: []
 */
router.get('/addons', listAddons);

/**
 * @swagger
 * /api/owner/addons:
 *   post:
 *     summary: Crear nuevo add-on en catálogo
 *     tags: [Owner Panel]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [key, name]
 *             properties:
 *               key: { type: string, example: ai_assist }
 *               name: { type: string }
 *               description: { type: string }
 *     responses:
 *       201:
 *         description: Add-on creado
 */
router.post('/addons', createAddon);

/**
 * @swagger
 * /api/owner/addons/{id}:
 *   patch:
 *     summary: Actualizar add-on
 *     tags: [Owner Panel]
 *     security:
 *       - bearerAuth: []
 *   delete:
 *     summary: Deshabilitar add-on
 *     tags: [Owner Panel]
 *     security:
 *       - bearerAuth: []
 */
router.patch('/addons/:id', updateAddon);
router.delete('/addons/:id', deleteAddon);

module.exports = router;
