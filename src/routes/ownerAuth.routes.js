const express = require('express');
const router = express.Router();
const { register, login, me } = require('../controllers/ownerAuthController');
const { authenticate, requireOwner } = require('../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: Owner Auth
 *   description: Autenticación del Owner Global (solo dominio @crudzaso.com)
 */

/**
 * @swagger
 * /api/owner/auth/register:
 *   post:
 *     summary: Registrar Owner Global
 *     tags: [Owner Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password, name]
 *             properties:
 *               email:
 *                 type: string
 *                 example: team@crudzaso.com
 *               password:
 *                 type: string
 *               name:
 *                 type: string
 *     responses:
 *       201:
 *         description: Owner registrado
 *       400:
 *         description: Error de validación
 */
router.post('/register', register);

/**
 * @swagger
 * /api/owner/auth/login:
 *   post:
 *     summary: Login Owner Global
 *     tags: [Owner Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Token JWT
 */
router.post('/login', login);

/**
 * @swagger
 * /api/owner/auth/me:
 *   get:
 *     summary: Perfil del Owner autenticado
 *     tags: [Owner Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Datos del Owner
 */
router.get('/me', authenticate, requireOwner, me);

module.exports = router;
