const jwt = require('jsonwebtoken');
const config = require('../config');
const { errorResponse } = require('../utils/response');

/**
 * Verifies JWT token. Attaches user to req.user.
 * Token payload: { id, email, role, type: 'owner'|'user', workspaceId? }
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return errorResponse(res, 'Token de autenticación requerido', 401);
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = decoded;
    next();
  } catch (err) {
    return errorResponse(res, 'Token inválido o expirado', 401);
  }
};

/**
 * Owner-only access
 */
const requireOwner = (req, res, next) => {
  if (!req.user || req.user.type !== 'owner') {
    return errorResponse(res, 'Acceso restringido a Owner Global', 403);
  }
  next();
};

/**
 * Workspace member access (ADMIN or AGENT)
 */
const requireWorkspaceMember = (req, res, next) => {
  if (!req.user || req.user.type !== 'user') {
    return errorResponse(res, 'Acceso restringido a miembros del workspace', 403);
  }
  next();
};

/**
 * Workspace ADMIN only
 */
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return errorResponse(res, 'Acceso restringido a administradores del workspace', 403);
  }
  next();
};

module.exports = { authenticate, requireOwner, requireWorkspaceMember, requireAdmin };
