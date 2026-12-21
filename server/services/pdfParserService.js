/**
 * In-memory PDF Resume Parser Service
 *
 * Security & Deployment invariants:
 * - Processes uploaded Buffers strictly in memory (no disk writes).
 * - Validates PDF magic byte signature (%PDF-) before parsing.
 * - Releases PDFParse resources in a finally block to keep memory usage low.
 * - Returns extracted fields plus explicit review warnings — never assumes perfection.
 */

const { PDFParse } = require('pdf-parse');
const ApiError = require('../utils/ApiError');
const { extractSkills, formatSkillDisplay } = require('./nlpService');

const PDF_MAGIC_SIGNATURE = Buffer.from('%PDF-');

const hasPdfSignature = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return false;
  // Some valid PDFs may have up to a few leading whitespace bytes before %PDF-
  const headerSlice = buffer.subarray(0, Math.min(1024, buffer.length));
  return headerSlice.includes(PDF_MAGIC_SIGNATURE);
};

const SECTION_HEADERS = {
  summary: /^(professional\s+summary|summary|profile|objective|career\s+objective|about\s+me)$/i,
  education: /^(education|academic\s+background|academics|qualifications)$/i,
  skills: /^(skills|technical\s+skills|core\s+competencies|technologies|tech\s+stack|tools\s+&\s+technologies)$/i,
  experience: /^(experience|work\s+experience|employment|employment\s+history|professional\s+experience|internships?)$/i,
  projects: /^(projects|personal\s+projects|academic\s+projects|key\s+projects|selected\s+projects)$/i,
  certifications: /^(certifications?|licenses?\s+&\s+certifications?|courses?\s+&\s+certifications?)$/i,
  achievements: /^(achievements?|awards?|honors?|accomplishments?|awards?\s+&\s+honors?)$/i,
  languages: /^(languages?|spoken\s+languages?)$/i,
};

const detectSectionKey = (line) => {
  const cleaned = line.replace(/[:\-_]+$/g, '').trim();
  if (!cleaned || cleaned.length > 42) return null;
  for (const [key, regex] of Object.entries(SECTION_HEADERS)) {
    if (regex.test(cleaned)) return key;
  }
  return null;
};

const splitLines = (text) =>
  String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim());

