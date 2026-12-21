/**
 * Resumate ATS Compatibility Scoring Engine
 *
 * Deterministic, transparent, configurable scoring model.
 * Default weights:
 *   - Keyword relevance:          35%
 *   - Technical skill relevance:  30%
 *   - Job-description similarity: 20% (TF-IDF + cosine similarity)
 *   - Resume completeness:        10%
 *   - Readability & formatting:    5%
 *
 * NOTE: This score is an internal resume-to-job-description compatibility estimate.
 * It does NOT predict an employer's proprietary ATS decision or guarantee interviews.
 */

const {
  normalizeText,
  tokenize,
  lightStem,
  computeTextSimilarity,
  extractSkills,
  extractWeightedKeywords,
  keywordMatchesText,
  formatSkillDisplay,
} = require('./nlpService');

const DEFAULT_WEIGHTS = {
  keyword: 0.35,
  skill: 0.30,
  similarity: 0.20,
  completeness: 0.10,
  formatting: 0.05,
};

const ACTION_VERBS = [
  'achieved', 'architected', 'automated', 'built', 'collaborated', 'configured',
  'created', 'delivered', 'deployed', 'designed', 'developed', 'engineered',
  'enhanced', 'established', 'executed', 'implemented', 'improved', 'increased',
  'integrated', 'launched', 'led', 'maintained', 'mentored', 'migrated', 'optimized',
  'orchestrated', 'reduced', 'refactored', 'resolved', 'scaled', 'simplified',
  'spearheaded', 'streamlined', 'tested', 'transformed', 'validated',
];

const evaluateCompleteness = (resumeText = '', structuredResume = null) => {
  const lower = resumeText.toLowerCase();

  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(resumeText);
  const hasPhone = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}/.test(resumeText);
  const hasLinks = /(linkedin\.com|github\.com|portfolio|https?:\/\/)/i.test(resumeText);

  const sectionChecks = {
    contactEmail: structuredResume ? Boolean(structuredResume.personalInformation?.email?.trim()) || hasEmail : hasEmail,
    contactPhone: structuredResume ? Boolean(structuredResume.personalInformation?.phone?.trim()) || hasPhone : hasPhone,
    professionalLinks: structuredResume
      ? Boolean(
          structuredResume.personalInformation?.linkedin?.trim() ||
            structuredResume.personalInformation?.github?.trim() ||
            structuredResume.personalInformation?.portfolio?.trim()
        ) || hasLinks
      : hasLinks,
    summary: structuredResume
      ? (structuredResume.professionalSummary || '').trim().length >= 30
      : /\b(summary|objective|profile|about)\b/.test(lower),
    education: structuredResume
      ? Array.isArray(structuredResume.education) && structuredResume.education.some((e) => e.institution || e.degree)
      : /\b(education|university|college|bachelor|master|b\.tech|b\.sc|m\.sc|degree)\b/.test(lower),
    skills: structuredResume
      ? Array.isArray(structuredResume.skills) && structuredResume.skills.some((g) => g.items?.length > 0)
      : /\b(skills|technologies|tech stack|tools|languages)\b/.test(lower),
    experience: structuredResume
      ? Array.isArray(structuredResume.experience) && structuredResume.experience.some((e) => e.company || e.position)
      : /\b(experience|employment|internship|work history|career)\b/.test(lower),
    projects: structuredResume
      ? Array.isArray(structuredResume.projects) && structuredResume.projects.some((p) => p.name)
      : /\b(projects|academic projects|personal projects|key projects)\b/.test(lower),
  };

  const weights = {
    contactEmail: 15,
    contactPhone: 10,
    professionalLinks: 10,
    summary: 15,
    education: 15,
    skills: 15,
    experience: 10,
    projects: 10,
  };

  let earned = 0;
  for (const [key, weight] of Object.entries(weights)) {
    if (sectionChecks[key]) earned += weight;
  }

  return {
    score: Math.min(100, Math.round(earned)),
    breakdown: sectionChecks,
  };
};

