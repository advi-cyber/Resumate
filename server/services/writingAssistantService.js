/**
 * Resumate Rule-Based Writing Assistant Service
 *
 * Works 100% offline with zero paid APIs.
 * Never fabricates qualifications, metrics, technologies, or experience.
 * Optional local Ollama enhancement is supported strictly when enabled and requested.
 */

const { generateWithOllama } = require('./ollamaService');

const WEAK_PHRASE_REPLACEMENTS = [
  { pattern: /\bresponsible for working on\s+(?:the\s+)?/gi, replacement: 'developed ', label: 'Strengthened "responsible for working on" → "developed"' },
  { pattern: /\bworked on building\s+(?:a\s+)?/gi, replacement: 'built a ', label: 'Tightened "worked on building" → "built"' },
  { pattern: /\bresponsible for\s+(?:the\s+)?/gi, replacement: 'managed ', label: 'Replaced passive "responsible for"' },
  { pattern: /\btasked with\s+/gi, replacement: 'executed ', label: 'Replaced passive "tasked with"' },
  { pattern: /\bworked on\s+/gi, replacement: 'developed ', label: 'Strengthened "worked on" → "developed"' },
  { pattern: /\bhelped\s+(?:to\s+)?(?:with\s+)?/gi, replacement: 'assisted in ', label: 'Refined "helped" to formal phrasing' },
  { pattern: /\bmade\s+(?:a\s+)?/gi, replacement: 'built ', label: 'Upgraded "made" → "built"' },
  { pattern: /\bfixed\s+/gi, replacement: 'resolved ', label: 'Upgraded "fixed" → "resolved"' },
  { pattern: /\bused\s+/gi, replacement: 'leveraged ', label: 'Upgraded "used" → "leveraged"' },
  { pattern: /\bdid\s+/gi, replacement: 'completed ', label: 'Upgraded vague verb "did"' },
  { pattern: /\bgot\s+/gi, replacement: 'achieved ', label: 'Upgraded informal verb "got"' },
  { pattern: /\bin order to\b/gi, replacement: 'to', label: 'Trimmed wordy "in order to" → "to"' },
  { pattern: /\bdue to the fact that\b/gi, replacement: 'because', label: 'Simplified "due to the fact that"' },
  { pattern: /\ba lot of\b/gi, replacement: 'multiple', label: 'Replaced informal "a lot of"' },
  { pattern: /\bbasically\b\s*/gi, replacement: '', label: 'Removed filler word "basically"' },
  { pattern: /\bactually\b\s*/gi, replacement: '', label: 'Removed filler word "actually"' },
  { pattern: /\bvery\s+good\b/gi, replacement: 'strong', label: 'Replaced "very good" → "strong"' },
  { pattern: /\bvery\s+/gi, replacement: '', label: 'Removed weak intensifier "very"' },
  { pattern: /\bkind of\b\s*/gi, replacement: '', label: 'Removed hedging phrase "kind of"' },
  { pattern: /\bsort of\b\s*/gi, replacement: '', label: 'Removed hedging phrase "sort of"' },
  { pattern: /\bstuff\b/gi, replacement: 'tasks', label: 'Replaced informal "stuff"' },
  { pattern: /\bthings\b/gi, replacement: 'components', label: 'Replaced vague "things"' },
  { pattern: /\bwas able to\b/gi, replacement: 'successfully', label: 'Tightened "was able to"' },
  { pattern: /\bhad the opportunity to\b/gi, replacement: 'collaborated to', label: 'Tightened verbose opener' },
  { pattern: /\bsuccessfully\s+successfully\b/gi, replacement: 'successfully', label: 'Removed duplicate adverb' },
];

