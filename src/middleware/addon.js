const { WorkspaceAddOn, AddOn } = require('../models/sql/AddOn');
const { Workspace } = require('../models/sql/index');
const { errorResponse } = require('../utils/response');

/**
 * Factory: returns middleware that checks if an addon is active for the workspace.
 * Reads workspaceId from req.user.workspaceId or req.params.workspaceId
 */
const requireAddon = (addonKey) => async (req, res, next) => {
  try {
    const workspaceId = req.user?.workspaceId || req.params.workspaceId;
    if (!workspaceId) {
      return errorResponse(res, 'Workspace no identificado', 400);
    }

    // Check workspace is active
    const workspace = await Workspace.findByPk(workspaceId);
    if (!workspace || workspace.status !== 'ACTIVE') {
      return errorResponse(res, 'Workspace suspendido o no encontrado', 403);
    }

    const addon = await AddOn.findOne({ where: { key: addonKey, isAvailable: true } });
    if (!addon) {
      return errorResponse(res, `Add-on '${addonKey}' no disponible en la plataforma`, 404);
    }

    const wa = await WorkspaceAddOn.findOne({
      where: { workspaceId, addonId: addon.id, isActive: true }
    });
    if (!wa) {
      return errorResponse(res, `Add-on '${addonKey}' no está activo en este workspace`, 403);
    }

    req.addonConfig = wa.config || {};
    next();
  } catch (err) {
    return errorResponse(res, 'Error al validar add-on', 500);
  }
};

module.exports = { requireAddon };
