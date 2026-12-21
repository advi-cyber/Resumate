const { improveText, buildSummaryDrafts } = require('../services/writingAssistantService');
const { getOllamaStatus } = require('../services/ollamaService');
const asyncHandler = require('../utils/asyncHandler');

const status = asyncHandler(async (_req, res) => {
  const info = await getOllamaStatus();
  res.status(200).json({
    success: true,
    data: info,
  });
});

const improve = asyncHandler(async (req, res) => {
  const { text, sectionType, mode, useOllama } = req.body;
  const result = await improveText({ text, sectionType, mode, useOllama });

  res.status(200).json({
    success: true,
    data: result,
  });
});

const summary = asyncHandler(async (req, res) => {
  const { role, level, skills, highlight, useOllama } = req.body;
  const result = await buildSummaryDrafts({ role, level, skills, highlight, useOllama });

  res.status(200).json({
    success: true,
    data: result,
  });
});

module.exports = { status, improve, summary };
