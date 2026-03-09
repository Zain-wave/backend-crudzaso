const Owner = require('./Owner');
const Workspace = require('./Workspace');
const User = require('./User');
const WorkspaceMember = require('./WorkspaceMember');
const Invitation = require('./Invitation');
const { AddOn, WorkspaceAddOn } = require('./AddOn');
const OTP = require('./OTP');

// Owner -> Workspace
Owner.hasMany(Workspace, { foreignKey: 'ownerId', as: 'workspaces' });
Workspace.belongsTo(Owner, { foreignKey: 'ownerId', as: 'owner' });

// User <-> Workspace (many-to-many through WorkspaceMember)
User.belongsToMany(Workspace, {
  through: WorkspaceMember,
  foreignKey: 'userId',
  as: 'workspaces'
});
Workspace.belongsToMany(User, {
  through: WorkspaceMember,
  foreignKey: 'workspaceId',
  as: 'members'
});
WorkspaceMember.belongsTo(User, { foreignKey: 'userId', as: 'user' });
WorkspaceMember.belongsTo(Workspace, { foreignKey: 'workspaceId', as: 'workspace' });
User.hasMany(WorkspaceMember, { foreignKey: 'userId', as: 'memberships' });
Workspace.hasMany(WorkspaceMember, { foreignKey: 'workspaceId', as: 'memberships' });

// Workspace -> Invitation
Workspace.hasMany(Invitation, { foreignKey: 'workspaceId', as: 'invitations' });
Invitation.belongsTo(Workspace, { foreignKey: 'workspaceId', as: 'workspace' });

// AddOn <-> Workspace (many-to-many through WorkspaceAddOn)
AddOn.belongsToMany(Workspace, {
  through: WorkspaceAddOn,
  foreignKey: 'addonId',
  as: 'workspaces'
});
Workspace.belongsToMany(AddOn, {
  through: WorkspaceAddOn,
  foreignKey: 'workspaceId',
  as: 'addons'
});
WorkspaceAddOn.belongsTo(AddOn, { foreignKey: 'addonId', as: 'addon' });
WorkspaceAddOn.belongsTo(Workspace, { foreignKey: 'workspaceId', as: 'workspace' });
Workspace.hasMany(WorkspaceAddOn, { foreignKey: 'workspaceId', as: 'workspaceAddons' });

module.exports = {
  Owner,
  Workspace,
  User,
  WorkspaceMember,
  Invitation,
  AddOn,
  WorkspaceAddOn,
  OTP
};
