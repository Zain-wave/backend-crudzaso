const { v4: uuidv4 } = require('uuid');
const Ticket = require('../models/mongo/Ticket');

/**
 * Generates a unique reference code that embeds the workspaceKey.
 * Format: {workspaceKey}-{YYYYMMDD}-{random6}
 * Example: ACME-20240101-A3F9K2
 */
const generateReferenceCode = async (workspaceKey) => {
  const maxAttempts = 10;
  for (let i = 0; i < maxAttempts; i++) {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.random().toString(36).toUpperCase().substring(2, 8);
    const code = `${workspaceKey.toUpperCase()}-${date}-${random}`;
    const exists = await Ticket.findOne({ referenceCode: code });
    if (!exists) return code;
  }
  // Fallback: use uuid
  return `${workspaceKey.toUpperCase()}-${uuidv4().split('-')[0].toUpperCase()}`;
};

/**
 * Extract workspaceKey from referenceCode
 * Supports: KEY-YYYYMMDD-RANDOM and KEY-UUID formats
 */
const extractWorkspaceKeyFromCode = (referenceCode) => {
  const parts = referenceCode.split('-');
  if (parts.length >= 2) return parts[0].toLowerCase();
  return null;
};

module.exports = { generateReferenceCode, extractWorkspaceKeyFromCode };
