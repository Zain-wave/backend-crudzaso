const { DataTypes } = require('sequelize');
const sequelize = require('../../config/database');

const WorkspaceMember = sequelize.define('WorkspaceMember', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'users', key: 'id' }
  },
  workspaceId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'workspaces', key: 'id' }
  },
  role: {
    type: DataTypes.ENUM('ADMIN', 'AGENT'),
    allowNull: false,
    defaultValue: 'AGENT'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  // For AI auto-assignment: ticket types and categories agent handles
  handledTypes: {
    type: DataTypes.ARRAY(DataTypes.STRING),
    defaultValue: []
  },
  handledCategories: {
    type: DataTypes.ARRAY(DataTypes.STRING),
    defaultValue: []
  }
}, {
  tableName: 'workspace_members',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['userId', 'workspaceId'] }
  ]
});

module.exports = WorkspaceMember;
