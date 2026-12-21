/**
 * Converts a structured Resume document into clean plain text suitable for
 * NLP/TF-IDF similarity matching and ATS readability evaluation.
 */
const resumeToPlainText = (resume = {}) => {
  const parts = [];
  const pi = resume.personalInformation || {};

  if (pi.fullName) parts.push(pi.fullName);
  if (pi.headline) parts.push(pi.headline);
  if (pi.email) parts.push(pi.email);
  if (pi.phone) parts.push(pi.phone);
  if (pi.location) parts.push(pi.location);
  if (pi.linkedin) parts.push(pi.linkedin);
  if (pi.github) parts.push(pi.github);
  if (pi.portfolio) parts.push(pi.portfolio);

  if (resume.professionalSummary) {
    parts.push('Professional Summary', resume.professionalSummary);
  }

  if (Array.isArray(resume.education) && resume.education.length) {
    parts.push('Education');
    for (const edu of resume.education) {
      const line = [edu.degree, edu.fieldOfStudy, edu.institution, edu.location, edu.startDate, edu.endDate, edu.gpa ? `GPA ${edu.gpa}` : '']
        .filter(Boolean)
        .join(' ');
      if (line) parts.push(line);
      if (Array.isArray(edu.highlights)) parts.push(...edu.highlights.filter(Boolean));
    }
  }

  if (Array.isArray(resume.skills) && resume.skills.length) {
    parts.push('Skills');
    for (const group of resume.skills) {
      const items = Array.isArray(group.items) ? group.items.filter(Boolean) : [];
      if (group.category || items.length) {
        parts.push([group.category, items.join(', ')].filter(Boolean).join(': '));
      }
    }
  }

  if (Array.isArray(resume.experience) && resume.experience.length) {
    parts.push('Work Experience');
    for (const exp of resume.experience) {
      const header = [exp.position, exp.company, exp.location, exp.startDate, exp.current ? 'Present' : exp.endDate]
        .filter(Boolean)
        .join(' ');
      if (header) parts.push(header);
      if (Array.isArray(exp.bullets)) {
        parts.push(...exp.bullets.filter(Boolean).map((b) => `- ${b}`));
      }
    }
  }

  if (Array.isArray(resume.projects) && resume.projects.length) {
    parts.push('Projects');
    for (const proj of resume.projects) {
      const tech = Array.isArray(proj.technologies) ? proj.technologies.filter(Boolean).join(', ') : '';
      const header = [proj.name, proj.role, tech, proj.startDate, proj.endDate].filter(Boolean).join(' ');
      if (header) parts.push(header);
      if (Array.isArray(proj.bullets)) {
        parts.push(...proj.bullets.filter(Boolean).map((b) => `- ${b}`));
      }
    }
  }

  if (Array.isArray(resume.certifications) && resume.certifications.length) {
    parts.push('Certifications');
    for (const cert of resume.certifications) {
      const line = [cert.name, cert.issuer, cert.date].filter(Boolean).join(' ');
      if (line) parts.push(line);
    }
  }

  if (Array.isArray(resume.achievements) && resume.achievements.length) {
    parts.push('Achievements');
    parts.push(...resume.achievements.filter(Boolean).map((a) => `- ${a}`));
  }

  if (Array.isArray(resume.languages) && resume.languages.length) {
    parts.push('Languages');
    for (const lang of resume.languages) {
      const line = [lang.name, lang.proficiency].filter(Boolean).join(' ');
      if (line) parts.push(line);
    }
  }

  return parts.join('\n');
};

module.exports = { resumeToPlainText };
