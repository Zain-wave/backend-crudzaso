const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema({
  publicId: String,
  url: String,
  originalName: String,
  mimeType: String,
  size: Number,
  uploadedAt: { type: Date, default: Date.now }
});

const messageSchema = new mongoose.Schema({
  senderType: { type: String, enum: ['USER', 'AGENT', 'SYSTEM'], required: true },
  senderEmail: String,
  senderName: String,
  content: { type: String, required: true },
  attachments: [attachmentSchema],
  createdAt: { type: Date, default: Date.now }
});

const eventSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: [
      'CREATED', 'STATUS_CHANGED', 'ASSIGNED', 'UNASSIGNED', 'REPLIED',
      'OTP_REQUESTED', 'OTP_VALIDATED', 'AI_SUGGESTED', 'AI_APPLIED',
      'ATTACHMENT_ADDED', 'PRIORITY_CHANGED', 'TAG_ADDED', 'CATEGORY_CHANGED'
    ],
    required: true
  },
  actorType: { type: String, enum: ['USER', 'AGENT', 'SYSTEM', 'AI'], default: 'SYSTEM' },
  actorEmail: String,
  actorName: String,
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  createdAt: { type: Date, default: Date.now }
});

const aiSuggestionSchema = new mongoose.Schema({
  tags: [String],
  category: String,
  priority: String,
  suggestedAgentId: Number,
  confidence: Number,
  appliedAt: Date,
  appliedBy: String
});

const ticketSchema = new mongoose.Schema({
  referenceCode: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  workspaceId: {
    type: Number,
    required: true,
    index: true
  },
  workspaceKey: {
    type: String,
    required: true,
    index: true
  },
  // Requester info
  userEmail: { type: String, required: true },
  subject: { type: String, required: true },
  description: { type: String, required: true },
  type: {
    type: String,
    enum: ['P', 'Q', 'R', 'S'],
    required: true
  },
  status: {
    type: String,
    enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED'],
    default: 'OPEN'
  },
  priority: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
    default: 'MEDIUM'
  },
  category: { type: String, default: null },
  tags: [String],
  // Assignment
  assignedAgentId: { type: Number, default: null },
  assignedAgentName: { type: String, default: null },
  assignedAgentEmail: { type: String, default: null },
  assignedAt: { type: Date, default: null },
  // Conversation
  messages: [messageSchema],
  // Attachments (ticket-level)
  attachments: [attachmentSchema],
  // Event history
  events: [eventSchema],
  // AI
  aiSuggestion: aiSuggestionSchema,
  // Metadata
  closedAt: { type: Date, default: null },
  resolvedAt: { type: Date, default: null }
}, {
  timestamps: true
});

// Indexes for filtering
ticketSchema.index({ workspaceId: 1, status: 1 });
ticketSchema.index({ workspaceId: 1, type: 1 });
ticketSchema.index({ workspaceId: 1, priority: 1 });
ticketSchema.index({ workspaceId: 1, assignedAgentId: 1 });
ticketSchema.index({ workspaceId: 1, createdAt: -1 });

module.exports = mongoose.model('Ticket', ticketSchema);
