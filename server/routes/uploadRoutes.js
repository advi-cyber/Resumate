const express = require('express');
const uploadController = require('../controllers/uploadController');
const { protect } = require('../middleware/auth');
const { pdfUpload } = require('../middleware/upload');
const { uploadLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.post(
  '/resume',
  protect,
  uploadLimiter,
  pdfUpload.single('resume'),
  uploadController.uploadAndParseResume
);

module.exports = router;