const GRAMMAR_FIXES = [
  { pattern: /\bi\b/g, replacement: 'I', label: 'Capitalized pronoun "I"' },
  { pattern: /\s+([,.;:!?])/g, replacement: '$1', label: 'Removed space before punctuation' },
  { pattern: /([,;:])([A-Za-z])/g, replacement: '$1 $2', label: 'Added space after punctuation' },
  { pattern: /\.{2,}/g, replacement: '.', label: 'Normalized repeated periods' },
  { pattern: /  +/g, replacement: ' ', label: 'Normalized extra whitespace' },
  { pattern: /\bjs\b/g, replacement: 'JavaScript', label: 'Standardized "js" → "JavaScript"' },
  { pattern: /\bnodejs\b/gi, replacement: 'Node.js', label: 'Standardized "nodejs" → "Node.js"' },
  { pattern: /\breactjs\b/gi, replacement: 'React.js', label: 'Standardized "reactjs" → "React.js"' },
  { pattern: /\bnextjs\b/gi, replacement: 'Next.js', label: 'Standardized "nextjs" → "Next.js"' },
  { pattern: /\bexpressjs\b/gi, replacement: 'Express.js', label: 'Standardized "expressjs" → "Express.js"' },
  { pattern: /\bhtml5\b/gi, replacement: 'HTML5', label: 'Standardized casing "HTML5"' },
  { pattern: /\bcss3\b/gi, replacement: 'CSS3', label: 'Standardized casing "CSS3"' },
  { pattern: /\bapi(s?)\b/gi, replacement: 'API$1', label: 'Capitalized acronym "API"' },
  { pattern: /\bsql\b/gi, replacement: 'SQL', label: 'Capitalized acronym "SQL"' },
  { pattern: /\baws\b/gi, replacement: 'AWS', label: 'Capitalized acronym "AWS"' },
  { pattern: /\bgit hub\b/gi, replacement: 'GitHub', label: 'Standardized "GitHub"' },
  { pattern: /\blinked in\b/gi, replacement: 'LinkedIn', label: 'Standardized "LinkedIn"' },
  { pattern: /\bteh\b/gi, replacement: 'the', label: 'Fixed typo "teh" → "the"' },
  { pattern: /\brecieved\b/gi, replacement: 'received', label: 'Fixed spelling "recieved" → "received"' },
  { pattern: /\bseperate\b/gi, replacement: 'separate', label: 'Fixed spelling "seperate" → "separate"' },
  { pattern: /\bdevelope\b/gi, replacement: 'develop', label: 'Fixed spelling "develope" → "develop"' },
  { pattern: /\bmaintan\b/gi, replacement: 'maintain', label: 'Fixed spelling "maintan" → "maintain"' },
  { pattern: /\benviroment\b/gi, replacement: 'environment', label: 'Fixed spelling "enviroment" → "environment"' },
  { pattern: /\bperformace\b/gi, replacement: 'performance', label: 'Fixed spelling "performace" → "performance"' },
  { pattern: /\bmanagment\b/gi, replacement: 'management', label: 'Fixed spelling "managment" → "management"' },
  { pattern: /\bimplmented\b/gi, replacement: 'implemented', label: 'Fixed spelling "implmented" → "implemented"' },
];

const FIRST_PERSON_FIXES = [
  { pattern: /^I\s+(?:was\s+)?responsible\s+for\s+working\s+on\s+/i, replacement: 'Developed ', label: 'Strengthened opener "I was responsible for working on" → "Developed"' },
  { pattern: /^I\s+(was\s+)?responsible\s+for\s+/i, replacement: 'Managed ', label: 'Removed first-person opener "I was responsible for"' },
  { pattern: /^I\s+worked\s+on\s+/i, replacement: 'Developed ', label: 'Removed first-person opener "I worked on"' },
  { pattern: /^I\s+built\s+/i, replacement: 'Built ', label: 'Removed first-person pronoun "I"' },
  { pattern: /^I\s+created\s+/i, replacement: 'Created ', label: 'Removed first-person pronoun "I"' },
  { pattern: /^I\s+developed\s+/i, replacement: 'Developed ', label: 'Removed first-person pronoun "I"' },
  { pattern: /^I\s+implemented\s+/i, replacement: 'Implemented ', label: 'Removed first-person pronoun "I"' },
  { pattern: /^I\s+designed\s+/i, replacement: 'Designed ', label: 'Removed first-person pronoun "I"' },
  { pattern: /^I\s+managed\s+/i, replacement: 'Managed ', label: 'Removed first-person pronoun "I"' },
  { pattern: /^I\s+led\s+/i, replacement: 'Led ', label: 'Removed first-person pronoun "I"' },
  { pattern: /^I\s+assisted\s+(?:with|in)\s+/i, replacement: 'Supported ', label: 'Removed first-person opener "I assisted"' },
  { pattern: /^I\s+helped\s+(?:to\s+)?/i, replacement: 'Contributed to ', label: 'Removed first-person opener "I helped"' },
  { pattern: /^I\s+am\s+a\s+/i, replacement: '', label: 'Removed filler opener "I am a"' },
  { pattern: /^My\s+role\s+was\s+to\s+/i, replacement: '', label: 'Removed passive opener "My role was to"' },
  { pattern: /\b(?:my|our)\s+team\b/gi, replacement: 'the engineering team', label: 'Shifted to third-person phrasing' },
];

