const mongoose = require('mongoose');

const recommendationSchema = new mongoose.Schema(
  {
    category: { type: String, required: true },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    title: { type: String, required: true },
    description: { type: String, required: true },
  },
  { _id: false }
);

const analysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      default: null,
    },
    sourceType: {
      type: String,
      enum: ['resume', 'pdf', 'text'],
      default: 'resume',
    },
    resumeTitle: {
      type: String,
      trim: true,
      maxlength: 150,
      default: 'Uploaded Resume',
    },
    jobTitle: {
      type: String,
      trim: true,
      maxlength: 150,
      default: 'Target Role',
    },
    jobDescription: {
      type: String,
      required: true,
      maxlength: 25000,
    },
    overallScore: { type: Number, required: true, min: 0, max: 100 },
    keywordScore: { type: Number, required: true, min: 0, max: 100 },
    skillScore: { type: Number, required: true, min: 0, max: 100 },
    similarityScore: { type: Number, required: true, min: 0, max: 100 },
    completenessScore: { type: Number, required: true, min: 0, max: 100 },
    formattingScore: { type: Number, required: true, min: 0, max: 100 },
    matchedKeywords: { type: [String], default: [] },
    missingKeywords: { type: [String], default: [] },
    matchedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    sectionBreakdown: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    formattingChecks: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    recommendations: {
      type: [recommendationSchema],
      default: [],
    },
    weights: {
      keyword: { type: Number, default: 0.35 },
      skill: { type: Number, default: 0.30 },
      similarity: { type: Number, default: 0.20 },
      completeness: { type: Number, default: 0.10 },
      formatting: { type: Number, default: 0.05 },
    },
    metrics: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

analysisSchema.index({ userId: 1, createdAt: -1 });
analysisSchema.index({ userId: 1, resumeId: 1 });

module.exports = mongoose.model('Analysis', analysisSchema);
