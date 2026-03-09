const express = require('express');
const router = express.Router();
const { getPublicTicket, requestOTP, validateOTP } = require('../controllers/publicController');

/**
 * @swagger
 * tags:
 *   name: Public
 *   description: Consulta pública de tickets (sin autenticación)
 */

/**
 * @swagger
 * /api/public/tickets/{referenceCode}:
 *   get:
 *     summary: Consulta básica de ticket (estado y fechas, sin autenticación)
 *     tags: [Public]
 *     parameters:
 *       - in: path
 *         name: referenceCode
 *         required: true
 *         schema:
 *           type: string
 *         example: ACME-20240101-A3F9K2
 *     responses:
 *       200:
 *         description: Estado actual del ticket
 *       404:
 *         description: Ticket no encontrado
 */
router.get('/tickets/:referenceCode', getPublicTicket);

/**
 * @swagger
 * /api/public/tickets/{referenceCode}/otp/request:
 *   post:
 *     summary: Solicitar OTP para acceso completo al ticket
 *     tags: [Public]
 *     parameters:
 *       - in: path
 *         name: referenceCode
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: OTP enviado al correo del ticket
 */
router.post('/tickets/:referenceCode/otp/request', requestOTP);

/**
 * @swagger
 * /api/public/tickets/{referenceCode}/otp/validate:
 *   post:
 *     summary: Validar OTP y obtener ticket completo
 *     tags: [Public]
 *     parameters:
 *       - in: path
 *         name: referenceCode
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code]
 *             properties:
 *               code:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Ticket completo (conversación, adjuntos, historial)
 *       400:
 *         description: Código inválido o expirado
 *       429:
 *         description: Máximo de intentos alcanzado
 */
router.post('/tickets/:referenceCode/otp/validate', validateOTP);

module.exports = router;
