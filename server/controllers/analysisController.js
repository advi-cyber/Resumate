const Analysis = require('../models/Analysis');
const Resume = require('../models/Resume');
const { analyzeResume } = require('../services/atsService');
const { resumeToPlainText } = require('../utils/resumeText');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const createAnalysis = asyncHandler(async (req, res) => {
  const { resumeId, resumeText, resumeData, resumeTitle, sourceType, jobTitle, jobDescription } = req.body;

  let finalText = resumeText || '';
  let structuredResume = resumeData || null;
  let finalResumeId = null;
  let finalTitle = resumeTitle || 'Uploaded Resume';
  let finalSource = sourceType || 'text';

  if (resumeId) {
    const resume = await Resume.findOne({ _id: resumeId, userId: req.userId });
    if (!resume) {
      throw new ApiError(404, 'Selected resume not found.');
    }
    structuredResume = resume.toObject();
    finalText = resumeToPlainText(structuredResume);
    finalResumeId = resume._id;
    finalTitle = resume.title;
    finalSource = 'resume';
  } else if (resumeData && !finalText) {
    finalText = resumeToPlainText(resumeData);
  }

  if (!finalText || finalText.trim().length < 20) {
    throw new ApiError(
      400,
      'Please select a saved resume with content, upload a PDF, or paste at least 20 characters of resume text.'
    );
  }

  const result = analyzeResume({
    resumeText: finalText,
    jobDescription,
    structuredResume,
  });

  const analysis = await Analysis.create({
    userId: req.userId,
    resumeId: finalResumeId,
    sourceType: finalSource,
    resumeTitle: finalTitle,
    jobTitle: jobTitle?.trim() || 'Target Role',
    jobDescription,
    ...result,
  });

  res.status(201).json({
    success: true,
    message: 'Analysis completed successfully.',
    data: { analysis },
  });
});

const listAnalyses = asyncHandler(async (req, res) => {
  const search = String(req.query.search || '').trim();
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));

  const filter = { userId: req.userId };
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ jobTitle: regex }, { resumeTitle: regex }];
  }

  const [analyses, total] = await Promise.all([
    Analysis.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Analysis.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      analyses,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

const getAnalysisById = asyncHandler(async (req, res) => {
  const analysis = await Analysis.findOne({ _id: req.params.id, userId: req.userId });
  if (!analysis) {
    throw new ApiError(404, 'Analysis report not found.');
  }

  res.status(200).json({
    success: true,
    data: { analysis },
  });
});

const deleteAnalysis = asyncHandler(async (req, res) => {
  const analysis = await Analysis.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!analysis) {
    throw new ApiError(404, 'Analysis report not found.');
  }

  res.status(200).json({
    success: true,
    message: 'Analysis report deleted.',
  });
});

module.exports = {
  createAnalysis,
  listAnalyses,
  getAnalysisById,
  deleteAnalysis,
};
