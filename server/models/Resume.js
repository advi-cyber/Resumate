const mongoose = require('mongoose');

const DEFAULT_SECTION_ORDER = [
  'summary',
  'education',
  'skills',
  'experience',
  'projects',
  'certifications',
  'achievements',
  'languages',
];

const VALID_TEMPLATES = [
  'classic-professional',
  'modern-developer',
  'minimal-graduate',
  'technical-professional',
];

const educationItemSchema = new mongoose.Schema(
  {
    institution: { type: String, trim: true, maxlength: 150, default: '' },
    degree: { type: String, trim: true, maxlength: 150, default: '' },
    fieldOfStudy: { type: String, trim: true, maxlength: 120, default: '' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    startDate: { type: String, trim: true, maxlength: 40, default: '' },
    endDate: { type: String, trim: true, maxlength: 40, default: '' },
    gpa: { type: String, trim: true, maxlength: 30, default: '' },
    highlights: [{ type: String, trim: true, maxlength: 300 }],
  },
  { _id: false }
);

const skillGroupSchema = new mongoose.Schema(
  {
    category: { type: String, trim: true, maxlength: 80, default: 'Technical Skills' },
    items: [{ type: String, trim: true, maxlength: 60 }],
  },
  { _id: false }
);

const experienceItemSchema = new mongoose.Schema(
  {
    company: { type: String, trim: true, maxlength: 150, default: '' },
    position: { type: String, trim: true, maxlength: 150, default: '' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    startDate: { type: String, trim: true, maxlength: 40, default: '' },
    endDate: { type: String, trim: true, maxlength: 40, default: '' },
    current: { type: Boolean, default: false },
    bullets: [{ type: String, trim: true, maxlength: 600 }],
  },
  { _id: false }
);

const projectItemSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 150, default: '' },
    role: { type: String, trim: true, maxlength: 100, default: '' },
    technologies: [{ type: String, trim: true, maxlength: 60 }],
    link: { type: String, trim: true, maxlength: 300, default: '' },
    github: { type: String, trim: true, maxlength: 300, default: '' },
    startDate: { type: String, trim: true, maxlength: 40, default: '' },
    endDate: { type: String, trim: true, maxlength: 40, default: '' },
    bullets: [{ type: String, trim: true, maxlength: 600 }],
  },
  { _id: false }
);

const certificationItemSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 150, default: '' },
    issuer: { type: String, trim: true, maxlength: 150, default: '' },
    date: { type: String, trim: true, maxlength: 40, default: '' },
    credentialId: { type: String, trim: true, maxlength: 100, default: '' },
    link: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { _id: false }
);

const languageItemSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 60, default: '' },
    proficiency: { type: String, trim: true, maxlength: 40, default: 'Professional' },
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Resume title is required'],
      trim: true,
      maxlength: [120, 'Resume title cannot exceed 120 characters'],
    },
    targetRole: {
      type: String,
      trim: true,
      maxlength: [120, 'Target role cannot exceed 120 characters'],
      default: '',
    },
    personalInformation: {
      fullName: { type: String, trim: true, maxlength: 100, default: '' },
      headline: { type: String, trim: true, maxlength: 140, default: '' },
      email: { type: String, trim: true, maxlength: 120, default: '' },
      phone: { type: String, trim: true, maxlength: 40, default: '' },
      location: { type: String, trim: true, maxlength: 120, default: '' },
      linkedin: { type: String, trim: true, maxlength: 300, default: '' },
      github: { type: String, trim: true, maxlength: 300, default: '' },
      portfolio: { type: String, trim: true, maxlength: 300, default: '' },
    },
    professionalSummary: {
      type: String,
      trim: true,
      maxlength: [2000, 'Professional summary cannot exceed 2000 characters'],
      default: '',
    },
    education: { type: [educationItemSchema], default: [] },
    skills: { type: [skillGroupSchema], default: [] },
    experience: { type: [experienceItemSchema], default: [] },
    projects: { type: [projectItemSchema], default: [] },
    certifications: { type: [certificationItemSchema], default: [] },
    achievements: {
      type: [{ type: String, trim: true, maxlength: 500 }],
      default: [],
    },
    languages: { type: [languageItemSchema], default: [] },
    sectionOrder: {
      type: [String],
      default: () => [...DEFAULT_SECTION_ORDER],
    },
    selectedTemplate: {
      type: String,
      enum: VALID_TEMPLATES,
      default: 'classic-professional',
    },
    completionPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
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

resumeSchema.index({ userId: 1, updatedAt: -1 });
resumeSchema.index({ userId: 1, title: 'text', targetRole: 'text' });

const calculateCompletion = (resume) => {
  const pi = resume.personalInformation || {};
  let score = 0;

  if (pi.fullName && pi.fullName.trim()) score += 10;
  if (pi.email && pi.email.trim()) score += 5;
  if (pi.phone && pi.phone.trim()) score += 5;
  if (pi.location && pi.location.trim()) score += 5;
  if ((pi.linkedin && pi.linkedin.trim()) || (pi.github && pi.github.trim()) || (pi.portfolio && pi.portfolio.trim())) {
    score += 5;
  }
  if (resume.professionalSummary && resume.professionalSummary.trim().length >= 30) score += 12;
  if (Array.isArray(resume.education) && resume.education.some((e) => e.institution || e.degree)) score += 13;
  if (Array.isArray(resume.skills) && resume.skills.some((g) => Array.isArray(g.items) && g.items.length > 0)) {
    score += 13;
  }
  if (Array.isArray(resume.experience) && resume.experience.some((e) => e.company || e.position)) score += 12;
  if (Array.isArray(resume.projects) && resume.projects.some((p) => p.name)) score += 10;
  if (Array.isArray(resume.certifications) && resume.certifications.some((c) => c.name)) score += 4;
  if (Array.isArray(resume.achievements) && resume.achievements.some((a) => a && a.trim())) score += 3;
  if (Array.isArray(resume.languages) && resume.languages.some((l) => l.name)) score += 3;

  return Math.min(100, Math.round(score));
};

resumeSchema.pre('save', function updateCompletion(next) {
  this.completionPercentage = calculateCompletion(this);
  next();
});

const Resume = mongoose.model('Resume', resumeSchema);
Resume.DEFAULT_SECTION_ORDER = DEFAULT_SECTION_ORDER;
Resume.VALID_TEMPLATES = VALID_TEMPLATES;
Resume.calculateCompletion = calculateCompletion;

module.exports = Resume;
