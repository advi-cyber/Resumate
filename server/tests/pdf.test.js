const { hasPdfSignature, parsePdfBuffer, extractStructuredResume } = require('../services/pdfParserService');

// Minimal valid synthetic PDF with readable text stream for genuine in-memory pdf-parse verification.
const buildMinimalValidPdf = (text) => {
  const safeText = text.replace(/[()\\]/g, '\\$&');
  const streamContent = `BT /F1 12 Tf 50 750 Td (${safeText}) Tj ET`;
  const parts = [];
  const offsets = [0];
  let cursor = 0;

  const push = (str) => {
    const buf = Buffer.from(str, 'utf8');
    parts.push(buf);
    cursor += buf.length;
  };

  push('%PDF-1.4\n');
  offsets.push(cursor);
  push('1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n');
  offsets.push(cursor);
  push('2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n');
  offsets.push(cursor);
  push('3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n');
  offsets.push(cursor);
  push(`4 0 obj << /Length ${Buffer.byteLength(streamContent, 'utf8')} >> stream\n${streamContent}\nendstream endobj\n`);
  offsets.push(cursor);
  push('5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n');

  const xrefPos = cursor;
  push(`xref\n0 ${offsets.length}\n`);
  push('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i += 1) {
    push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  push(`trailer << /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);
  return Buffer.concat(parts);
};

describe('PDF Parser Service', () => {
  test('validates PDF magic byte signature accurately', () => {
    expect(hasPdfSignature(Buffer.from('%PDF-1.7\ncontent'))).toBe(true);
    expect(hasPdfSignature(Buffer.from('not a pdf file at all'))).toBe(false);
    expect(hasPdfSignature(Buffer.alloc(0))).toBe(false);
  });

  test('rejects empty buffer and spoofed non-PDF files', async () => {
    await expect(parsePdfBuffer(Buffer.alloc(0), 'empty.pdf')).rejects.toThrow(/empty/i);
    await expect(parsePdfBuffer(Buffer.from('MZ fake executable content'), 'fake.pdf')).rejects.toThrow(
      /signature/i
    );
  });

  test('rejects corrupted PDF buffer with safe 422 error', async () => {
    const corrupted = Buffer.from('%PDF-1.4\n<<<CORRUPTED>>>\n%%EOF');
    await expect(parsePdfBuffer(corrupted, 'broken.pdf')).rejects.toMatchObject({
      statusCode: 422,
    });
  });

  test('parses a genuine synthetic PDF buffer in memory and returns review warnings', async () => {
    const pdfBuffer = buildMinimalValidPdf(
      'Jordan Sample jordan@example.com Skills React Node.js MongoDB Docker Experience Built REST APIs'
    );
    const result = await parsePdfBuffer(pdfBuffer, 'sample-resume.pdf');

    expect(result.fileName).toBe('sample-resume.pdf');
    expect(result.pageCount).toBe(1);
    expect(result.rawText).toContain('Jordan Sample');
    expect(result.extractedResume.personalInformation.email).toBe('jordan@example.com');
    expect(result.extractedResume.skills[0].items).toEqual(
      expect.arrayContaining(['React', 'Node.js', 'MongoDB', 'Docker'])
    );
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  test('segments structured resume headings cleanly', () => {
    const raw = [
      'Taylor Demo',
      'taylor.demo@example.com | 555-222-3333',
      'Professional Summary',
      'Detail-oriented developer building accessible web apps.',
      'Skills',
      'JavaScript, React, Express.js, PostgreSQL',
      'Education',
      'Example University',
      'B.Tech in Computer Science',
      'Projects',
      'Portfolio Hub',
      '- Built responsive frontend with React and Vite.',
    ].join('\n');

    const { structured, detectedSections } = extractStructuredResume(raw);
    expect(structured.personalInformation.fullName).toBe('Taylor Demo');
    expect(structured.personalInformation.email).toBe('taylor.demo@example.com');
    expect(detectedSections).toEqual(expect.arrayContaining(['summary', 'skills', 'education', 'projects']));
    expect(structured.professionalSummary).toContain('accessible web apps');
  });
});