const ACTION_VERBS_BY_SECTION = {
  summary: ['Results-driven', 'Detail-oriented', 'Analytical', 'Collaborative', 'Solution-focused', 'Proactive'],
  experience: ['Architected', 'Delivered', 'Engineered', 'Implemented', 'Led', 'Optimized', 'Reduced', 'Scaled', 'Streamlined'],
  project: ['Built', 'Created', 'Designed', 'Deployed', 'Integrated', 'Developed', 'Engineered', 'Launched', 'Tested'],
  skills: ['Proficient in', 'Experienced with', 'Applied', 'Leveraged', 'Specialized in'],
  achievement: ['Achieved', 'Earned', 'Ranked', 'Secured', 'Recognized for', 'Awarded', 'Improved'],
};

const capitalizeFirst = (str) => {
  const trimmed = str.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
};

const ensureSentenceEnding = (str, isSummary) => {
  const trimmed = str.trim();
  if (!trimmed) return '';
  if (isSummary && !/[.!?]$/.test(trimmed)) {
    return `${trimmed}.`;
  }
  return trimmed;
};

const applyRules = (input, rules, changes) => {
  let out = input;
  for (const rule of rules) {
    if (rule.pattern.test(out)) {
      rule.pattern.lastIndex = 0;
      const next = out.replace(rule.pattern, rule.replacement);
      if (next !== out) {
        out = next;
        if (!changes.includes(rule.label)) changes.push(rule.label);
      }
    }
  }
  return out;
};

const makeConcise = (text, changes) => {
  let out = text;
  const conciseRules = [
    { pattern: /\bwith the goal of\b/gi, replacement: 'to', label: 'Shortened "with the goal of" → "to"' },
    { pattern: /\bin an effort to\b/gi, replacement: 'to', label: 'Shortened "in an effort to" → "to"' },
    { pattern: /\bat the same time\b/gi, replacement: 'while', label: 'Shortened "at the same time"' },
    { pattern: /\bin a timely manner\b/gi, replacement: 'promptly', label: 'Shortened "in a timely manner"' },
    { pattern: /\bon a daily basis\b/gi, replacement: 'daily', label: 'Shortened "on a daily basis"' },
    { pattern: /\bfor the purpose of\b/gi, replacement: 'for', label: 'Shortened "for the purpose of"' },
    { pattern: /\bin addition to\b/gi, replacement: 'and', label: 'Shortened "in addition to"' },
    { pattern: /\bhas the ability to\b/gi, replacement: 'can', label: 'Shortened "has the ability to"' },
    { pattern: /\bis able to\b/gi, replacement: 'can', label: 'Shortened "is able to"' },
    { pattern: /\bwas responsible for managing\b/gi, replacement: 'managed', label: 'Collapsed redundant verb phrase' },
    { pattern: /\bplayed a key role in\b/gi, replacement: 'drove', label: 'Collapsed "played a key role in"' },
    { pattern: /\bworked closely with\b/gi, replacement: 'partnered with', label: 'Tightened "worked closely with"' },
    { pattern: /\ba wide range of\b/gi, replacement: 'diverse', label: 'Shortened "a wide range of"' },
    { pattern: /\bvarious different\b/gi, replacement: 'various', label: 'Removed redundant "different"' },
    { pattern: /\bend result\b/gi, replacement: 'result', label: 'Removed redundant "end"' },
    { pattern: /\bpast experience\b/gi, replacement: 'experience', label: 'Removed redundant "past"' },
    { pattern: /\bfuture plans\b/gi, replacement: 'plans', label: 'Removed redundant "future"' },
  ];
  out = applyRules(out, conciseRules, changes);
  return out;
};

