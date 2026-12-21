const { z } = require('zod');
const Resume = require('../models/Resume');

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Please enter a valid email address.')
  .max(120);

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(72, 'Password cannot exceed 72 characters.')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
  .regex(/\d/, 'Password must contain at least one number.');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: emailSchema,
  password: passwordSchema,
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required.').max(72),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  headline: z.string().trim().max(120).optional().default(''),
  location: z.string().trim().max(100).optional().default(''),
  targetRole: z.string().trim().max(100).optional().default(''),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.').max(72),
  newPassword: passwordSchema,
});

const stringOrEmpty = (max = 300) => z.string().trim().max(max).optional().default('');
const safeUrlSchema = z
  .string()
  .trim()
  .max(300)
  .optional()
  .default('')
  .refine(
    (val) => !val || /^https?:\/\//i.test(val) || /^[a-z0-9-]+(\.[a-z0-9-]+)+/i.test(val),
    'Please provide a valid URL.'
  );

const educationItem = z.object({
  institution: stringOrEmpty(150),
  degree: stringOrEmpty(150),
  fieldOfStudy: stringOrEmpty(120),
  location: stringOrEmpty(100),
  startDate: stringOrEmpty(40),
  endDate: stringOrEmpty(40),
  gpa: stringOrEmpty(30),
  highlights: z.array(z.string().trim().max(300)).max(15).optional().default([]),
});

const skillGroup = z.object({
  category: stringOrEmpty(80),
  items: z.array(z.string().trim().max(60)).max(50).optional().default([]),
});

const experienceItem = z.object({
  company: stringOrEmpty(150),
  position: stringOrEmpty(150),
  location: stringOrEmpty(100),
  startDate: stringOrEmpty(40),
  endDate: stringOrEmpty(40),
  current: z.boolean().optional().default(false),
  bullets: z.array(z.string().trim().max(600)).max(20).optional().default([]),
});

const projectItem = z.object({
  name: stringOrEmpty(150),
  role: stringOrEmpty(100),
  technologies: z.array(z.string().trim().max(60)).max(25).optional().default([]),
  link: safeUrlSchema,
  github: safeUrlSchema,
  startDate: stringOrEmpty(40),
  endDate: stringOrEmpty(40),
  bullets: z.array(z.string().trim().max(600)).max(20).optional().default([]),
});

const certificationItem = z.object({
  name: stringOrEmpty(150),
  issuer: stringOrEmpty(150),
  date: stringOrEmpty(40),
  credentialId: stringOrEmpty(100),
  link: safeUrlSchema,
});

const languageItem = z.object({
  name: stringOrEmpty(60),
  proficiency: stringOrEmpty(40),
});

const resumePayloadSchema = z.object({
  title: z.string().trim().min(1, 'Resume title is required.').max(120),
  targetRole: stringOrEmpty(120),
  personalInformation: z
    .object({
      fullName: stringOrEmpty(100),
      headline: stringOrEmpty(140),
      email: stringOrEmpty(120),
      phone: stringOrEmpty(40),
      location: stringOrEmpty(120),
      linkedin: safeUrlSchema,
      github: safeUrlSchema,
      portfolio: safeUrlSchema,
    })
    .optional()
    .default({}),
  professionalSummary: stringOrEmpty(2000),
  education: z.array(educationItem).max(20).optional().default([]),
  skills: z.array(skillGroup).max(20).optional().default([]),
  experience: z.array(experienceItem).max(30).optional().default([]),
  projects: z.array(projectItem).max(30).optional().default([]),
  certifications: z.array(certificationItem).max(30).optional().default([]),
  achievements: z.array(z.string().trim().max(500)).max(30).optional().default([]),
  languages: z.array(languageItem).max(20).optional().default([]),
  sectionOrder: z
    .array(z.enum(Resume.DEFAULT_SECTION_ORDER))
    .optional()
    .default(() => [...Resume.DEFAULT_SECTION_ORDER]),
  selectedTemplate: z.enum(Resume.VALID_TEMPLATES).optional().default('classic-professional'),
});

const resumeUpdateSchema = z.object({
  title: z.string().trim().min(1, 'Resume title is required.').max(120).optional(),
  targetRole: z.string().trim().max(120).optional(),
  personalInformation: z
    .object({
      fullName: stringOrEmpty(100),
      headline: stringOrEmpty(140),
      email: stringOrEmpty(120),
      phone: stringOrEmpty(40),
      location: stringOrEmpty(120),
      linkedin: safeUrlSchema,
      github: safeUrlSchema,
      portfolio: safeUrlSchema,
    })
    .optional(),
  professionalSummary: z.string().trim().max(2000).optional(),
  education: z.array(educationItem).max(20).optional(),
  skills: z.array(skillGroup).max(20).optional(),
  experience: z.array(experienceItem).max(30).optional(),
  projects: z.array(projectItem).max(30).optional(),
  certifications: z.array(certificationItem).max(30).optional(),
  achievements: z.array(z.string().trim().max(500)).max(30).optional(),
  languages: z.array(languageItem).max(20).optional(),
  sectionOrder: z.array(z.enum(Resume.DEFAULT_SECTION_ORDER)).optional(),
  selectedTemplate: z.enum(Resume.VALID_TEMPLATES).optional(),
});

const analysisSchema = z.object({
  resumeId: z.string().trim().optional().nullable(),
  resumeText: z.string().trim().max(40000).optional().default(''),
  resumeData: z.record(z.any()).optional().nullable(),
  resumeTitle: stringOrEmpty(150),
  sourceType: z.enum(['resume', 'pdf', 'text']).optional().default('resume'),
  jobTitle: z.string().trim().max(150).optional().default('Target Role'),
  jobDescription: z
    .string()
    .trim()
    .min(30, 'Please paste a job description of at least 30 characters for meaningful analysis.')
    .max(25000, 'Job description cannot exceed 25,000 characters.'),
});

const assistantImproveSchema = z.object({
  text: z
    .string()
    .trim()
    .min(5, 'Please enter at least 5 characters to improve.')
    .max(4000, 'Input text cannot exceed 4,000 characters.'),
  sectionType: z
    .enum(['summary', 'experience', 'project', 'skills', 'achievement'])
    .optional()
    .default('experience'),
  mode: z
    .enum(['improve', 'professional', 'concise', 'grammar', 'action-verbs', 'clarity'])
    .optional()
    .default('improve'),
  useOllama: z.boolean().optional().default(false),
});

const assistantSummarySchema = z.object({
  role: z.string().trim().min(2, 'Please provide a target role.').max(120),
  level: z.enum(['student', 'graduate', 'entry', 'mid', 'senior']).optional().default('graduate'),
  skills: z.array(z.string().trim().max(60)).max(20).optional().default([]),
  highlight: z.string().trim().max(500).optional().default(''),
  useOllama: z.boolean().optional().default(false),
});

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  resumePayloadSchema,
  resumeUpdateSchema,
  analysisSchema,
  assistantImproveSchema,
  assistantSummarySchema,
};
