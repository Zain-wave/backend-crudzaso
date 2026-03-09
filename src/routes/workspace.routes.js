const express = require('express');
const router = express.Router();
const {
  getWorkspace, updateWorkspace, createWorkspace,
  listAgents, inviteAgent, removeAgent, updateAgentPreferences,
  listWorkspaceAddons, toggleAddon, updateAddonConfig
} = require('../controllers/workspaceController');
const { authenticate, requireWorkspaceMember, requireAdmin } = require('../middleware/auth');
const { requireActiveWorkspace } = require('../middleware/workspace');

/**
 * @swagger
 * tags:
 *   name: Workspace
 *   description: Gestión del workspace (panel admin/agent)
 */

// Create workspace (any authenticated user, no workspace needed yet)
/**
 * @swagger
 * /api/workspace/create:
 *   post:
 *     summary: Crear un nuevo workspace (auto-registro)
 *     tags: [Workspace]
 *     security:
 *       - bearerAuth: []
 */
router.post('/create', authenticate, requireWorkspaceMember, createWorkspace);

// All following routes require active workspace
router.use(authenticate, requireWorkspaceMember, requireActiveWorkspace);

/**
 * @swagger
 * /api/workspace:
 *   get:
 *     summary: Obtener info del workspace actual
 *     tags: [Workspace]
 *     security:
 *       - bearerAuth: []
 */
router.get('/', getWorkspace);

/**
 * @swagger
 * /api/workspace:
 *   patch:
 *     summary: Actualizar workspace (solo ADMIN)
 *     tags: [Workspace]
 *     security:
 *       - bearerAuth: []
 */
router.patch('/', requireAdmin, updateWorkspace);

// --- Agents ---
/**
 * @swagger
 * /api/workspace/agents:
 *   get:
 *     summary: Listar miembros del workspace
 *     tags: [Workspace]
 *     security:
 *       - bearerAuth: []
 */
router.get('/agents', listAgents);

/**
 * @swagger
 * /api/workspace/agents/invite:
 *   post:
 *     summary: Invitar agente por correo (solo ADMIN)
 *     tags: [Workspace]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string }
 *               role:
 *                 type: string
 *                 enum: [ADMIN, AGENT]
 *                 default: AGENT
 */
router.post('/agents/invite', requireAdmin, inviteAgent);

/**
 * @swagger
 * /api/workspace/agents/{memberId}:
 *   delete:
 *     summary: Remover agente (solo ADMIN)
 *     tags: [Workspace]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/agents/:memberId', requireAdmin, removeAgent);

/**
 * @swagger
 * /api/workspace/agents/{memberId}/preferences:
 *   patch:
 *     summary: Actualizar preferencias de tipos/categorías del agente
 *     tags: [Workspace]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               handledTypes:
 *                 type: array
 *                 items: { type: string }
 *               handledCategories:
 *                 type: array
 *                 items: { type: string }
 */
router.patch('/agents/:memberId/preferences', updateAgentPreferences);

// --- Add-ons ---
/**
 * @swagger
 * /api/workspace/addons:
 *   get:
 *     summary: Listar add-ons del workspace
 *     tags: [Workspace]
 *     security:
 *       - bearerAuth: []
 */
router.get('/addons', listWorkspaceAddons);

/**
 * @swagger
 * /api/workspace/addons/{addonKey}/toggle:
 *   patch:
 *     summary: Activar/desactivar un add-on (solo ADMIN)
 *     tags: [Workspace]
 *     security:
 *       - bearerAuth: []
 */
router.patch('/addons/:addonKey/toggle', requireAdmin, toggleAddon);

/**
 * @swagger
 * /api/workspace/addons/{addonKey}/config:
 *   patch:
 *     summary: Actualizar configuración de un add-on (ej. AI config)
 *     tags: [Workspace]
 *     security:
 *       - bearerAuth: []
 */
router.patch('/addons/:addonKey/config', requireAdmin, updateAddonConfig);

module.exports = router;