const checkActionVerbOpener = (line, sectionType, changes) => {
  const verbs = ACTION_VERBS_BY_SECTION[sectionType] || ACTION_VERBS_BY_SECTION.experience;
  if (sectionType === 'summary' || sectionType === 'skills') return line;

  const firstWord = (line.split(/\s+/)[0] || '').replace(/[^a-z]/gi, '').toLowerCase();
  const weakOpeners = new Set(['handled', 'did', 'worked', 'helped', 'made', 'got', 'used', 'was', 'were', 'had', 'tasked']);
  if (weakOpeners.has(firstWord)) {
    const suggested = verbs[0];
    changes.push(`Upgraded weak opener "${firstWord}" — consider alternatives like ${verbs.slice(0, 4).join(', ')}`);
    return `${suggested} ${line.split(/\s+/).slice(1).join(' ')}`;
  }
  return line;
};

const improveSingleLine = (rawLine, { sectionType, mode }, changes) => {
  const isBullet = /^[-•*]\s+/.test(rawLine);
  let line = rawLine.replace(/^[-•*]\s+/, '').trim();
  if (!line) return rawLine;

  // Always fix clean grammar/spelling/casing in every mode
  line = applyRules(line, GRAMMAR_FIXES, changes);

  if (mode === 'improve' || mode === 'professional' || mode === 'action-verbs') {
    line = applyRules(line, FIRST_PERSON_FIXES, changes);
    line = applyRules(line, WEAK_PHRASE_REPLACEMENTS, changes);
    if (mode === 'action-verbs' || mode === 'improve') {
      line = checkActionVerbOpener(line, sectionType, changes);
    }
  }

  if (mode === 'concise') {
    line = applyRules(line, FIRST_PERSON_FIXES, changes);
    line = makeConcise(line, changes);
    line = applyRules(line, WEAK_PHRASE_REPLACEMENTS, changes);
  }

  if (mode === 'clarity') {
    line = makeConcise(line, changes);
    line = applyRules(line, WEAK_PHRASE_REPLACEMENTS, changes);
  }

  // Re-normalize whitespace after chained replacements
  line = line.replace(/\s+/g, ' ').trim();
  line = capitalizeFirst(line);
  line = ensureSentenceEnding(line, sectionType === 'summary');

  return isBullet ? `- ${line}` : line;
};

