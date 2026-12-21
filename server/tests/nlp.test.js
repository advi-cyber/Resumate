const {
  normalizeText,
  tokenize,
  computeTfIdfVectors,
  cosineSimilarity,
  computeTextSimilarity,
  extractSkills,
  extractWeightedKeywords,
} = require('../services/nlpService');

describe('NLP Engine', () => {
  test('normalizes punctuation while preserving tech tokens', () => {
    const out = normalizeText('Experienced with C++, C#, Node.js & CI/CD — strong skills!');
    expect(out).toContain('c++');
    expect(out).toContain('c#');
    expect(out).toContain('node.js');
    expect(out).toContain('ci/cd');
  });

  test('removes stopwords and pure numbers during tokenization', () => {
    const tokens = tokenize('The 5 years of experience with React and MongoDB in production');
    expect(tokens).not.toContain('the');
    expect(tokens).not.toContain('and');
    expect(tokens).not.toContain('of');
    expect(tokens).not.toContain('5');
    expect(tokens).toContain('react');
    expect(tokens).toContain('mongodb');
    expect(tokens).toContain('production');
  });

  test('computes valid TF-IDF cosine similarity ordering', () => {
    const jd = 'Seeking a React and Node.js developer with MongoDB, REST API, and Docker experience.';
    const strongResume = 'Built full-stack web apps using React, Node.js, Express, MongoDB, REST APIs, and Docker containers.';
    const weakResume = 'Managed retail inventory schedules, customer checkout operations, and store merchandising.';

    const strongSim = computeTextSimilarity(strongResume, jd);
    const weakSim = computeTextSimilarity(weakResume, jd);

    expect(strongSim).toBeGreaterThan(weakSim);
    expect(strongSim).toBeGreaterThan(0.25);
    expect(weakSim).toBeLessThan(0.1);
  });

  test('returns 0 cosine similarity for empty vectors', () => {
    const [a, b] = computeTfIdfVectors(['', 'react nodejs']);
    expect(cosineSimilarity(a, b)).toBe(0);
  });

  test('extracts canonical skills and normalizes aliases without duplicates', () => {
    const text = 'Worked with JS, JavaScript, ReactJS, React, Node, PostgreSQL, postgres, k8s, C++, and CI/CD pipelines.';
    const skills = extractSkills(text);

    expect(skills).toContain('javascript');
    expect(skills).toContain('react');
    expect(skills).toContain('node.js');
    expect(skills).toContain('postgresql');
    expect(skills).toContain('kubernetes');
    expect(skills).toContain('c++');
    expect(skills).toContain('ci/cd');

    // Verify uniqueness (aliases must collapse to one canonical skill)
    expect(new Set(skills).size).toBe(skills.length);
  });

  test('deduplicates repeated job description keywords and applies logarithmic weighting', () => {
    const jd = 'React React React React React React Docker Kubernetes Python';
    const keywords = extractWeightedKeywords(jd, 10);
    const reactMatches = keywords.filter((k) => k.term === 'react');

    expect(reactMatches).toHaveLength(1);
    const dockerMatch = keywords.find((k) => k.term === 'docker');
    expect(reactMatches[0].weight).toBeGreaterThan(dockerMatch.weight);
    // Log dampening ensures 6x repetition does NOT produce 6x the weight
    expect(reactMatches[0].weight).toBeLessThan(dockerMatch.weight * 4);
  });
});
