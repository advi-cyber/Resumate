const { env } = require('../config/env');
const ApiError = require('../utils/ApiError');

const notFoundHandler = (req, _res, next) => {
  next(new ApiError(404, `Endpoint not found: ${req.method} ${req.originalUrl}`));
};

const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'An unexpected server error occurred.';
  let details = err.details || null;

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier format.';
    details = null;
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'resource';
    message = `A record with this ${field} already exists.`;
    details = null;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed.';
    details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // Multer upload errors
  if (err.name === 'MulterError') {
    statusCode = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `Uploaded file exceeds the maximum allowed size of ${Math.round(env.maxPdfSizeBytes / (1024 * 1024))}MB.`
        : 'File upload error. Please upload a valid PDF file.';
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON in request body.';
  }

  // CORS rejection
  if (err.message === 'CORS_NOT_ALLOWED') {
    statusCode = 403;
    message = 'Cross-origin request blocked by CORS policy.';
  }

  if (statusCode >= 500 && !env.isTest) {
    console.error(`[error] ${statusCode} - ${err.name}: ${err.message}`);
    if (!env.isProd && err.stack) {
      console.error(err.stack);
    }
  }

  // Never leak stack traces or internal details on 500s in production
  const safeMessage =
    statusCode >= 500 && env.isProd
      ? 'An internal server error occurred. Please try again later.'
      : message;

  const payload = {
    success: false,
    message: safeMessage,
  };

  if (details) {
    payload.details = details;
  }

  res.status(statusCode).json(payload);
};

module.exports = { errorHandler, notFoundHandler };