const improveText = async ({ text, sectionType = 'experience', mode = 'improve', useOllama = false }) => {
  const changes = [];
  const warnings = [];
  let engine = 'rule-based';

  // Optional local Ollama generative enhancement (never blocks when unavailable)
  if (useOllama) {
    const prompt = [
      'You are a truthful resume editor.',
      `Rewrite the following ${sectionType} text using mode "${mode}".`,
      'Rules: Do NOT invent any skills, numbers, metrics, companies, or achievements that are not in the original text.',
      'Return ONLY the improved text with no intro or commentary.',
      '',
      `Original:\n${text}`,
    ].join('\n');

    const ollamaResult = await generateWithOllama(prompt);
    if (ollamaResult) {
      return {
        original: text,
        improved: ollamaResult,
        engine: 'ollama',
        mode,
        sectionType,
        changes: ['Refined with local Ollama model (review carefully to ensure factual accuracy).'],
        suggestedActionVerbs: ACTION_VERBS_BY_SECTION[sectionType] || ACTION_VERBS_BY_SECTION.experience,
        tips: [],
      };
    }
    warnings.push('Local Ollama was unavailable or disabled; returned rule-based improvement instead.');
  }

  const lines = text.split('\n');
  const improvedLines = lines.map((line) => (line.trim() ? improveSingleLine(line, { sectionType, mode }, changes) : ''));
  const improved = improvedLines.join('\n').trim();

  // Construct helpful, non-fabricating editorial tips
  const tips = [];
  if (sectionType !== 'skills' && sectionType !== 'summary' && !/\d+/.test(text)) {
    tips.push('If truthfully measurable, add a concrete number (e.g., team size, users, response time, or count).');
  }
  if (text.length > 260 && sectionType !== 'summary') {
    tips.push('Consider splitting long descriptions into 2 short, scannable bullet points.');
  }
  if (improved === text.trim()) {
    tips.push('Your wording is already clean for this mode. Try another mode or add measurable outcomes.');
  }

  return {
    original: text,
    improved,
    engine,
    mode,
    sectionType,
    changes: changes.length > 0 ? changes : ['Normalized formatting and checked grammar rules.'],
    warnings,
    suggestedActionVerbs: ACTION_VERBS_BY_SECTION[sectionType] || ACTION_VERBS_BY_SECTION.experience,
    tips,
  };
};

/**
 * Generates tailored professional summary drafts strictly from user-provided info.
 * Never fabricates years, companies, or achievements.
 */
const buildSummaryDrafts = async ({ role, level = 'graduate', skills = [], highlight = '', useOllama = false }) => {
  const cleanRole = role.trim();
  const cleanSkills = skills.map((s) => s.trim()).filter(Boolean).slice(0, 6);
  const skillsPhrase = cleanSkills.length > 0 ? cleanSkills.join(', ') : 'modern software development practices';
  const cleanHighlight = highlight.trim().replace(/\.$/, '');

  const levelPrefix = {
    student: 'Motivated Computer Science / Engineering student',
    graduate: 'Detail-oriented recent graduate',
    entry: 'Proactive entry-level professional',
    mid: 'Results-focused professional',
    senior: 'Experienced technical professional',
  }[level] || 'Detail-oriented candidate';

  if (useOllama) {
    const prompt = [
      'Write 2 concise, truthful professional resume summaries (2-3 sentences each).',
      'Do NOT fabricate years of experience, employers, metrics, or certifications.',
      `Target Role: ${cleanRole}`,
      `Level: ${level}`,
      `Skills: ${skillsPhrase}`,
      cleanHighlight ? `User-provided highlight: ${cleanHighlight}` : '',
      'Separate the two options with "---". Return only the summaries.',
    ]
      .filter(Boolean)
      .join('\n');

    const ollamaText = await generateWithOllama(prompt);
    if (ollamaText) {
      const options = ollamaText
        .split('---')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 3);
      if (options.length > 0) {
        return { engine: 'ollama', options, warnings: [] };
      }
    }
  }

  const highlightSentence = cleanHighlight
    ? ` Highlighted by ${cleanHighlight.charAt(0).toLowerCase()}${cleanHighlight.slice(1)}.`
    : ' Committed to writing clean, maintainable work and learning rapidly within collaborative teams.';

  const options = [
    `${levelPrefix} targeting a ${cleanRole} role, with hands-on proficiency in ${skillsPhrase}.${highlightSentence}`,
    `Aspiring ${cleanRole} focused on delivering reliable, user-centered outcomes using ${skillsPhrase}.${cleanHighlight ? ` ${capitalizeFirst(cleanHighlight)}.` : ' Brings strong problem-solving fundamentals and clear technical communication.'}`,
    `Analytical and adaptable ${cleanRole} candidate skilled in ${skillsPhrase}. Eager to contribute practical engineering rigor, continuous improvement, and dependable execution to a growing team.`,
  ];

  return {
    engine: 'rule-based',
    options,
    warnings: useOllama ? ['Local Ollama was unavailable or disabled; generated structured templates instead.'] : [],
  };
};

module.exports = {
  improveText,
  buildSummaryDrafts,
  ACTION_VERBS_BY_SECTION,
};
