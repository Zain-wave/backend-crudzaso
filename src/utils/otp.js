const crypto = require('crypto');
const config = require('../config');

const generateOTPCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const getOTPExpiry = () => {
  const expiry = new Date();
  expiry.setMinutes(expiry.getMinutes() + (config.otp.expiryMinutes || 15));
  return expiry;
};

const MAX_OTP_ATTEMPTS = 5;

module.exports = {
  generateOTPCode,
  getOTPExpiry,
  MAX_OTP_ATTEMPTS
};
