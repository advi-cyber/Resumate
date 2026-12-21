const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const parseOrigins = (value) => {
  if (!value) return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: Number.parseInt(process.env.PORT, 10) || 5000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/resumate',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'resumate-dev-only-insecure-secret-change-in-prod'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
  clientOrigins: parseOrigins(process.env.CLIENT_URL),
  rateLimitWindowMs: Number.parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  rateLimitMax: Number.parseInt(process.env.RATE_LIMIT_MAX, 10) || 150,
  authRateLimitMax: Number.parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 25,
  maxPdfSizeBytes: Number.parseInt(process.env.MAX_PDF_SIZE_BYTES, 10) || 5 * 1024 * 1024,
  ollamaEnabled: String(process.env.OLLAMA_ENABLED || 'false').toLowerCase() === 'true',
  ollamaBaseUrl: (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/+$/, ''),
  ollamaModel: process.env.OLLAMA_MODEL || 'llama3.2',
};

const validateEnv = () => {
  if (env.isProd) {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET must be set to a strong string (at least 32 characters) in production.');
    }
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI must be set in production.');
    }
    if (env.clientOrigins.includes('*')) {
      throw new Error('Wildcard CORS origin (*) is not allowed in production. Set explicit CLIENT_URL origins.');
    }
  }
};

module.exports = { env, validateEnv };
