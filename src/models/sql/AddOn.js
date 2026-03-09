const { DataTypes } = require('sequelize');
const sequelize = require('../../config/database');

// Catalog of available add-ons (managed by Owner Global)
const AddOn = sequelize.define('AddOn', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  key: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true // e.g. 'attachments', 'ai_assist', 'knowledge_base'
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT
  },
  isAvailable: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'addons',
  timestamps: true
});

// Which add-ons are active per workspace
const WorkspaceAddOn = sequelize.define('WorkspaceAddOn', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  workspaceId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'workspaces', key: 'id' }
  },
  addonId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'addons', key: 'id' }
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  // AI Assist config when addonKey === 'ai_assist'
  config: {
    type: DataTypes.JSONB,
    defaultValue: {}
  }
}, {
  tableName: 'workspace_addons',
  timestamps: true,
  indexes: [{ unique: true, fields: ['workspaceId', 'addonId'] }]
});

module.exports = { AddOn, WorkspaceAddOn };
