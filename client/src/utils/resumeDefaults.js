export const DEFAULT_SECTION_ORDER = [
  'summary',
  'education',
  'skills',
  'experience',
  'projects',
  'certifications',
  'achievements',
  'languages',
];

export const SECTION_META = {
  summary: { id: 'summary', label: 'Professional Summary' },
  education: { id: 'education', label: 'Education' },
  skills: { id: 'skills', label: 'Technical Skills' },
  experience: { id: 'experience', label: 'Work Experience' },
  projects: { id: 'projects', label: 'Projects' },
  certifications: { id: 'certifications', label: 'Certifications' },
  achievements: { id: 'achievements', label: 'Achievements' },
  languages: { id: 'languages', label: 'Languages' },
};

export const RESUME_TEMPLATES = [
  {
    id: 'classic-professional',
    name: 'Classic Professional',
    badge: 'ATS-Friendly',
    description: 'Clean single-column serif layout favored by recruiters and traditional ATS parsers.',
  },
  {
    id: 'modern-developer',
    name: 'Modern Developer',
    badge: 'Popular',
    description: 'Navy header band with structured skill tags and crisp sans-serif readability.',
  },
  {
    id: 'minimal-graduate',
    name: 'Minimal Graduate',
    badge: 'Fresh Grads',
    description: 'Balanced whitespace and clean hierarchy designed for students and early-career roles.',
  },
  {
    id: 'technical-professional',
    name: 'Technical Professional',
    badge: 'Compact',
    description: 'High-signal technical format with structured section banners and accent dividers.',
  },
];

export const createEmptyResume = (user = null) => ({
  title: 'Untitled Resume',
  targetRole: user?.targetRole || '',
  personalInformation: {
    fullName: user?.name || '',
    headline: user?.headline || '',
    email: user?.email || '',
    phone: '',
    location: user?.location || '',
    linkedin: '',
    github: '',
    portfolio: '',
  },
  professionalSummary: '',
  education: [],
  skills: [],
  experience: [],
  projects: [],
  certifications: [],
  achievements: [],
  languages: [],
  sectionOrder: [...DEFAULT_SECTION_ORDER],
  selectedTemplate: 'classic-professional',
});

// Clearly labelled illustrative demo resume used ONLY for public template previews on Landing Page.
export const ILLUSTRATIVE_SAMPLE_RESUME = {
  title: 'Sample Software Engineer Resume',
  personalInformation: {
    fullName: 'Aarav Mehta',
    headline: 'Software Engineer • Full-Stack Web Applications',
    email: 'aarav.example@domain.com',
    phone: '+91 98000 00000',
    location: 'Bengaluru, IN',
    linkedin: 'linkedin.com/in/aarav-demo',
    github: 'github.com/aarav-demo',
  },
  professionalSummary:
    'Computer Science graduate specializing in React, Node.js, and MongoDB. Focused on building accessible, tested web applications with clean API design.',
  education: [
    {
      institution: 'Example Institute of Technology',
      degree: 'B.Tech',
      fieldOfStudy: 'Computer Science',
      startDate: '2021',
      endDate: '2025',
      gpa: '8.7/10',
    },
  ],
  skills: [
    { category: 'Languages', items: ['JavaScript', 'Python', 'SQL', 'HTML5', 'CSS3'] },
    { category: 'Frameworks', items: ['React', 'Node.js', 'Express.js', 'MongoDB'] },
  ],
  experience: [
    {
      company: 'Acme Tech (Demo)',
      position: 'Software Engineering Intern',
      startDate: 'May 2024',
      endDate: 'Aug 2024',
      bullets: [
        'Built reusable React dashboard components reducing duplicated UI code by 30%.',
        'Implemented REST API validation and Jest integration tests across 12 endpoints.',
      ],
    },
  ],
  projects: [
    {
      name: 'Campus Task Tracker',
      technologies: ['React', 'Express.js', 'MongoDB'],
      bullets: ['Designed JWT-authenticated API supporting role-based task boards for 150+ demo users.'],
    },
  ],
  sectionOrder: ['summary', 'experience', 'projects', 'skills', 'education'],
  selectedTemplate: 'classic-professional',
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const getScoreTone = (score) => {
  if (score >= 75) return { color: 'var(--color-success)', bg: 'var(--color-success-bg)', label: 'Strong Match', badge: 'badge-success' };
  if (score >= 55) return { color: 'var(--color-accent)', bg: 'var(--color-accent-soft)', label: 'Good Match', badge: 'badge-accent' };
  if (score >= 35) return { color: 'var(--color-warning)', bg: 'var(--color-warning-bg)', label: 'Needs Tailoring', badge: 'badge-warning' };
  return { color: 'var(--color-danger)', bg: 'var(--color-danger-bg)', label: 'Low Match', badge: 'badge-danger' };
};
