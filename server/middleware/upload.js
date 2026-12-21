const multer = require('multer');
const path = require('path');
const { env } = require('../config/env');
const ApiError = require('../utils/ApiError');

// Process PDFs strictly in memory — never persist uploads to Render's ephemeral disk.
const storage = multer.memoryStorage();

const pdfFileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const allowedMimes = ['application/pdf', 'application/x-pdf'];

  if (ext !== '.pdf' || !allowedMimes.includes(file.mimetype)) {
    return cb(new ApiError(400, 'Only PDF files (.pdf) are allowed. Please select a valid PDF document.'));
  }

  return cb(null, true);
};

const pdfUpload = multer({
  storage,
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: env.maxPdfSizeBytes,
    files: 1,
  },
});

module.exports = { pdfUpload };
