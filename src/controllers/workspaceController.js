const { Workspace, WorkspaceMember, User, Invitation, WorkspaceAddOn, AddOn } = require('../models/sql/index');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/response');
const { sendInvitation } = require('../services/emailService');
const crypto = require('crypto');

// Get own workspace info
const getWorkspace = async (req, res) => {
  try {
    const workspace = await Workspace.findByPk(req.user.workspaceId, {
      include: [{ model: AddOn, as: 'addons', through: { attributes: ['isActive', 'config'] } }]
    });
    if (!workspace) return errorResponse(res, 'Workspace no encontrado', 404);
    return successResponse(res, workspace);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// Update workspace info (ADMIN only)
const updateWorkspace = async (req, res) => {
  try {
    const workspace = await Workspace.findByPk(req.user.workspaceId);
    if (!workspace) return errorResponse(res, 'Workspace no encontrado', 404);
    const { name, description } = req.body;
    await workspace.update({ name, description });
    return successResponse(res, workspace, 'Workspace actualizado');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// Create workspace (self-service registration)
const createWorkspace = async (req, res) => {
  try {
    const { name, description, workspaceKey } = req.body;
    if (!name || !workspaceKey) return errorResponse(res, 'name y workspaceKey requeridos', 400);

    const key = workspaceKey.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (key.length < 3) return errorResponse(res, 'workspaceKey debe tener al menos 3 caracteres', 400);

    const exists = await Workspace.findOne({ where: { workspaceKey: key } });
    if (exists) return errorResponse(res, 'workspaceKey ya en uso', 409);

    const workspace = await Workspace.create({ name, description, workspaceKey: key });

    // Add creator as ADMIN
    await WorkspaceMember.create({ userId: req.user.id, workspaceId: workspace.id, role: 'ADMIN' });

    // Seed default add-ons as inactive
    const addons = await AddOn.findAll({ where: { isAvailable: true } });
    for (const addon of addons) {
      await WorkspaceAddOn.create({ workspaceId: workspace.id, addonId: addon.id, isActive: false });
    }

    return successResponse(res, workspace, 'Workspace creado', 201);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// --- Agents ---
const listAgents = async (req, res) => {
  try {
    const members = await WorkspaceMember.findAll({
      where: { workspaceId: req.user.workspaceId },
      include: [{ model: User, as: 'user', attributes: { exclude: ['password'] } }]
    });
    return successResponse(res, members);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const inviteAgent = async (req, res) => {
  try {
    const { email, role = 'AGENT' } = req.body;
    if (!email) return errorResponse(res, 'email requerido', 400);
    if (!['ADMIN', 'AGENT'].includes(role)) return errorResponse(res, 'role inválido', 400);

    const workspace = await Workspace.findByPk(req.user.workspaceId);
    if (!workspace) return errorResponse(res, 'Workspace no encontrado', 404);

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48h

    const invitation = await Invitation.create({
      email: email.toLowerCase(),
      workspaceId: req.user.workspaceId,
      role,
      token,
      expiresAt
    });

    // Try to send email (non-blocking)
    try {
      await sendInvitation({ to: email, workspaceName: workspace.name, token, role });
    } catch (mailErr) {
      console.error('Error sending invitation email:', mailErr.message);
    }

    return successResponse(res, { invitationId: invitation.id, token, expiresAt }, 'Invitación enviada', 201);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const removeAgent = async (req, res) => {
  try {
    const { memberId } = req.params;
    const member = await WorkspaceMember.findOne({
      where: { id: memberId, workspaceId: req.user.workspaceId }
    });
    if (!member) return errorResponse(res, 'Miembro no encontrado', 404);
    if (member.userId === req.user.id) return errorResponse(res, 'No puedes removerte a ti mismo', 400);
    await member.update({ isActive: false });
    return successResponse(res, null, 'Agente removido');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const updateAgentPreferences = async (req, res) => {
  try {
    const { memberId } = req.params;
    const { handledTypes, handledCategories } = req.body;
    const member = await WorkspaceMember.findOne({
      where: { id: memberId, workspaceId: req.user.workspaceId }
    });
    if (!member) return errorResponse(res, 'Miembro no encontrado', 404);
    await member.update({ handledTypes, handledCategories });
    return successResponse(res, member, 'Preferencias actualizadas');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// --- Add-ons management per workspace ---
const listWorkspaceAddons = async (req, res) => {
  try {
    const addons = await WorkspaceAddOn.findAll({
      where: { workspaceId: req.user.workspaceId },
      include: [{ model: AddOn, as: 'addon' }]
    });
    return successResponse(res, addons);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const toggleAddon = async (req, res) => {
  try {
    const { addonKey } = req.params;
    const addon = await AddOn.findOne({ where: { key: addonKey, isAvailable: true } });
    if (!addon) return errorResponse(res, 'Add-on no disponible', 404);

    let wa = await WorkspaceAddOn.findOne({ where: { workspaceId: req.user.workspaceId, addonId: addon.id } });
    if (!wa) {
      wa = await WorkspaceAddOn.create({ workspaceId: req.user.workspaceId, addonId: addon.id, isActive: true });
    } else {
      await wa.update({ isActive: !wa.isActive });
    }
    return successResponse(res, wa, `Add-on ${wa.isActive ? 'activado' : 'desactivado'}`);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const updateAddonConfig = async (req, res) => {
  try {
    const { addonKey } = req.params;
    const addon = await AddOn.findOne({ where: { key: addonKey } });
    if (!addon) return errorResponse(res, 'Add-on no encontrado', 404);

    const wa = await WorkspaceAddOn.findOne({ where: { workspaceId: req.user.workspaceId, addonId: addon.id } });
    if (!wa) return errorResponse(res, 'Add-on no configurado en este workspace', 404);

    await wa.update({ config: { ...wa.config, ...req.body } });
    return successResponse(res, wa, 'Configuración actualizada');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

module.exports = {
  getWorkspace, updateWorkspace, createWorkspace,
  listAgents, inviteAgent, removeAgent, updateAgentPreferences,
  listWorkspaceAddons, toggleAddon, updateAddonConfig
};
