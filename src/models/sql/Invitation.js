const { DataTypes } = require('sequelize');
const sequelize = require('../../config/database');

const Invitation = sequelize.define('Invitation', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false
  },
  workspaceId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'workspaces', key: 'id' }
  },
  role: {
    type: DataTypes.ENUM('ADMIN', 'AGENT'),
    defaultValue: 'AGENT'
  },
  token: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: false
  },
  usedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('PENDING', 'ACCEPTED', 'EXPIRED'),
    defaultValue: 'PENDING'
  }
}, {
  tableName: 'invitations',
  timestamps: true
});

module.exports = Invitation;
