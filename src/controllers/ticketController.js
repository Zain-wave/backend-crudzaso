const Ticket = require('../models/mongo/Ticket');
const { Workspace, WorkspaceMember, User } = require('../models/sql/index');
const { generateReferenceCode } = require('../utils/referenceCode');
const { sendTicketCreated } = require('../services/emailService');
const { uploadFile } = require('../services/cloudinaryService');
const { analyzeTicket } = require('../services/aiService');
const { WorkspaceAddOn, AddOn } = require('../models/sql/AddOn');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/response');

// ---- Public: Create ticket (from widget) ----
const createTicket = async (req, res) => {
  try {
    const { workspaceKey } = req.params;
    const { email, subject, description, type } = req.body;

    if (!email || !subject || !description || !type) {
      return errorResponse(res, 'email, subject, description y type son requeridos', 400);
    }
    if (!['P', 'Q', 'R', 'S'].includes(type)) {
      return errorResponse(res, 'type debe ser P, Q, R o S', 400);
    }

    const workspace = await Workspace.findOne({ where: { workspaceKey: workspaceKey.toLowerCase(), status: 'ACTIVE' } });
    if (!workspace) return errorResponse(res, 'Workspace no encontrado o suspendido', 404);

    const referenceCode = await generateReferenceCode(workspace.workspaceKey);

    const ticket = await Ticket.create({
      referenceCode,
      workspaceId: workspace.id,
      workspaceKey: workspace.workspaceKey,
      userEmail: email.toLowerCase(),
      subject,
      description,
      type,
      events: [{
        type: 'CREATED',
        actorType: 'USER',
        actorEmail: email.toLowerCase(),
        metadata: { subject, type }
      }]
    });

    // Try AI on creation if addon active and mode is AUTO
    try {
      const aiAddon = await AddOn.findOne({ where: { key: 'ai_assist', isAvailable: true } });
      if (aiAddon) {
        const wa = await WorkspaceAddOn.findOne({ where: { workspaceId: workspace.id, addonId: aiAddon.id, isActive: true } });
        if (wa) {
          const agents = await WorkspaceMember.findAll({
            where: { workspaceId: workspace.id, isActive: true },
            include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email'] }]
          });
          const agentList = agents.map(m => ({
            id: m.userId, name: m.user.name, email: m.user.email,
            handledTypes: m.handledTypes, handledCategories: m.handledCategories
          }));

          const suggestion = await analyzeTicket({ subject, description, type }, agentList);
          ticket.aiSuggestion = suggestion;

          const aiConfig = wa.config || {};
          const mode = aiConfig.mode || 'APPROVAL';
          const threshold = aiConfig.confidenceThreshold || 0.8;
          const autoAssign = aiConfig.autoAssignEnabled !== false;

          if (mode === 'AUTO' && suggestion.confidence >= threshold) {
            // Apply automatically
            if (suggestion.tags?.length) ticket.tags = suggestion.tags;
            if (suggestion.category) ticket.category = suggestion.category;
            if (suggestion.priority) ticket.priority = suggestion.priority;
            if (autoAssign && suggestion.suggestedAgentId) {
              const agentUser = agentList.find(a => a.id === suggestion.suggestedAgentId);
              if (agentUser) {
                ticket.assignedAgentId = agentUser.id;
                ticket.assignedAgentName = agentUser.name;
                ticket.assignedAgentEmail = agentUser.email;
                ticket.assignedAt = new Date();
                ticket.status = 'IN_PROGRESS';
              }
            }
            ticket.events.push({
              type: 'AI_APPLIED',
              actorType: 'AI',
              metadata: { suggestion, mode: 'AUTO' }
            });
          } else {
            ticket.events.push({
              type: 'AI_SUGGESTED',
              actorType: 'AI',
              metadata: { suggestion }
            });
          }
          await ticket.save();
        }
      }
    } catch (aiErr) {
      console.error('AI analysis failed:', aiErr.message);
    }

    // Send confirmation email (non-blocking)
    try {
      await sendTicketCreated({ to: email, referenceCode, subject, workspaceName: workspace.name });
    } catch (mailErr) {
      console.error('Email send failed:', mailErr.message);
    }

    return successResponse(res, { referenceCode, ticketId: ticket._id }, 'Ticket creado exitosamente', 201);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// ---- Workspace: List tickets with filters + pagination ----
const listTickets = async (req, res) => {
  try {
    const { status, type, priority, agentId, dateFrom, dateTo, page = 1, limit = 20 } = req.query;
    const query = { workspaceId: req.user.workspaceId };

    if (status) query.status = status;
    if (type) query.type = type;
    if (priority) query.priority = priority;
    if (agentId) query.assignedAgentId = parseInt(agentId);
    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
      if (dateTo) query.createdAt.$lte = new Date(dateTo);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [tickets, total] = await Promise.all([
      Ticket.find(query)
        .select('-messages -events -attachments')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Ticket.countDocuments(query)
    ]);

    return paginatedResponse(res, tickets, {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit))
    });
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// ---- Workspace: Get ticket detail ----
const getTicket = async (req, res) => {
  try {
    const { referenceCode } = req.params;
    const ticket = await Ticket.findOne({ referenceCode, workspaceId: req.user.workspaceId });
    if (!ticket) return errorResponse(res, 'Ticket no encontrado', 404);
    return successResponse(res, ticket);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// ---- Workspace: Update status ----
const updateStatus = async (req, res) => {
  try {
    const { referenceCode } = req.params;
    const { status } = req.body;
    const validStatuses = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED'];
    if (!validStatuses.includes(status)) return errorResponse(res, 'Estado inválido', 400);

    const ticket = await Ticket.findOne({ referenceCode, workspaceId: req.user.workspaceId });
    if (!ticket) return errorResponse(res, 'Ticket no encontrado', 404);

    const prevStatus = ticket.status;
    ticket.status = status;
    if (status === 'RESOLVED') ticket.resolvedAt = new Date();
    if (status === 'CLOSED') ticket.closedAt = new Date();
    ticket.events.push({
      type: 'STATUS_CHANGED',
      actorType: 'AGENT',
      actorEmail: req.user.email,
      actorName: req.user.name,
      metadata: { from: prevStatus, to: status }
    });
    await ticket.save();
    return successResponse(res, ticket, 'Estado actualizado');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// ---- Workspace: Assign agent ----
const assignAgent = async (req, res) => {
  try {
    const { referenceCode } = req.params;
    const { agentId } = req.body;

    const ticket = await Ticket.findOne({ referenceCode, workspaceId: req.user.workspaceId });
    if (!ticket) return errorResponse(res, 'Ticket no encontrado', 404);

    if (agentId) {
      const member = await WorkspaceMember.findOne({
        where: { userId: agentId, workspaceId: req.user.workspaceId, isActive: true },
        include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email'] }]
      });
      if (!member) return errorResponse(res, 'Agente no encontrado en workspace', 404);

      const prevAgent = ticket.assignedAgentName || 'Sin asignar';
      ticket.assignedAgentId = agentId;
      ticket.assignedAgentName = member.user.name;
      ticket.assignedAgentEmail = member.user.email;
      ticket.assignedAt = new Date();
      if (ticket.status === 'OPEN') ticket.status = 'IN_PROGRESS';
      ticket.events.push({
        type: 'ASSIGNED',
        actorType: 'AGENT',
        actorEmail: req.user.email,
        actorName: req.user.name,
        metadata: { agentId, agentName: member.user.name, from: prevAgent }
      });
    } else {
      // Unassign
      ticket.assignedAgentId = null;
      ticket.assignedAgentName = null;
      ticket.assignedAgentEmail = null;
      ticket.assignedAt = null;
      ticket.events.push({
        type: 'UNASSIGNED',
        actorType: 'AGENT',
        actorEmail: req.user.email,
        actorName: req.user.name,
        metadata: {}
      });
    }
    await ticket.save();
    return successResponse(res, ticket, 'Agente actualizado');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// ---- Workspace: Reply to ticket ----
const replyTicket = async (req, res) => {
  try {
    const { referenceCode } = req.params;
    const { content } = req.body;
    if (!content) return errorResponse(res, 'content requerido', 400);

    const ticket = await Ticket.findOne({ referenceCode, workspaceId: req.user.workspaceId });
    if (!ticket) return errorResponse(res, 'Ticket no encontrado', 404);

    ticket.messages.push({
      senderType: 'AGENT',
      senderEmail: req.user.email,
      senderName: req.user.name,
      content
    });
    ticket.events.push({
      type: 'REPLIED',
      actorType: 'AGENT',
      actorEmail: req.user.email,
      actorName: req.user.name,
      metadata: { preview: content.substring(0, 100) }
    });
    await ticket.save();
    return successResponse(res, ticket, 'Respuesta enviada');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// ---- Workspace: Upload attachment to ticket (requires addon) ----
const uploadAttachment = async (req, res) => {
  try {
    const { referenceCode } = req.params;
    if (!req.file) return errorResponse(res, 'Archivo requerido', 400);

    const ticket = await Ticket.findOne({ referenceCode, workspaceId: req.user.workspaceId });
    if (!ticket) return errorResponse(res, 'Ticket no encontrado', 404);

    const result = await uploadFile(req.file.buffer, { originalFilename: req.file.originalname });

    const attachment = {
      publicId: result.public_id,
      url: result.secure_url,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size
    };
    ticket.attachments.push(attachment);
    ticket.events.push({
      type: 'ATTACHMENT_ADDED',
      actorType: 'AGENT',
      actorEmail: req.user.email,
      actorName: req.user.name,
      metadata: { filename: req.file.originalname }
    });
    await ticket.save();
    return successResponse(res, attachment, 'Adjunto subido', 201);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// ---- Workspace: Apply AI suggestion ----
const applyAISuggestion = async (req, res) => {
  try {
    const { referenceCode } = req.params;
    const ticket = await Ticket.findOne({ referenceCode, workspaceId: req.user.workspaceId });
    if (!ticket) return errorResponse(res, 'Ticket no encontrado', 404);
    if (!ticket.aiSuggestion) return errorResponse(res, 'No hay sugerencia de IA disponible', 400);

    const s = ticket.aiSuggestion;
    if (s.tags?.length) ticket.tags = s.tags;
    if (s.category) ticket.category = s.category;
    if (s.priority) ticket.priority = s.priority;

    if (s.suggestedAgentId) {
      const member = await WorkspaceMember.findOne({
        where: { userId: s.suggestedAgentId, workspaceId: req.user.workspaceId, isActive: true },
        include: [{ model: User, as: 'user' }]
      });
      if (member) {
        ticket.assignedAgentId = s.suggestedAgentId;
        ticket.assignedAgentName = member.user.name;
        ticket.assignedAgentEmail = member.user.email;
        ticket.assignedAt = new Date();
      }
    }

    ticket.events.push({
      type: 'AI_APPLIED',
      actorType: 'AGENT',
      actorEmail: req.user.email,
      actorName: req.user.name,
      metadata: { appliedBy: req.user.email, suggestion: s }
    });
    await ticket.save();
    return successResponse(res, ticket, 'Sugerencia de IA aplicada');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// ---- Workspace: Re-run AI analysis ----
const runAIAnalysis = async (req, res) => {
  try {
    const { referenceCode } = req.params;
    const ticket = await Ticket.findOne({ referenceCode, workspaceId: req.user.workspaceId });
    if (!ticket) return errorResponse(res, 'Ticket no encontrado', 404);

    const agents = await WorkspaceMember.findAll({
      where: { workspaceId: req.user.workspaceId, isActive: true },
      include: [{ model: User, as: 'user' }]
    });
    const agentList = agents.map(m => ({
      id: m.userId, name: m.user.name, email: m.user.email,
      handledTypes: m.handledTypes, handledCategories: m.handledCategories
    }));

    const suggestion = await analyzeTicket({ subject: ticket.subject, description: ticket.description, type: ticket.type }, agentList);
    ticket.aiSuggestion = suggestion;
    ticket.events.push({ type: 'AI_SUGGESTED', actorType: 'AI', metadata: { suggestion } });
    await ticket.save();

    return successResponse(res, { suggestion }, 'Análisis de IA completado');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

module.exports = {
  createTicket, listTickets, getTicket, updateStatus, assignAgent,
  replyTicket, uploadAttachment, applyAISuggestion, runAIAnalysis
};
