const Ticket = require('../models/mongo/Ticket');
const { OTP } = require('../models/sql/index');
const { Workspace } = require('../models/sql/index');
const { generateOTPCode, getOTPExpiry, MAX_OTP_ATTEMPTS } = require('../utils/otp');
const { sendOTP } = require('../services/emailService');
const { successResponse, errorResponse } = require('../utils/response');

// ---- Public: Basic ticket info (no auth) ----
const getPublicTicket = async (req, res) => {
  try {
    const { referenceCode } = req.params;
    const ticket = await Ticket.findOne({ referenceCode })
      .select('referenceCode status createdAt updatedAt type subject workspaceKey');
    if (!ticket) return errorResponse(res, 'Ticket no encontrado', 404);

    return successResponse(res, {
      referenceCode: ticket.referenceCode,
      status: ticket.status,
      type: ticket.type,
      subject: ticket.subject,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
      workspaceKey: ticket.workspaceKey
    });
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// ---- Public: Request OTP ----
const requestOTP = async (req, res) => {
  try {
    const { referenceCode } = req.params;
    const ticket = await Ticket.findOne({ referenceCode }).select('userEmail');
    if (!ticket) return errorResponse(res, 'Ticket no encontrado', 404);

    // Invalidate previous OTPs
    await OTP.update(
      { isValid: false },
      { where: { referenceCode, isValid: true } }
    );

    const code = generateOTPCode();
    const expiresAt = getOTPExpiry();

    await OTP.create({ referenceCode, email: ticket.userEmail, code, expiresAt });

    // Send email (non-blocking)
    try {
      await sendOTP({ to: ticket.userEmail, otp: code, referenceCode });
    } catch (mailErr) {
      console.error('OTP email failed:', mailErr.message);
    }

    return successResponse(res, {
      message: `OTP enviado al correo registrado del ticket`,
      expiresAt
    }, 'OTP enviado');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// ---- Public: Validate OTP and get full ticket ----
const validateOTP = async (req, res) => {
  try {
    const { referenceCode } = req.params;
    const { code } = req.body;
    if (!code) return errorResponse(res, 'Código OTP requerido', 400);

    const otpRecord = await OTP.findOne({
      where: { referenceCode, isValid: true },
      order: [['createdAt', 'DESC']]
    });

    if (!otpRecord) return errorResponse(res, 'No hay OTP activo para este ticket', 404);

    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await otpRecord.update({ isValid: false });
      return errorResponse(res, 'Máximo de intentos alcanzado. Solicita un nuevo OTP', 429);
    }

    if (new Date() > otpRecord.expiresAt) {
      await otpRecord.update({ isValid: false });
      return errorResponse(res, 'OTP expirado. Solicita uno nuevo', 400);
    }

    await otpRecord.increment('attempts');

    if (otpRecord.code !== code.toString()) {
      return errorResponse(res, `Código incorrecto. Intentos restantes: ${MAX_OTP_ATTEMPTS - otpRecord.attempts - 1}`, 400);
    }

    // Mark as used
    await otpRecord.update({ isValid: false, usedAt: new Date() });

    // Return full ticket
    const ticket = await Ticket.findOne({ referenceCode });
    if (!ticket) return errorResponse(res, 'Ticket no encontrado', 404);

    // Register event
    ticket.events.push({
      type: 'OTP_VALIDATED',
      actorType: 'USER',
      actorEmail: ticket.userEmail,
      metadata: { referenceCode }
    });
    await ticket.save();

    return successResponse(res, ticket, 'Acceso concedido');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

module.exports = { getPublicTicket, requestOTP, validateOTP };
