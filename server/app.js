const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { env } = require('./config/env');
const { getDBStatus } = require('./config/db');
const { apiLimiter } = require('./middleware/rateLimiter');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const resumeRoutes = require('./routes/resumeRoutes');
const analysisRoutes = require('./routes/analysisRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const assistantRoutes = require('./routes/assistantRoutes');
const profileRoutes = require('./routes/profileRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();

// Trust proxy headers when deployed behind Render / reverse proxies (needed for accurate rate-limiting IP)
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Explicit origin allowlist CORS — never wildcard in production
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server, curl, or same-origin requests with no Origin header
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (env.clientOrigins.includes(normalized)) {
        return callback(null, true);
      }
      // Allow Vite local preview / dev ports in non-production
      if (!env.isProd && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(normalized)) {
        return callback(null, true);
      }
      return callback(new Error('CORS_NOT_ALLOWED'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body parsing limits
app.use(express.json({ limit: '512kb' }));
app.use(express.urlencoded({ extended: false, limit: '256kb' }));

// Global rate limiter for API routes
app.use('/api', apiLimiter);

// Safe request logging (no request bodies, passwords, tokens, or resume content logged)
if (!env.isTest) {
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      console.log(`[http] ${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${duration}ms`);
    });
    next();
  });
}

// Health endpoint (safe, public, no secrets exposed)
app.get('/api/health', (_req, res) => {
  const dbStatus = getDBStatus();
  const isHealthy = dbStatus === 'connected';
  res.status(isHealthy || !env.isProd ? 200 : 503).json({
    success: true,
    service: 'resumate-api',
    status: isHealthy ? 'healthy' : 'degraded',
    database: dbStatus,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Root ping
app.get('/', (_req, res) => {
  res.status(200).json({
    name: 'Resumate API',
    tagline: 'Your Career. Your Story. Your Best Resume.',
    health: '/api/health',
  });
});

// Feature routers
app.use('/api/auth', authRoutes);
app.use('/api/resumes', resumeRoutes);
app.use('/api/analyses', analysisRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/dashboard', dashboardRoutes);

// 404 & centralized error handler
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
