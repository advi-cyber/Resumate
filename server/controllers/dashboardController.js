const Resume = require('../models/Resume');
const Analysis = require('../models/Analysis');
const asyncHandler = require('../utils/asyncHandler');

const getDashboardStats = asyncHandler(async (req, res) => {
  const userId = req.userId;

  const [resumes, analyses, totalResumes, totalAnalyses] = await Promise.all([
    Resume.find({ userId }).sort({ updatedAt: -1 }).limit(5),
    Analysis.find({ userId })
      .sort({ createdAt: -1 })
      .limit(8)
      .select('resumeTitle jobTitle overallScore keywordScore skillScore similarityScore createdAt sourceType'),
    Resume.countDocuments({ userId }),
    Analysis.countDocuments({ userId }),
  ]);

  const [completionAgg, scoreAgg] = await Promise.all([
    Resume.aggregate([
      { $match: { userId } },
      { $group: { _id: null, avgCompletion: { $avg: '$completionPercentage' } } },
    ]),
    Analysis.aggregate([
      { $match: { userId } },
      { $group: { _id: null, avgScore: { $avg: '$overallScore' }, bestScore: { $max: '$overallScore' } } },
    ]),
  ]);

  const avgCompletion = completionAgg[0] ? Math.round(completionAgg[0].avgCompletion) : 0;
  const avgScore = scoreAgg[0] ? Math.round(scoreAgg[0].avgScore) : null;
  const bestScore = scoreAgg[0] ? Math.round(scoreAgg[0].bestScore) : null;

  const scoreTrend = [...analyses]
    .reverse()
    .map((item) => ({
      id: item._id,
      label: item.jobTitle.length > 16 ? `${item.jobTitle.slice(0, 15)}…` : item.jobTitle,
      score: item.overallScore,
      keywords: item.keywordScore,
      skills: item.skillScore,
      date: item.createdAt,
    }));

  res.status(200).json({
    success: true,
    data: {
      totalResumes,
      totalAnalyses,
      avgCompletion,
      avgScore,
      bestScore,
      recentResumes: resumes,
      recentAnalyses: analyses.slice(0, 5),
      scoreTrend,
    },
  });
});

module.exports = { getDashboardStats };
