const { parsePdfBuffer } = require('../services/pdfParserService');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const uploadAndParseResume = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    throw new ApiError(400, 'Please attach a PDF resume file under the "resume" field.');
  }

  const result = await parsePdfBuffer(req.file.buffer, req.file.originalname);

  res.status(200).json({
    success: true,
    message: 'PDF parsed in memory. Please review and verify the extracted details before saving.',
    data: result,
  });
});

module.exports = { uploadAndParseResume };
