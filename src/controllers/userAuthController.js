const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const { User, WorkspaceMember, Workspace, Invitation } = require('../models/sql/index');
const config = require('../config');
const { successResponse, errorResponse } = require('../utils/response');

const googleClient = new OAuth2Client(config.google.clientId);

const buildToken = (user, workspaceId, role) => {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, type: 'user', workspaceId: workspaceId || null, role: role || null },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
};

// Register by email+pass
const register = async (req, res) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password || !name) return errorResponse(res, 'email, password y name requeridos', 400);

    const exists = await User.findOne({ where: { email: email.toLowerCase() } });
    if (exists) return errorResponse(res, 'El correo ya está registrado', 409);

    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({ email: email.toLowerCase(), password: hashed, name });

    return successResponse(res, { user: { id: user.id, email: user.email, name: user.name } }, 'Usuario registrado', 201);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// Login by email+pass - returns workspaces if member of multiple
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return errorResponse(res, 'email y password requeridos', 400);

    const user = await User.findOne({ where: { email: email.toLowerCase() } });
    if (!user || !user.isActive) return errorResponse(res, 'Credenciales inválidas', 401);
    if (!user.password) return errorResponse(res, 'Este usuario usa Google OAuth', 400);

    const match = await bcrypt.compare(password, user.password);
    if (!match) return errorResponse(res, 'Credenciales inválidas', 401);

    return await handleUserLogin(res, user);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// Google OAuth login
const googleLogin = async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken) return errorResponse(res, 'idToken requerido', 400);

    const ticket = await googleClient.verifyIdToken({ idToken, audience: config.google.clientId });
    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;

    let user = await User.findOne({ where: { googleId } });
    if (!user) {
      user = await User.findOne({ where: { email: email.toLowerCase() } });
      if (user) {
        await user.update({ googleId, avatar: picture });
      } else {
        user = await User.create({ email: email.toLowerCase(), name, googleId, avatar: picture });
      }
    }
    if (!user.isActive) return errorResponse(res, 'Usuario inactivo', 401);

    return await handleUserLogin(res, user);
  } catch (err) {
    return errorResponse(res, err.message || 'Error en Google OAuth', 400);
  }
};

// Common: get workspaces and return token or workspace selector
const handleUserLogin = async (res, user) => {
  const memberships = await WorkspaceMember.findAll({
    where: { userId: user.id, isActive: true },
    include: [{ model: Workspace, as: 'workspace', where: { status: 'ACTIVE' } }]
  });

  if (memberships.length === 0) {
    // No active workspaces: return partial token (no workspace)
    const token = buildToken(user, null, null);
    return successResponse(res, {
      token,
      requiresWorkspaceSelection: false,
      workspaces: [],
      user: { id: user.id, email: user.email, name: user.name, avatar: user.avatar }
    }, 'Login exitoso');
  }

  if (memberships.length === 1) {
    const m = memberships[0];
    const token = buildToken(user, m.workspaceId, m.role);
    return successResponse(res, {
      token,
      requiresWorkspaceSelection: false,
      workspaceId: m.workspaceId,
      role: m.role,
      user: { id: user.id, email: user.email, name: user.name, avatar: user.avatar }
    }, 'Login exitoso');
  }

  // Multiple workspaces: return list for selector
  const token = buildToken(user, null, null);
  return successResponse(res, {
    token,
    requiresWorkspaceSelection: true,
    workspaces: memberships.map(m => ({
      workspaceId: m.workspaceId,
      workspaceKey: m.workspace.workspaceKey,
      workspaceName: m.workspace.name,
      role: m.role
    })),
    user: { id: user.id, email: user.email, name: user.name, avatar: user.avatar }
  }, 'Selecciona un workspace');
};

// Select workspace after login (multi-workspace flow)
const selectWorkspace = async (req, res) => {
  try {
    const { workspaceId } = req.body;
    if (!workspaceId) return errorResponse(res, 'workspaceId requerido', 400);

    const user = await User.findByPk(req.user.id);
    if (!user) return errorResponse(res, 'Usuario no encontrado', 404);

    const member = await WorkspaceMember.findOne({
      where: { userId: user.id, workspaceId, isActive: true },
      include: [{ model: Workspace, as: 'workspace', where: { status: 'ACTIVE' } }]
    });
    if (!member) return errorResponse(res, 'No tienes acceso a este workspace', 403);

    const token = buildToken(user, workspaceId, member.role);
    return successResponse(res, {
      token,
      workspaceId,
      role: member.role,
      user: { id: user.id, email: user.email, name: user.name }
    }, 'Workspace seleccionado');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// Accept invitation
const acceptInvitation = async (req, res) => {
  try {
    const { token, password, name } = req.body;
    if (!token) return errorResponse(res, 'Token de invitación requerido', 400);

    const invitation = await Invitation.findOne({ where: { token } });
    if (!invitation) return errorResponse(res, 'Invitación no encontrada', 404);
    if (invitation.status !== 'PENDING') return errorResponse(res, 'Invitación ya usada o expirada', 400);
    if (new Date() > invitation.expiresAt) {
      await invitation.update({ status: 'EXPIRED' });
      return errorResponse(res, 'Invitación expirada', 400);
    }

    let user = await User.findOne({ where: { email: invitation.email } });
    if (!user) {
      if (!password || !name) return errorResponse(res, 'password y name requeridos para nuevo usuario', 400);
      const hashed = await bcrypt.hash(password, 12);
      user = await User.create({ email: invitation.email, password: hashed, name });
    }

    // Check if already member
    const existing = await WorkspaceMember.findOne({ where: { userId: user.id, workspaceId: invitation.workspaceId } });
    if (existing) {
      await existing.update({ isActive: true, role: invitation.role });
    } else {
      await WorkspaceMember.create({ userId: user.id, workspaceId: invitation.workspaceId, role: invitation.role });
    }

    await invitation.update({ status: 'ACCEPTED', usedAt: new Date() });

    return successResponse(res, { message: 'Invitación aceptada correctamente' }, 'Invitación aceptada');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const me = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, { attributes: { exclude: ['password'] } });
    if (!user) return errorResponse(res, 'Usuario no encontrado', 404);
    return successResponse(res, user);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

module.exports = { register, login, googleLogin, selectWorkspace, acceptInvitation, me };