const evaluateFormattingAndReadability = (resumeText = '') => {
  const words = resumeText.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lines = resumeText.split('\n').map((l) => l.trim()).filter(Boolean);
  const bulletLines = lines.filter((l) => /^([-•*]|\d+\.)\s+/.test(l));
  const lower = resumeText.toLowerCase();

  const usedActionVerbs = ACTION_VERBS.filter((verb) => new RegExp(`\\b${verb}\\b`, 'i').test(lower));
  const metricMatches = resumeText.match(/\b\d+(?:\.\d+)?(?:\s*%|\+|x|k|m|ms|s|hrs?|hours?|users?|clients?|projects?|requests?)\b/gi) || [];
  const longLines = lines.filter((l) => l.length > 260);
  const hasPronouns = /\b(i|me|my|myself|we|our)\b/i.test(resumeText);

  const checks = [
    {
      id: 'word_count',
      label: 'Optimal Resume Length',
      passed: wordCount >= 180 && wordCount <= 950,
      value: `${wordCount} words`,
      hint:
        wordCount < 180
          ? 'Your resume appears brief. Expand project and experience bullets with concrete details.'
          : wordCount > 950
            ? 'Your resume may be too dense. Trim less relevant details to stay concise (1–2 pages).'
            : 'Word count is in the ideal range for readability.',
    },
    {
      id: 'bullet_structure',
      label: 'Bullet-Point Scannability',
      passed: bulletLines.length >= 3,
      value: `${bulletLines.length} bullet lines`,
      hint:
        bulletLines.length >= 3
          ? 'Clear bullet points make scanning effortless for recruiters and parsers.'
          : 'Convert dense paragraphs into concise bullet points starting with action verbs.',
    },
    {
      id: 'action_verbs',
      label: 'Strong Action Verbs',
      passed: usedActionVerbs.length >= 3,
      value: `${usedActionVerbs.length} detected`,
      hint:
        usedActionVerbs.length >= 3
          ? `Good use of impact verbs (e.g. ${usedActionVerbs.slice(0, 4).join(', ')}).`
          : 'Start bullets with strong action verbs such as Built, Implemented, Optimized, or Delivered.',
    },
    {
      id: 'quantifiable_impact',
      label: 'Quantifiable Metrics',
      passed: metricMatches.length >= 2,
      value: `${metricMatches.length} metrics found`,
      hint:
        metricMatches.length >= 2
          ? 'Includes measurable outcomes that strengthen credibility.'
          : 'Add real numbers (percentages, users, latency, counts) where truthful to demonstrate impact.',
    },
    {
      id: 'concise_lines',
      label: 'No Dense Text Walls',
      passed: longLines.length === 0,
      value: longLines.length === 0 ? 'Clean lines' : `${longLines.length} long block(s)`,
      hint:
        longLines.length === 0
          ? 'Lines are concise and scannable.'
          : 'Break paragraphs longer than 260 characters into shorter bullets.',
    },
    {
      id: 'third_person_tone',
      label: 'Professional Impersonal Tone',
      passed: !hasPronouns,
      value: hasPronouns ? 'Uses I/my/we' : 'Resume-standard tone',
      hint: hasPronouns
        ? 'Avoid first-person pronouns (I, my, we) in resume bullets for a crisper professional tone.'
        : 'Uses concise, pronoun-free resume phrasing.',
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);

  return {
    score,
    checks,
    stats: {
      wordCount,
      bulletCount: bulletLines.length,
      actionVerbCount: usedActionVerbs.length,
      metricCount: metricMatches.length,
    },
  };
};

const generateRecommendations = ({
  keywordScore,
  skillScore,
  similarityScore,
  missingSkills,
  missingKeywords,
  completeness,
  formatting,
}) => {
  const recs = [];

  if (missingSkills.length > 0) {
    recs.push({
      category: 'Skills',
      priority: skillScore < 60 ? 'high' : 'medium',
      title: 'Address Missing Relevant Skills',
      description: `The job description references ${missingSkills.slice(0, 6).join(', ')}. Only add skills you genuinely have hands-on experience with — consider weaving them into your Skills or Projects sections.`,
    });
  }

  if (missingKeywords.length > 0) {
    recs.push({
      category: 'Keywords',
      priority: keywordScore < 60 ? 'high' : 'medium',
      title: 'Incorporate High-Value Role Terminology',
      description: `Consider naturally referencing relevant terms such as ${missingKeywords.slice(0, 6).join(', ')} where they accurately describe your experience.`,
    });
  }

  if (similarityScore < 45) {
    recs.push({
      category: 'Alignment',
      priority: 'high',
      title: 'Tailor Your Summary & Project Framing',
      description:
        'Overall TF-IDF similarity is relatively low. Customize your professional summary and top 2–3 project/experience bullets to mirror the core responsibilities of this target role.',
    });
  }

  const missingContact = [];
  if (!completeness.breakdown.contactEmail) missingContact.push('email address');
  if (!completeness.breakdown.contactPhone) missingContact.push('phone number');
  if (!completeness.breakdown.professionalLinks) missingContact.push('LinkedIn/GitHub/portfolio link');
  if (missingContact.length > 0) {
    recs.push({
      category: 'Completeness',
      priority: 'high',
      title: 'Complete Contact Information',
      description: `Add your missing ${missingContact.join(', ')} so recruiters can reach you and review your work easily.`,
    });
  }

  if (!completeness.breakdown.summary) {
    recs.push({
      category: 'Sections',
      priority: 'medium',
      title: 'Add a Focused Professional Summary',
      description:
        'Include a 2–3 sentence summary highlighting your target role, strongest skills, and one concrete achievement.',
    });
  }

  if (!completeness.breakdown.projects && !completeness.breakdown.experience) {
    recs.push({
      category: 'Sections',
      priority: 'high',
      title: 'Add Experience or Project Evidence',
      description:
        'Recruiters look for applied skills. Add academic/personal projects or work/internship experience with concise bullet points.',
    });
  }

  for (const check of formatting.checks) {
    if (!check.passed) {
      recs.push({
        category: 'Formatting',
        priority: check.id === 'quantifiable_impact' || check.id === 'action_verbs' ? 'medium' : 'low',
        title: check.label,
        description: check.hint,
      });
    }
  }

  if (recs.length === 0) {
    recs.push({
      category: 'Polish',
      priority: 'low',
      title: 'Strong Alignment Achieved',
      description:
        'Your resume aligns well with this job description. Do a quick final proofread for dates, links, and formatting before submitting.',
    });
  }

  const priorityRank = { high: 0, medium: 1, low: 2 };
  return recs.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]).slice(0, 10);
};

