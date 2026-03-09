const { Workspace } = require('../models/sql/index');
const { errorResponse } = require('../utils/response');

/**
 * Validates that req.user.workspaceId refers to an ACTIVE workspace.
 * Also attaches req.workspace.
 */
const requireActiveWorkspace = async (req, res, next) => {
  try {
    const workspaceId = req.user?.workspaceId;
    if (!workspaceId) {
      return errorResponse(res, 'Workspace no seleccionado', 400);
    }
    const workspace = await Workspace.findByPk(workspaceId);
    if (!workspace) {
      return errorResponse(res, 'Workspace no encontrado', 404);
    }
    if (workspace.status === 'SUSPENDED') {
      return errorResponse(res, 'Este workspace está suspendido', 403);
    }
    req.workspace = workspace;
    next();
  } catch (err) {
    return errorResponse(res, 'Error al validar workspace', 500);
  }
};

module.exports = { requireActiveWorkspace };
