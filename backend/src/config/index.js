require('dotenv').config();

const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 4000,
  appUrl: process.env.APP_URL || 'http://localhost:4000',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',

  jwt: {
    secret: (() => {
      const s = process.env.JWT_SECRET;
      if (!s && process.env.NODE_ENV === 'production') {
        throw new Error('JWT_SECRET environment variable is required in production');
      }
      return s || (console.warn('WARNING: Using insecure fallback JWT_SECRET for development'), 'dev-jwt-secret');
    })(),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  database: {
    url: process.env.DATABASE_URL,
  },

  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    prefix: process.env.REDIS_PREFIX || 'ecommerce:',
  },

  mail: {
    host: process.env.MAIL_HOST || 'localhost',
    port: parseInt(process.env.MAIL_PORT, 10) || 1025,
    user: process.env.MAIL_USERNAME || '',
    pass: process.env.MAIL_PASSWORD || '',
    from: process.env.MAIL_FROM || 'noreply@ecommerce.local',
  },

  upload: {
    driver: process.env.UPLOAD_DRIVER || 'local',
    maxFileSize: 500 * 1024 * 1024,
    allowedExtensions: {
      pdf: ['.pdf'],
      video: ['.mp4', '.avi', '.mov', '.mkv', '.webm'],
      course: ['.mp4', '.pdf', '.zip'],
      audio: ['.mp3', '.wav', '.ogg', '.flac'],
      software: ['.exe', '.msi', '.dmg', '.zip', '.tar.gz'],
      license: ['.txt', '.json', '.xml', '.lic'],
      ebook: ['.pdf', '.epub', '.mobi'],
      template: ['.zip', '.tar.gz', '.rar'],
    },
  },

  payment: {
    defaultDriver: process.env.PAYMENT_DRIVER || 'manual',
  },
};

module.exports = config;
