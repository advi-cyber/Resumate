const { analyzeResume, DEFAULT_WEIGHTS } = require('../services/atsService');

const SAMPLE_JD = `
We are hiring a Junior Full-Stack Developer to build scalable web applications.
Required skills: JavaScript, React, Node.js, Express.js, MongoDB, REST API, Git, Docker, Jest, and unit testing.
Responsibilities include developing responsive UI components, designing secure APIs with JWT authentication,
optimizing database queries, and collaborating in an Agile team.
`;

const STRONG_RESUME_TEXT = `
Alex Rivera
alex.rivera@example.com | +1 555 234 5678 | github.com/alexrivera | linkedin.com/in/alexrivera

Professional Summary
Full-stack developer experienced in building responsive React and Node.js applications backed by MongoDB.

Skills
Languages: JavaScript, HTML, CSS, SQL
Frameworks: React, Node.js, Express.js, MongoDB, JWT, REST API
Tools: Git, GitHub, Docker, Jest

Work Experience
Software Developer Intern — Demo Labs (2024)
- Built reusable React components improving page rendering speed by 30%.
- Implemented REST API endpoints with Express.js, MongoDB, and JWT authentication for 200+ test users.
- Developed unit testing suites using Jest reaching 85% coverage in Agile sprints.

Projects
TaskFlow App
- Architected full-stack tracker containerized with Docker and deployed via GitHub Actions.

Education
B.Sc. in Computer Science — Example University (2021–2025)
`;

const WEAK_RESUME_TEXT = `
Sam Taylor
I worked on some things at school and used a computer for a bit.
`;

describe('ATS Scoring Engine', () => {
  test('default weights sum strictly to 1.0', () => {
    const sum = Object.values(DEFAULT_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1.0, 5);
  });

  test('scores strong matching resume significantly higher than weak resume', () => {
    const strong = analyzeResume({ resumeText: STRONG_RESUME_TEXT, jobDescription: SAMPLE_JD });
    const weak = analyzeResume({ resumeText: WEAK_RESUME_TEXT, jobDescription: SAMPLE_JD });

    expect(strong.overallScore).toBeGreaterThan(70);
    expect(weak.overallScore).toBeLessThan(35);
    expect(strong.overallScore).toBeGreaterThan(weak.overallScore + 35);
  });

  test('accurately identifies matched and missing skills without duplicates', () => {
    const partialResume = `
      candidate@example.com | 555-123-4567 | github.com/demo
      Summary: Frontend developer focused on React and JavaScript.
      Skills: JavaScript, React, HTML, CSS, Git
      Projects: Built portfolio UI with responsive layout.
    `;
    const result = analyzeResume({ resumeText: partialResume, jobDescription: SAMPLE_JD });

    expect(result.matchedSkills).toContain('React');
    expect(result.matchedSkills).toContain('JavaScript');
    expect(result.matchedSkills).toContain('Git');
    expect(result.missingSkills).toContain('MongoDB');
    expect(result.missingSkills).toContain('Docker');
    expect(result.missingSkills).toContain('Jest');

    expect(new Set(result.matchedKeywords).size).toBe(result.matchedKeywords.length);
    expect(new Set(result.missingKeywords).size).toBe(result.missingKeywords.length);
  });

  test('generates prioritized recommendations and includes compatibility disclaimer', () => {
    const result = analyzeResume({ resumeText: WEAK_RESUME_TEXT, jobDescription: SAMPLE_JD });

    expect(Array.isArray(result.recommendations)).toBe(true);
    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.recommendations[0].priority).toBe('high');
    expect(result.metrics.disclaimer).toMatch(/compatibility estimate/i);
    expect(result.metrics.disclaimer).toMatch(/does not predict/i);
  });

  test('supports configurable weights cleanly', () => {
    const custom = analyzeResume({
      resumeText: STRONG_RESUME_TEXT,
      jobDescription: SAMPLE_JD,
      weights: { keyword: 0.5, skill: 0.5, similarity: 0, completeness: 0, formatting: 0 },
    });

    expect(custom.weights.keyword).toBe(0.5);
    expect(custom.weights.skill).toBe(0.5);
    expect(custom.overallScore).toBeGreaterThanOrEqual(0);
    expect(custom.overallScore).toBeLessThanOrEqual(100);
  });
});
