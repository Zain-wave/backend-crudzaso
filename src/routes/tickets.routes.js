const express = require('express');
const router = express.Router();
const {
  createTicket, listTickets, getTicket, updateStatus,
  assignAgent, replyTicket, uploadAttachment, applyAISuggestion, runAIAnalysis
} = require('../controllers/ticketController');
const { authenticate, requireWorkspaceMember } = require('../middleware/auth');
const { requireActiveWorkspace } = require('../middleware/workspace');
const { requireAddon } = require('../middleware/addon');
const upload = require('../middleware/upload');

/**
 * @swagger
 * tags:
 *   name: Tickets
 *   description: Gestión de tickets
 */

// ---- Public: Create ticket via widget ----
/**
 * @swagger
 * /api/tickets/widget/{workspaceKey}:
 *   post:
 *     summary: Crear ticket desde widget (público)
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: workspaceKey
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, subject, description, type]
 *             properties:
 *               email: { type: string }
 *               subject: { type: string }
 *               description: { type: string }
 *               type:
 *                 type: string
 *                 enum: [P, Q, R, S]
 *     responses:
 *       201:
 *         description: Ticket creado con referenceCode
 */
router.post('/widget/:workspaceKey', createTicket);

// ---- Workspace: All authenticated ----
router.use(authenticate, requireWorkspaceMember, requireActiveWorkspace);

/**
 * @swagger
 * /api/tickets:
 *   get:
 *     summary: Listar tickets del workspace (con filtros y paginación)
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [OPEN, IN_PROGRESS, RESOLVED, CLOSED, REOPENED]
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [P, Q, R, S]
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [LOW, MEDIUM, HIGH, URGENT]
 *       - in: query
 *         name: agentId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: dateFrom
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: dateTo
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Lista paginada de tickets
 */
router.get('/', listTickets);

/**
 * @swagger
 * /api/tickets/{referenceCode}:
 *   get:
 *     summary: Obtener detalle completo de un ticket
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: referenceCode
 *         required: true
 *         schema:
 *           type: string
 */
router.get('/:referenceCode', getTicket);

/**
 * @swagger
 * /api/tickets/{referenceCode}/status:
 *   patch:
 *     summary: Cambiar estado del ticket
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [OPEN, IN_PROGRESS, RESOLVED, CLOSED, REOPENED]
 */
router.patch('/:referenceCode/status', updateStatus);

/**
 * @swagger
 * /api/tickets/{referenceCode}/assign:
 *   patch:
 *     summary: Asignar o reasignar agente
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               agentId:
 *                 type: integer
 *                 nullable: true
 *                 description: null para desasignar
 */
router.patch('/:referenceCode/assign', assignAgent);

/**
 * @swagger
 * /api/tickets/{referenceCode}/reply:
 *   post:
 *     summary: Responder ticket
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [content]
 *             properties:
 *               content: { type: string }
 */
router.post('/:referenceCode/reply', replyTicket);

/**
 * @swagger
 * /api/tickets/{referenceCode}/attachments:
 *   post:
 *     summary: Subir adjunto (requiere add-on attachments activo)
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 */
router.post('/:referenceCode/attachments', requireAddon('attachments'), upload.single('file'), uploadAttachment);

/**
 * @swagger
 * /api/tickets/{referenceCode}/ai/suggest:
 *   post:
 *     summary: Ejecutar análisis de IA sobre el ticket (requiere add-on ai_assist)
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 */
router.post('/:referenceCode/ai/suggest', requireAddon('ai_assist'), runAIAnalysis);

/**
 * @swagger
 * /api/tickets/{referenceCode}/ai/apply:
 *   post:
 *     summary: Aplicar sugerencias de IA al ticket (requiere add-on ai_assist)
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 */
router.post('/:referenceCode/ai/apply', requireAddon('ai_assist'), applyAISuggestion);

module.exports = router;
