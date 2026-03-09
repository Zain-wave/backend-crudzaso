const { Workspace, WorkspaceAddOn, AddOn, WorkspaceMember, User } = require('../models/sql/index');
const Ticket = require('../models/mongo/Ticket');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/response');
const { Op } = require('sequelize');

// List all workspaces
const listWorkspaces = async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const where = {};
    if (status) where.status = status;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const { count, rows } = await Workspace.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset,
      order: [['createdAt', 'DESC']]
    });

    return paginatedResponse(res, rows, {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit))
    });
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// Suspend or reactivate a workspace
const updateWorkspaceStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['ACTIVE', 'SUSPENDED'].includes(status)) {
      return errorResponse(res, 'status debe ser ACTIVE o SUSPENDED', 400);
    }
    const workspace = await Workspace.findByPk(id);
    if (!workspace) return errorResponse(res, 'Workspace no encontrado', 404);
    await workspace.update({ status });
    return successResponse(res, workspace, `Workspace ${status === 'ACTIVE' ? 'reactivado' : 'suspendido'}`);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// Global metrics
const getMetrics = async (req, res) => {
  try {
    const workspaces = await Workspace.findAll({ attributes: ['id', 'name', 'workspaceKey', 'status'] });

    const metrics = await Promise.all(workspaces.map(async (ws) => {
      const [total, open, activeAddons] = await Promise.all([
        Ticket.countDocuments({ workspaceId: ws.id }),
        Ticket.countDocuments({ workspaceId: ws.id, status: 'OPEN' }),
        WorkspaceAddOn.count({ where: { workspaceId: ws.id, isActive: true } })
      ]);
      return {
        workspaceId: ws.id,
        workspaceName: ws.name,
        workspaceKey: ws.workspaceKey,
        status: ws.status,
        totalTickets: total,
        openTickets: open,
        activeAddons
      };
    }));

    return successResponse(res, metrics);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// Create workspace (owner can create on behalf)
const createWorkspace = async (req, res) => {
  try {
    const { name, description, workspaceKey } = req.body;
    if (!name || !workspaceKey) return errorResponse(res, 'name y workspaceKey requeridos', 400);

    const key = workspaceKey.toLowerCase().replace(/[^a-z0-9]/g, '');
    const exists = await Workspace.findOne({ where: { workspaceKey: key } });
    if (exists) return errorResponse(res, 'workspaceKey ya en uso', 409);

    const workspace = await Workspace.create({ name, description, workspaceKey: key, ownerId: req.user.id });
    return successResponse(res, workspace, 'Workspace creado', 201);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// --- Add-on Catalog Management ---
const listAddons = async (req, res) => {
  try {
    const addons = await AddOn.findAll({ order: [['createdAt', 'ASC']] });
    return successResponse(res, addons);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const createAddon = async (req, res) => {
  try {
    const { key, name, description } = req.body;
    if (!key || !name) return errorResponse(res, 'key y name requeridos', 400);
    const exists = await AddOn.findOne({ where: { key } });
    if (exists) return errorResponse(res, 'Add-on key ya existe', 409);
    const addon = await AddOn.create({ key, name, description });
    return successResponse(res, addon, 'Add-on creado', 201);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const updateAddon = async (req, res) => {
  try {
    const { id } = req.params;
    const addon = await AddOn.findByPk(id);
    if (!addon) return errorResponse(res, 'Add-on no encontrado', 404);
    await addon.update(req.body);
    return successResponse(res, addon, 'Add-on actualizado');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const deleteAddon = async (req, res) => {
  try {
    const { id } = req.params;
    const addon = await AddOn.findByPk(id);
    if (!addon) return errorResponse(res, 'Add-on no encontrado', 404);
    await addon.update({ isAvailable: false });
    return successResponse(res, null, 'Add-on deshabilitado');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

module.exports = {
  listWorkspaces, updateWorkspaceStatus, getMetrics, createWorkspace,
  listAddons, createAddon, updateAddon, deleteAddon
};
