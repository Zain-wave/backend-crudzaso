require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  mongoUri: process.env.DB_MONGO_URI || 'mongodb://localhost:27017/supcrud_mongo',
  postgresUri: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET || 'supcrud-secret-key-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY
  },
  mail: {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  },
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  ownerEmailDomain: process.env.OWNER_EMAIL_DOMAIN || '@crudzaso.com',
  otp: {
    expiryMinutes: 15,
    digits: 6
  }
};
