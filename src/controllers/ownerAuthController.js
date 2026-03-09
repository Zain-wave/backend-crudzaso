const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Owner } = require('../models/sql/index');
const config = require('../config');
const { successResponse, errorResponse } = require('../utils/response');

const ownerDomain = (config.ownerEmailDomain || '@crudzaso.com').toLowerCase();

const register = async (req, res) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password || !name) {
      return errorResponse(res, 'email, password y name son requeridos', 400);
    }
    if (!email.toLowerCase().endsWith(ownerDomain)) {
      return errorResponse(res, `El correo debe tener dominio ${ownerDomain}`, 400);
    }
    const exists = await Owner.findOne({ where: { email: email.toLowerCase() } });
    if (exists) return errorResponse(res, 'El correo ya está registrado', 409);

    const hashed = await bcrypt.hash(password, 12);
    const owner = await Owner.create({ email: email.toLowerCase(), password: hashed, name });

    const token = jwt.sign(
      { id: owner.id, email: owner.email, name: owner.name, type: 'owner' },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    );
    return successResponse(res, { token, owner: { id: owner.id, email: owner.email, name: owner.name } }, 'Owner registrado', 201);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return errorResponse(res, 'email y password requeridos', 400);
    if (!email.toLowerCase().endsWith(ownerDomain)) {
      return errorResponse(res, `El correo debe tener dominio ${ownerDomain}`, 400);
    }
    const owner = await Owner.findOne({ where: { email: email.toLowerCase() } });
    if (!owner || !owner.isActive) return errorResponse(res, 'Credenciales inválidas', 401);

    const match = await bcrypt.compare(password, owner.password);
    if (!match) return errorResponse(res, 'Credenciales inválidas', 401);

    const token = jwt.sign(
      { id: owner.id, email: owner.email, name: owner.name, type: 'owner' },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    );
    return successResponse(res, { token, owner: { id: owner.id, email: owner.email, name: owner.name } }, 'Login exitoso');
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

const me = async (req, res) => {
  try {
    const owner = await Owner.findByPk(req.user.id, { attributes: { exclude: ['password'] } });
    if (!owner) return errorResponse(res, 'Owner no encontrado', 404);
    return successResponse(res, owner);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

module.exports = { register, login, me };
