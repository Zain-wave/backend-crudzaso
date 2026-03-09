const nodemailer = require('nodemailer');
const config = require('../config');

let transporter = null;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.mail.host,
      port: parseInt(config.mail.port) || 587,
      secure: false,
      auth: {
        user: config.mail.user,
        pass: config.mail.pass
      }
    });
  }
  return transporter;
};

const sendTicketCreated = async ({ to, referenceCode, subject, workspaceName }) => {
  const t = getTransporter();
  await t.sendMail({
    from: `"SupCrud by Crudzaso" <${config.mail.user}>`,
    to,
    subject: `Tu ticket fue creado - ${referenceCode}`,
    html: `
      <h2>¡Ticket creado exitosamente!</h2>
      <p>Tu solicitud ha sido registrada en <strong>${workspaceName}</strong>.</p>
      <p><strong>Asunto:</strong> ${subject}</p>
      <p><strong>Código de referencia:</strong> <code style="font-size:1.2em;background:#f0f0f0;padding:4px 8px;border-radius:4px;">${referenceCode}</code></p>
      <p>Guarda este código para consultar el estado de tu ticket en cualquier momento.</p>
      <hr/>
      <small>SupCrud by Crudzaso</small>
    `
  });
};

const sendOTP = async ({ to, otp, referenceCode }) => {
  const t = getTransporter();
  await t.sendMail({
    from: `"SupCrud by Crudzaso" <${config.mail.user}>`,
    to,
    subject: `Código de verificación - Ticket ${referenceCode}`,
    html: `
      <h2>Código de verificación</h2>
      <p>Tu código OTP para acceder al ticket <strong>${referenceCode}</strong> es:</p>
      <p style="font-size:2em;font-weight:bold;letter-spacing:8px;background:#f0f0f0;padding:16px;border-radius:8px;text-align:center;">${otp}</p>
      <p>Este código expira en <strong>15 minutos</strong> y solo puede usarse una vez.</p>
      <hr/>
      <small>SupCrud by Crudzaso</small>
    `
  });
};

const sendInvitation = async ({ to, workspaceName, token, role }) => {
  const t = getTransporter();
  const link = `${config.frontendUrl}/invite/accept?token=${token}`;
  await t.sendMail({
    from: `"SupCrud by Crudzaso" <${config.mail.user}>`,
    to,
    subject: `Invitación al workspace ${workspaceName}`,
    html: `
      <h2>Has sido invitado/a</h2>
      <p>Tienes una invitación para unirte a <strong>${workspaceName}</strong> como <strong>${role}</strong>.</p>
      <p><a href="${link}" style="background:#4f46e5;color:white;padding:10px 20px;border-radius:6px;text-decoration:none;">Aceptar invitación</a></p>
      <p>Este enlace expira en 48 horas.</p>
      <hr/>
      <small>SupCrud by Crudzaso</small>
    `
  });
};

module.exports = { sendTicketCreated, sendOTP, sendInvitation };