const extractStructuredResume = (rawText) => {
  const lines = splitLines(rawText).filter(Boolean);
  const warnings = [];

  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = rawText.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}/);
  const linkedinMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);

  // Heuristic: first non-empty line without email/url/header is likely the candidate name
  let fullName = '';
  for (const candidate of lines.slice(0, 5)) {
    if (
      candidate.length >= 2 &&
      candidate.length <= 50 &&
      !candidate.includes('@') &&
      !/http|linkedin|github|\d{5}/i.test(candidate) &&
      !detectSectionKey(candidate)
    ) {
      fullName = candidate;
      break;
    }
  }

  // Segment text by detected headings
  const sections = {
    summary: [],
    education: [],
    skills: [],
    experience: [],
    projects: [],
    certifications: [],
    achievements: [],
    languages: [],
  };

  let currentSection = null;
  for (const line of lines) {
    const key = detectSectionKey(line);
    if (key) {
      currentSection = key;
      continue;
    }
    if (currentSection) {
      sections[currentSection].push(line);
    }
  }

  const professionalSummary = sections.summary.join(' ').slice(0, 1500);

  // Skills: merge taxonomy-detected skills across the entire document with parsed skill section lines
  const detectedSkills = extractSkills(rawText).map(formatSkillDisplay);
  const skills =
    detectedSkills.length > 0
      ? [{ category: 'Extracted Skills', items: detectedSkills.slice(0, 35) }]
      : sections.skills.length > 0
        ? [
            {
              category: 'Extracted Skills',
              items: sections.skills
                .join(', ')
                .split(/[,|•·]/)
                .map((s) => s.trim())
                .filter((s) => s && s.length <= 40)
                .slice(0, 35),
            },
          ]
        : [];

  // Education heuristic
  const education =
    sections.education.length > 0
      ? [
          {
            institution: sections.education[0] || '',
            degree: sections.education[1] || '',
            fieldOfStudy: '',
            location: '',
            startDate: '',
            endDate: '',
            gpa: (sections.education.join(' ').match(/\b(?:GPA|CGPA)[:\s]*([0-9]\.[0-9]{1,2})/i) || [])[1] || '',
            highlights: sections.education.slice(2, 6),
          },
        ]
      : [];

  // Experience heuristic (group bullets safely into an editable starter entry)
  const experienceBullets = sections.experience
    .map((l) => l.replace(/^[-•*▪◦]\s*/, '').trim())
    .filter(Boolean);
  const experience =
    experienceBullets.length > 0
      ? [
          {
            company: experienceBullets[0]?.slice(0, 120) || 'Review & update company',
            position: experienceBullets[1]?.slice(0, 120) || '',
            location: '',
            startDate: '',
            endDate: '',
            current: false,
            bullets: experienceBullets.slice(2, 12),
          },
        ]
      : [];

  // Projects heuristic
  const projectLines = sections.projects
    .map((l) => l.replace(/^[-•*▪◦]\s*/, '').trim())
    .filter(Boolean);
  const projects =
    projectLines.length > 0
      ? [
          {
            name: projectLines[0]?.slice(0, 120) || 'Extracted Project',
            role: '',
            technologies: extractSkills(projectLines.join(' ')).map(formatSkillDisplay).slice(0, 10),
            link: '',
            github: '',
            startDate: '',
            endDate: '',
            bullets: projectLines.slice(1, 10),
          },
        ]
      : [];

  const certifications = sections.certifications
    .map((l) => l.replace(/^[-•*▪◦]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 10)
    .map((name) => ({ name: name.slice(0, 140), issuer: '', date: '', credentialId: '', link: '' }));

  const achievements = sections.achievements
    .map((l) => l.replace(/^[-•*▪◦]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 10);

  const languages = sections.languages
    .join(', ')
    .split(/[,|•·]/)
    .map((l) => l.trim())
    .filter((l) => l && l.length <= 35)
    .slice(0, 8)
    .map((name) => ({ name, proficiency: 'Professional' }));

  // Build explicit user-review warnings
  if (!emailMatch) warnings.push('Could not automatically detect an email address.');
  if (!phoneMatch) warnings.push('Could not automatically detect a phone number.');
  if (sections.experience.length === 0 && sections.projects.length === 0) {
    warnings.push('Section headings for Experience or Projects were not clearly recognized — please review and add manually.');
  }
  warnings.push(
    'Automated PDF parsing is best-effort. Review and correct all extracted fields before saving or applying.'
  );

  return {
    structured: {
      personalInformation: {
        fullName,
        headline: '',
        email: emailMatch ? emailMatch[0] : '',
        phone: phoneMatch ? phoneMatch[0].trim() : '',
        location: '',
        linkedin: linkedinMatch ? linkedinMatch[0] : '',
        github: githubMatch ? githubMatch[0] : '',
        portfolio: '',
      },
      professionalSummary,
      education,
      skills,
      experience,
      projects,
      certifications,
      achievements,
      languages,
    },
    detectedSections: Object.entries(sections)
      .filter(([, value]) => value.length > 0)
      .map(([key]) => key),
    warnings,
  };
};

const parsePdfBuffer = async (buffer, originalName = 'resume.pdf') => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new ApiError(400, 'Uploaded PDF file is empty.');
  }

  if (!hasPdfSignature(buffer)) {
    throw new ApiError(
      400,
      'Invalid PDF file signature. The uploaded file does not appear to be a genuine PDF document.'
    );
  }

  let parser;
  let parsed;
  try {
    // Pass a plain Uint8Array copy so pdf-parse/pdfjs works cleanly across Node & Jest VM realms.
    const bytes = Uint8Array.from(buffer);
    parser = new PDFParse({ data: bytes });
    parsed = await parser.getText();
  } catch (err) {
    const errName = err?.name || '';
    if (errName === 'PasswordException') {
      throw new ApiError(400, 'This PDF is password-protected. Please upload an unlocked PDF resume.');
    }
    throw new ApiError(
      422,
      'Unable to parse the uploaded PDF document. It may be corrupted, image-only, or in an unsupported format.'
    );
  } finally {
    if (parser && typeof parser.destroy === 'function') {
      try {
        await parser.destroy();
      } catch (_ignored) {
        // Safe cleanup
      }
    }
  }

  const rawText = (parsed?.text || '').trim();
  const pageCount = parsed?.total || parsed?.pages?.length || 1;

  if (!rawText || rawText.length < 20) {
    throw new ApiError(
      422,
      'No readable text could be extracted from this PDF. If it is a scanned image PDF, please paste your resume text or build it manually.'
    );
  }

  const { structured, detectedSections, warnings } = extractStructuredResume(rawText);

  return {
    fileName: originalName,
    pageCount,
    wordCount: rawText.split(/\s+/).filter(Boolean).length,
    rawText,
    extractedResume: structured,
    detectedSections,
    warnings,
  };
};

module.exports = {
  hasPdfSignature,
  parsePdfBuffer,
  extractStructuredResume,
};