/**
 * Runs complete ATS compatibility analysis.
 */
const analyzeResume = ({
  resumeText,
  jobDescription,
  structuredResume = null,
  weights = DEFAULT_WEIGHTS,
}) => {
  const normalizedWeights = { ...DEFAULT_WEIGHTS, ...weights };
  const weightSum =
    normalizedWeights.keyword +
    normalizedWeights.skill +
    normalizedWeights.similarity +
    normalizedWeights.completeness +
    normalizedWeights.formatting;

  const w = {
    keyword: normalizedWeights.keyword / weightSum,
    skill: normalizedWeights.skill / weightSum,
    similarity: normalizedWeights.similarity / weightSum,
    completeness: normalizedWeights.completeness / weightSum,
    formatting: normalizedWeights.formatting / weightSum,
  };

  const normalizedResumeText = normalizeText(resumeText);
  const resumeStems = new Set(
    tokenize(resumeText, { removeStopwords: true, stem: true, minLength: 2 })
  );

  // 1. Keyword relevance (deduplicated weighted keywords from JD)
  const jdKeywords = extractWeightedKeywords(jobDescription, 30);
  const matchedKeywords = [];
  const missingKeywords = [];
  let totalKeywordWeight = 0;
  let matchedKeywordWeight = 0;

  for (const kw of jdKeywords) {
    totalKeywordWeight += kw.weight;
    if (keywordMatchesText(kw, normalizedResumeText, resumeStems)) {
      matchedKeywords.push(kw.display);
      matchedKeywordWeight += kw.weight;
    } else {
      missingKeywords.push(kw.display);
    }
  }

  const keywordScore =
    totalKeywordWeight > 0 ? Math.round((matchedKeywordWeight / totalKeywordWeight) * 100) : 0;

  // 2. Technical & domain skill matching (canonical deduplicated taxonomy)
  const jdSkills = extractSkills(jobDescription);
  const resumeSkillsSet = new Set(extractSkills(resumeText));
  const matchedSkills = [];
  const missingSkills = [];

  for (const skill of jdSkills) {
    if (resumeSkillsSet.has(skill)) {
      matchedSkills.push(formatSkillDisplay(skill));
    } else {
      missingSkills.push(formatSkillDisplay(skill));
    }
  }

  const skillScore =
    jdSkills.length > 0
      ? Math.round((matchedSkills.length / jdSkills.length) * 100)
      : keywordScore; // Fallback smoothly if JD lists zero taxonomy skills

  // 3. TF-IDF + Cosine similarity (rescaled conservatively because short-vs-long cosine scores
  // naturally sit lower than 1.0 even for strong matches, capped at 100).
  const rawCosine = computeTextSimilarity(resumeText, jobDescription);
  const similarityScore = Math.min(100, Math.round(rawCosine * 165));

  // 4. Resume section & contact completeness
  const completeness = evaluateCompleteness(resumeText, structuredResume);
  const completenessScore = completeness.score;

  // 5. Readability & formatting indicators
  const formatting = evaluateFormattingAndReadability(resumeText);
  const formattingScore = formatting.score;

  const overallScore = Math.min(
    100,
    Math.round(
      keywordScore * w.keyword +
        skillScore * w.skill +
        similarityScore * w.similarity +
        completenessScore * w.completeness +
        formattingScore * w.formatting
    )
  );

  const recommendations = generateRecommendations({
    keywordScore,
    skillScore,
    similarityScore,
    missingSkills,
    missingKeywords,
    completeness,
    formatting,
  });

  return {
    overallScore,
    keywordScore,
    skillScore,
    similarityScore,
    completenessScore,
    formattingScore,
    matchedKeywords: [...new Set(matchedKeywords)],
    missingKeywords: [...new Set(missingKeywords)],
    matchedSkills: [...new Set(matchedSkills)],
    missingSkills: [...new Set(missingSkills)],
    sectionBreakdown: completeness.breakdown,
    formattingChecks: formatting.checks,
    recommendations,
    weights: {
      keyword: Number(w.keyword.toFixed(2)),
      skill: Number(w.skill.toFixed(2)),
      similarity: Number(w.similarity.toFixed(2)),
      completeness: Number(w.completeness.toFixed(2)),
      formatting: Number(w.formatting.toFixed(2)),
    },
    metrics: {
      rawCosineSimilarity: Number(rawCosine.toFixed(4)),
      jdKeywordCount: jdKeywords.length,
      jdSkillCount: jdSkills.length,
      resumeWordCount: formatting.stats.wordCount,
      bulletCount: formatting.stats.bulletCount,
      actionVerbCount: formatting.stats.actionVerbCount,
      metricCount: formatting.stats.metricCount,
      disclaimer:
        'Internal resume-to-job-description compatibility estimate computed via TF-IDF, cosine similarity, deduplicated keyword weighting, and skill taxonomy matching. It does not predict an employer ATS decision or guarantee interviews.',
    },
  };
};

module.exports = {
  DEFAULT_WEIGHTS,
  analyzeResume,
  evaluateCompleteness,
  evaluateFormattingAndReadability,
};
