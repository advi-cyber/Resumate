const Resume = require('../models/Resume');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const listResumes = asyncHandler(async (req, res) => {
  const search = String(req.query.search || '').trim();
  const sortParam = String(req.query.sort || 'updatedAt');
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));

  const filter = { userId: req.userId };
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { targetRole: regex }, { 'personalInformation.fullName': regex }];
  }

  const allowedSorts = {
    updatedAt: { updatedAt: -1 },
    createdAt: { createdAt: -1 },
    title: { title: 1 },
    completion: { completionPercentage: -1 },
  };
  const sort = allowedSorts[sortParam] || allowedSorts.updatedAt;

  const [resumes, total] = await Promise.all([
    Resume.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Resume.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      resumes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

const createResume = asyncHandler(async (req, res) => {
  // Never trust userId from request body; always bind to verified req.userId.
  const resume = await Resume.create({
    ...req.body,
    userId: req.userId,
  });

  res.status(201).json({
    success: true,
    message: 'Resume created successfully.',
    data: { resume },
  });
});

const getResumeById = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, userId: req.userId });
  if (!resume) {
    throw new ApiError(404, 'Resume not found.');
  }

  res.status(200).json({
    success: true,
    data: { resume },
  });
});

const updateResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, userId: req.userId });
  if (!resume) {
    throw new ApiError(404, 'Resume not found.');
  }

  const fields = [
    'title',
    'targetRole',
    'personalInformation',
    'professionalSummary',
    'education',
    'skills',
    'experience',
    'projects',
    'certifications',
    'achievements',
    'languages',
    'sectionOrder',
    'selectedTemplate',
  ];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      resume[field] = req.body[field];
    }
  }

  await resume.save();

  res.status(200).json({
    success: true,
    message: 'Resume saved successfully.',
    data: { resume },
  });
});

const deleteResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!resume) {
    throw new ApiError(404, 'Resume not found.');
  }

  res.status(200).json({
    success: true,
    message: 'Resume deleted successfully.',
  });
});

const duplicateResume = asyncHandler(async (req, res) => {
  const source = await Resume.findOne({ _id: req.params.id, userId: req.userId });
  if (!source) {
    throw new ApiError(404, 'Resume not found.');
  }

  const copyData = source.toObject();
  delete copyData._id;
  delete copyData.createdAt;
  delete copyData.updatedAt;
  delete copyData.__v;

  const baseTitle = source.title.replace(/\s*\(Copy(?:\s+\d+)?\)$/i, '').slice(0, 108);
  copyData.title = `${baseTitle} (Copy)`;
  copyData.userId = req.userId;

  const duplicate = await Resume.create(copyData);

  res.status(201).json({
    success: true,
    message: 'Resume duplicated successfully.',
    data: { resume: duplicate },
  });
});

module.exports = {
  listResumes,
  createResume,
  getResumeById,
  updateResume,
  deleteResume,
  duplicateResume,
};
