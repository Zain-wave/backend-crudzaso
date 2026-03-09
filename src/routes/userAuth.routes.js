const express = require('express');
const router = express.Router();
const { register, login, googleLogin, selectWorkspace, acceptInvitation, me } = require('../controllers/userAuthController');
const { authenticate, requireWorkspaceMember } = require('../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: User Auth
 *   description: Autenticación de usuarios del workspace (ADMIN / AGENT)
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Registrar usuario
 *     tags: [User Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password, name]
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *               name: { type: string }
 *     responses:
 *       201:
 *         description: Usuario registrado
 */
router.post('/register', register);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login con email y contraseña
 *     tags: [User Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: Token JWT. Si requiresWorkspaceSelection=true, seleccionar workspace antes.
 */
router.post('/login', login);

/**
 * @swagger
 * /api/auth/google:
 *   post:
 *     summary: Login con Google OAuth
 *     tags: [User Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [idToken]
 *             properties:
 *               idToken: { type: string }
 *     responses:
 *       200:
 *         description: Token JWT
 */
router.post('/google', googleLogin);

/**
 * @swagger
 * /api/auth/select-workspace:
 *   post:
 *     summary: Seleccionar workspace tras login (multi-workspace)
 *     tags: [User Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [workspaceId]
 *             properties:
 *               workspaceId: { type: integer }
 *     responses:
 *       200:
 *         description: Token con workspace seleccionado
 */
router.post('/select-workspace', authenticate, selectWorkspace);

/**
 * @swagger
 * /api/auth/accept-invitation:
 *   post:
 *     summary: Aceptar invitación a workspace
 *     tags: [User Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token]
 *             properties:
 *               token: { type: string }
 *               name: { type: string, description: "Requerido si usuario nuevo" }
 *               password: { type: string, description: "Requerido si usuario nuevo" }
 *     responses:
 *       200:
 *         description: Invitación aceptada
 */
router.post('/accept-invitation', acceptInvitation);

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Perfil del usuario autenticado
 *     tags: [User Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Datos del usuario
 */
router.get('/me', authenticate, me);

module.exports = router;
