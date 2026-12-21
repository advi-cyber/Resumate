import { jsPDF } from 'jspdf';
import { DEFAULT_SECTION_ORDER } from './resumeDefaults';

/**
 * Generates a crisp, selectable, ATS-friendly vector PDF resume directly in the browser.
 * Supports all four Resumate templates with automatic page-breaking and clean typography.
 */
export function exportResumeToPdf(resume) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 44;
  const marginBottom = 44;
  const contentWidth = pageWidth - marginX * 2;
  const template = resume.selectedTemplate || 'classic-professional';

  const isClassic = template === 'classic-professional';
  const isModern = template === 'modern-developer';
  const isTech = template === 'technical-professional';
  const fontFamily = isClassic ? 'times' : 'helvetica';

  const accentHex = isModern || isTech ? [37, 99, 235] : [15, 23, 42];
  const navyHex = [15, 23, 42];
  const slateHex = [71, 85, 105];
  const bodyHex = [30, 41, 59];

  let y = 44;

  const ensureSpace = (needed = 24) => {
    if (y + needed > pageHeight - marginBottom) {
      doc.addPage();
      y = 44;
    }
  };

  const writeWrapped = (text, x, width, fontSize, lineHeight, style = 'normal', color = bodyHex) => {
    if (!text) return;
    doc.setFont(fontFamily, style);
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(text), width);
    for (const line of lines) {
      ensureSpace(lineHeight);
      doc.text(line, x, y);
      y += lineHeight;
    }
  };

  const pi = resume.personalInformation || {};
  const fullName = pi.fullName?.trim() || 'Your Name';
  const headline = pi.headline?.trim() || '';
  const contactItems = [pi.email, pi.phone, pi.location, pi.linkedin, pi.github, pi.portfolio]
    .map((v) => (v || '').trim())
    .filter(Boolean);

  // Header rendering per template
  if (isModern) {
    doc.setFillColor(...navyHex);
    const headerHeight = headline ? 86 : 70;
    doc.rect(0, 0, pageWidth, headerHeight, 'F');
    doc.setFont(fontFamily, 'bold');
    doc.setFontSize(20);
    doc.setTextColor(255, 255, 255);
    doc.text(fullName, marginX, 34);

    if (headline) {
      doc.setFont(fontFamily, 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(203, 213, 225);
      doc.text(headline, marginX, 51);
    }

    if (contactItems.length) {
      doc.setFont(fontFamily, 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(226, 232, 240);
      const contactLines = doc.splitTextToSize(contactItems.join('   •   '), contentWidth);
      doc.text(contactLines[0], marginX, headline ? 69 : 54);
    }
    y = headerHeight + 22;
  } else if (isClassic) {
    doc.setFont(fontFamily, 'bold');
    doc.setFontSize(21);
    doc.setTextColor(...navyHex);
    doc.text(fullName, pageWidth / 2, y + 6, { align: 'center' });
    y += 20;

    if (headline) {
      doc.setFont(fontFamily, 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(...slateHex);
      doc.text(headline, pageWidth / 2, y, { align: 'center' });
      y += 14;
    }

    if (contactItems.length) {
      doc.setFont(fontFamily, 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...slateHex);
      const line = doc.splitTextToSize(contactItems.join('  |  '), contentWidth);
      doc.text(line, pageWidth / 2, y, { align: 'center' });
      y += line.length * 11 + 4;
    }

    doc.setDrawColor(...navyHex);
    doc.setLineWidth(1.2);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 16;
  } else if (isTech) {
    const startY = y;
    doc.setFont(fontFamily, 'bold');
    doc.setFontSize(19);
    doc.setTextColor(...navyHex);
    doc.text(fullName.toUpperCase(), marginX + 12, y + 8);
    y += 22;

    if (headline) {
      doc.setFont(fontFamily, 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 58, 95);
      doc.text(headline, marginX + 12, y);
      y += 13;
    }

    if (contactItems.length) {
      doc.setFont(fontFamily, 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(...slateHex);
      const cLines = doc.splitTextToSize(contactItems.join('  •  '), contentWidth - 12);
      doc.text(cLines, marginX + 12, y);
      y += cLines.length * 11;
    }

    doc.setFillColor(30, 58, 95);
    doc.rect(marginX, startY - 6, 3.5, Math.max(38, y - startY + 2), 'F');
    y += 14;
  } else {
    // Minimal Graduate
    doc.setFont(fontFamily, 'bold');
    doc.setFontSize(21);
    doc.setTextColor(...navyHex);
    doc.text(fullName, marginX, y + 6);
    y += 20;

    if (headline) {
      doc.setFont(fontFamily, 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...accentHex);
      doc.text(headline, marginX, y);
      y += 14;
    }

    if (contactItems.length) {
      doc.setFont(fontFamily, 'normal');
      doc.setFontSize(8.9);
      doc.setTextColor(...slateHex);
      const cLines = doc.splitTextToSize(contactItems.join('   ·   '), contentWidth);
      doc.text(cLines, marginX, y);
      y += cLines.length * 11 + 4;
    }

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.8);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 16;
  }

  const drawSectionHeading = (title) => {
    ensureSpace(34);
    y += 4;
    const upper = title.toUpperCase();

    if (isTech) {
      doc.setFillColor(241, 245, 249);
      doc.rect(marginX, y - 10, contentWidth, 17, 'F');
      doc.setFillColor(...accentHex);
      doc.rect(marginX, y - 10, 3, 17, 'F');
      doc.setFont(fontFamily, 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...navyHex);
      doc.text(upper, marginX + 9, y + 2);
      y += 16;
    } else if (isModern) {
      doc.setFont(fontFamily, 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...accentHex);
      doc.text(upper, marginX, y);
      y += 4;
      doc.setDrawColor(191, 219, 254);
      doc.setLineWidth(1);
      doc.line(marginX, y, pageWidth - marginX, y);
      y += 11;
    } else if (isClassic) {
      doc.setFont(fontFamily, 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...navyHex);
      doc.text(upper, marginX, y);
      y += 3.5;
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.75);
      doc.line(marginX, y, pageWidth - marginX, y);
      y += 11;
    } else {
      doc.setFont(fontFamily, 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...slateHex);
      doc.text(upper, marginX, y);
      y += 11;
    }
  };

  const drawRowHeader = (leftTitle, rightText) => {
    ensureSpace(16);
    doc.setFont(fontFamily, 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...navyHex);
    const maxLeft = rightText ? contentWidth - 110 : contentWidth;
    const leftLines = doc.splitTextToSize(leftTitle || '', maxLeft);
    doc.text(leftLines[0] || '', marginX, y);

    if (rightText) {
      doc.setFont(fontFamily, 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(...slateHex);
      doc.text(rightText, pageWidth - marginX, y, { align: 'right' });
    }
    y += 12.5;
  };

  const drawBullets = (bullets = []) => {
    for (const raw of bullets) {
      const text = (raw || '').trim();
      if (!text) continue;
      doc.setFont(fontFamily, 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(...bodyHex);
      const lines = doc.splitTextToSize(text, contentWidth - 14);
      for (let i = 0; i < lines.length; i += 1) {
        ensureSpace(12);
        if (i === 0) doc.text('•', marginX + 3, y);
        doc.text(lines[i], marginX + 12, y);
        y += 12;
      }
    }
  };

  const order = Array.isArray(resume.sectionOrder) && resume.sectionOrder.length
    ? resume.sectionOrder
    : DEFAULT_SECTION_ORDER;

  const renderers = {
    summary: () => {
      if (!resume.professionalSummary?.trim()) return;
      drawSectionHeading('Professional Summary');
      writeWrapped(resume.professionalSummary.trim(), marginX, contentWidth, 9.6, 13, 'normal', bodyHex);
      y += 5;
    },
    education: () => {
      const items = (resume.education || []).filter((e) => e.institution || e.degree);
      if (!items.length) return;
      drawSectionHeading('Education');
      for (const edu of items) {
        const title = [edu.degree, edu.fieldOfStudy].filter(Boolean).join(' in ') || edu.institution;
        const dates = [edu.startDate, edu.endDate].filter(Boolean).join(' – ');
        drawRowHeader(title, dates);
        const sub = [edu.institution, edu.location, edu.gpa ? `GPA: ${edu.gpa}` : ''].filter(Boolean).join('  •  ');
        if (sub) writeWrapped(sub, marginX, contentWidth, 9.2, 12, 'italic', slateHex);
        if (Array.isArray(edu.highlights) && edu.highlights.length) drawBullets(edu.highlights);
        y += 5;
      }
    },
    skills: () => {
      const groups = (resume.skills || []).filter((g) => g.items?.some((i) => i?.trim()));
      if (!groups.length) return;
      drawSectionHeading('Technical Skills');
      for (const group of groups) {
        const label = group.category ? `${group.category}: ` : '';
        const list = group.items.filter(Boolean).join(', ');
        doc.setFont(fontFamily, 'bold');
        doc.setFontSize(9.5);
        const labelW = label ? doc.getTextWidth(label) : 0;
        const fullLines = doc.splitTextToSize(`${label}${list}`, contentWidth);
        ensureSpace(fullLines.length * 12.5);
        if (label) {
          doc.setTextColor(...navyHex);
          doc.text(label, marginX, y);
        }
        doc.setFont(fontFamily, 'normal');
        doc.setTextColor(...bodyHex);
        if (fullLines.length === 1) {
          doc.text(list, marginX + labelW, y);
          y += 13;
        } else {
          const firstRest = fullLines[0].slice(label.length);
          doc.text(firstRest, marginX + labelW, y);
          y += 12.5;
          for (let i = 1; i < fullLines.length; i += 1) {
            ensureSpace(12.5);
            doc.text(fullLines[i], marginX, y);
            y += 12.5;
          }
          y += 2;
        }
      }
      y += 4;
    },
    experience: () => {
      const items = (resume.experience || []).filter((e) => e.company || e.position);
      if (!items.length) return;
      drawSectionHeading('Work Experience');
      for (const exp of items) {
        const dates = [exp.startDate, exp.current ? 'Present' : exp.endDate].filter(Boolean).join(' – ');
        drawRowHeader(exp.position || exp.company, dates);
        const sub = [exp.company, exp.location].filter(Boolean).join('  •  ');
        if (sub) writeWrapped(sub, marginX, contentWidth, 9.2, 12, 'italic', slateHex);
        if (Array.isArray(exp.bullets) && exp.bullets.length) drawBullets(exp.bullets);
        y += 6;
      }
    },
    projects: () => {
      const items = (resume.projects || []).filter((p) => p.name);
      if (!items.length) return;
      drawSectionHeading('Projects');
      for (const proj of items) {
        const dates = [proj.startDate, proj.endDate].filter(Boolean).join(' – ');
        drawRowHeader(proj.name, dates);
        const tech = Array.isArray(proj.technologies) ? proj.technologies.filter(Boolean).join(', ') : '';
        const meta = [proj.role, tech].filter(Boolean).join('  |  ');
        if (meta) writeWrapped(meta, marginX, contentWidth, 9, 11.5, 'italic', slateHex);
        const links = [proj.link, proj.github].filter(Boolean).join('   •   ');
        if (links) writeWrapped(links, marginX, contentWidth, 8.5, 11, 'normal', accentHex);
        if (Array.isArray(proj.bullets) && proj.bullets.length) drawBullets(proj.bullets);
        y += 6;
      }
    },
    certifications: () => {
      const items = (resume.certifications || []).filter((c) => c.name);
      if (!items.length) return;
      drawSectionHeading('Certifications');
      for (const cert of items) {
        const line = [cert.name, cert.issuer].filter(Boolean).join(' — ');
        drawRowHeader(line, cert.date || '');
        if (cert.credentialId) {
          writeWrapped(`Credential ID: ${cert.credentialId}`, marginX, contentWidth, 8.5, 11, 'normal', slateHex);
        }
      }
      y += 4;
    },
    achievements: () => {
      const items = (resume.achievements || []).filter((a) => a?.trim());
      if (!items.length) return;
      drawSectionHeading('Achievements');
      drawBullets(items);
      y += 4;
    },
    languages: () => {
      const items = (resume.languages || []).filter((l) => l.name);
      if (!items.length) return;
      drawSectionHeading('Languages');
      const line = items.map((l) => (l.proficiency ? `${l.name} (${l.proficiency})` : l.name)).join('   •   ');
      writeWrapped(line, marginX, contentWidth, 9.5, 12.5, 'normal', bodyHex);
      y += 4;
    },
  };

  for (const key of order) {
    if (renderers[key]) renderers[key]();
  }

  const safeFileName = (resume.title || pi.fullName || 'resumate-resume')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  doc.save(`${safeFileName || 'resume'}.pdf`);
}
