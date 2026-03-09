const { DataTypes } = require('sequelize');
const sequelize = require('../../config/database');

const Workspace = sequelize.define('Workspace', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  workspaceKey: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT
  },
  status: {
    type: DataTypes.ENUM('ACTIVE', 'SUSPENDED'),
    defaultValue: 'ACTIVE'
  },
  ownerId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: 'owners', key: 'id' }
  }
}, {
  tableName: 'workspaces',
  timestamps: true
});

module.exports = Workspace;
