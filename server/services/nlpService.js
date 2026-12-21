/**
 * Resumate NLP Engine
 * Provides deterministic, transparent natural language processing:
 * - Text normalization & tokenization (preserving tech tokens like C++, C#, Node.js, CI/CD)
 * - Stopword removal & lightweight suffix normalization
 * - Skill extraction against a curated taxonomy with alias canonicalization
 * - Unigram & bigram keyword extraction ranked by weighted importance
 * - TF-IDF vectorization & Cosine similarity
 */

const STOPWORDS = new Set([
  'a', 'about', 'above', 'across', 'after', 'again', 'against', 'all', 'also', 'am',
  'an', 'and', 'any', 'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being',
  'below', 'between', 'both', 'but', 'by', 'can', 'could', 'did', 'do', 'does', 'doing',
  'done', 'down', 'during', 'each', 'either', 'else', 'etc', 'even', 'every', 'few',
  'for', 'from', 'further', 'get', 'got', 'had', 'has', 'have', 'having', 'he', 'her',
  'here', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'however', 'i', 'if', 'in',
  'including', 'into', 'is', 'it', 'its', 'itself', 'just', 'keep', 'like', 'make', 'many',
  'may', 'me', 'might', 'more', 'most', 'much', 'must', 'my', 'myself', 'need', 'no', 'nor',
  'not', 'now', 'of', 'off', 'on', 'once', 'one', 'only', 'or', 'other', 'our', 'ours',
  'ourselves', 'out', 'over', 'own', 'per', 'plus', 'same', 'she', 'should', 'since', 'so',
  'some', 'such', 'take', 'than', 'that', 'the', 'their', 'theirs', 'them', 'themselves',
  'then', 'there', 'therefore', 'these', 'they', 'this', 'those', 'through', 'throughout',
  'to', 'too', 'under', 'until', 'up', 'upon', 'us', 'use', 'using', 'used', 'very', 'via',
  'was', 'we', 'well', 'were', 'what', 'when', 'where', 'which', 'while', 'who', 'whom',
  'why', 'will', 'with', 'within', 'without', 'would', 'yet', 'you', 'your', 'yours',
  'yourself',
  // Common job-posting boilerplate words (low discriminative value)
  'ability', 'able', 'apply', 'applicant', 'applicants', 'benefits', 'candidate', 'candidates',
  'company', 'competitive', 'days', 'description', 'diversity', 'equal', 'employer', 'employment',
  'environment', 'excellent', 'experience', 'experienced', 'fast', 'paced', 'gender', 'good',
  'great', 'help', 'ideal', 'impact', 'individual', 'join', 'job', 'knowledge', 'looking',
  'minimum', 'mission', 'nice', 'opportunity', 'organization', 'overview', 'passion', 'passionate',
  'people', 'plus', 'position', 'preferred', 'qualified', 'race', 'related', 'religion', 'required',
  'requirement', 'requirements', 'responsibilities', 'responsibility', 'role', 'salary', 'seeking',
  'sexual', 'orientation', 'status', 'strong', 'successful', 'team', 'teams', 'things', 'time',
  'understanding', 'veteran', 'work', 'working', 'world', 'year', 'years', 'day', 'month', 'months',
  'new', 'high', 'highly', 'best', 'based', 'build', 'building', 'create', 'creating', 'ensure',
  'focus', 'focused', 'grow', 'growth', 'high', 'level', 'part', 'please', 'provide', 'responsible',
  'self', 'starter', 'skills', 'skill', 'solution', 'solutions', 'support', 'technical', 'technology',
  'tools', 'type', 'understanding', 'value', 'values', 'various', 'written', 'verbal', 'bachelor',
  'degree', 'equivalent', 'equivalent', 'full', 'remote', 'hybrid', 'onsite', 'office', 'location',
  'about', 'who', 'what', 'youll', 'weve', 'dont', 'cant', 'wont', 'shouldnt', 'youre', 'were',
]);

// Curated technical & professional skill taxonomy with canonical names and aliases.
const SKILL_TAXONOMY = [
  // Programming Languages
  { name: 'javascript', aliases: ['javascript', 'js', 'ecmascript', 'es6', 'es2020'] },
  { name: 'typescript', aliases: ['typescript', 'ts'] },
  { name: 'python', aliases: ['python', 'python3', 'py'] },
  { name: 'java', aliases: ['java', 'core java', 'java 17', 'java 21'] },
  { name: 'c++', aliases: ['c++', 'cpp'] },
  { name: 'c#', aliases: ['c#', 'csharp', 'c sharp'] },
  { name: 'c', aliases: ['c language', 'ansi c'] },
  { name: 'go', aliases: ['golang', 'go language'] },
  { name: 'rust', aliases: ['rust'] },
  { name: 'php', aliases: ['php'] },
  { name: 'ruby', aliases: ['ruby'] },
  { name: 'swift', aliases: ['swift'] },
  { name: 'kotlin', aliases: ['kotlin'] },
  { name: 'scala', aliases: ['scala'] },
  { name: 'r', aliases: ['r programming', 'r language'] },
  { name: 'sql', aliases: ['sql', 'structured query language'] },
  { name: 'bash', aliases: ['bash', 'shell scripting', 'shell'] },
  { name: 'html', aliases: ['html', 'html5'] },
  { name: 'css', aliases: ['css', 'css3'] },
  { name: 'sass', aliases: ['sass', 'scss'] },

  // Frontend
  { name: 'react', aliases: ['react', 'reactjs', 'react.js'] },
  { name: 'next.js', aliases: ['next.js', 'nextjs', 'next js'] },
  { name: 'vue.js', aliases: ['vue', 'vuejs', 'vue.js'] },
  { name: 'angular', aliases: ['angular', 'angularjs'] },
  { name: 'svelte', aliases: ['svelte', 'sveltekit'] },
  { name: 'redux', aliases: ['redux', 'redux toolkit'] },
  { name: 'tailwind css', aliases: ['tailwind', 'tailwindcss', 'tailwind css'] },
  { name: 'bootstrap', aliases: ['bootstrap'] },
  { name: 'material ui', aliases: ['material ui', 'mui'] },
  { name: 'vite', aliases: ['vite', 'vitejs'] },
  { name: 'webpack', aliases: ['webpack'] },
  { name: 'jquery', aliases: ['jquery'] },
  { name: 'responsive design', aliases: ['responsive design', 'responsive web design', 'mobile first'] },
  { name: 'accessibility', aliases: ['accessibility', 'a11y', 'wcag'] },
  { name: 'ui/ux', aliases: ['ui/ux', 'ui ux', 'user interface', 'user experience'] },
  { name: 'figma', aliases: ['figma'] },

  // Backend & APIs
  { name: 'node.js', aliases: ['node.js', 'nodejs', 'node js', 'node'] },
  { name: 'express.js', aliases: ['express', 'expressjs', 'express.js'] },
  { name: 'nestjs', aliases: ['nestjs', 'nest.js'] },
  { name: 'django', aliases: ['django'] },
  { name: 'flask', aliases: ['flask'] },
  { name: 'fastapi', aliases: ['fastapi', 'fast api'] },
  { name: 'spring boot', aliases: ['spring boot', 'springboot', 'spring framework'] },
  { name: 'asp.net', aliases: ['asp.net', 'dotnet', '.net', '.net core'] },
  { name: 'ruby on rails', aliases: ['ruby on rails', 'rails'] },
  { name: 'laravel', aliases: ['laravel'] },
  { name: 'rest api', aliases: ['rest api', 'rest apis', 'restful', 'restful api', 'restful apis', 'rest'] },
  { name: 'graphql', aliases: ['graphql', 'graph ql'] },
  { name: 'grpc', aliases: ['grpc'] },
  { name: 'websockets', aliases: ['websocket', 'websockets', 'socket.io'] },
  { name: 'microservices', aliases: ['microservice', 'microservices'] },
  { name: 'jwt', aliases: ['jwt', 'json web token', 'json web tokens'] },
  { name: 'oauth', aliases: ['oauth', 'oauth2', 'oauth 2.0'] },
  { name: 'authentication', aliases: ['authentication', 'authorization', 'rbac'] },

  // Databases & Caching
  { name: 'mongodb', aliases: ['mongodb', 'mongo', 'mongoose'] },
  { name: 'postgresql', aliases: ['postgresql', 'postgres', 'psql'] },
  { name: 'mysql', aliases: ['mysql'] },
  { name: 'sqlite', aliases: ['sqlite'] },
  { name: 'sql server', aliases: ['sql server', 'mssql'] },
  { name: 'oracle', aliases: ['oracle db', 'oracle database'] },
  { name: 'redis', aliases: ['redis'] },
  { name: 'elasticsearch', aliases: ['elasticsearch', 'elastic search'] },
  { name: 'firebase', aliases: ['firebase', 'firestore'] },
  { name: 'supabase', aliases: ['supabase'] },
  { name: 'dynamodb', aliases: ['dynamodb', 'dynamo db'] },
  { name: 'prisma', aliases: ['prisma', 'prisma orm'] },

  // Cloud, DevOps & Tooling
  { name: 'aws', aliases: ['aws', 'amazon web services', 'ec2', 's3', 'lambda'] },
  { name: 'azure', aliases: ['azure', 'microsoft azure'] },
  { name: 'gcp', aliases: ['gcp', 'google cloud', 'google cloud platform'] },
  { name: 'docker', aliases: ['docker', 'containerization', 'containers'] },
  { name: 'kubernetes', aliases: ['kubernetes', 'k8s'] },
  { name: 'terraform', aliases: ['terraform'] },
  { name: 'ansible', aliases: ['ansible'] },
  { name: 'ci/cd', aliases: ['ci/cd', 'cicd', 'continuous integration', 'continuous deployment', 'continuous delivery'] },
  { name: 'github actions', aliases: ['github actions', 'gh actions'] },
  { name: 'jenkins', aliases: ['jenkins'] },
  { name: 'gitlab ci', aliases: ['gitlab ci', 'gitlab'] },
  { name: 'git', aliases: ['git', 'version control'] },
  { name: 'github', aliases: ['github'] },
  { name: 'linux', aliases: ['linux', 'unix', 'ubuntu'] },
  { name: 'nginx', aliases: ['nginx'] },
  { name: 'vercel', aliases: ['vercel'] },
  { name: 'render', aliases: ['render'] },
  { name: 'netlify', aliases: ['netlify'] },
  { name: 'heroku', aliases: ['heroku'] },
  { name: 'prometheus', aliases: ['prometheus'] },
  { name: 'grafana', aliases: ['grafana'] },
  { name: 'sentry', aliases: ['sentry'] },

  // Testing & QA
  { name: 'jest', aliases: ['jest'] },
  { name: 'vitest', aliases: ['vitest'] },
  { name: 'mocha', aliases: ['mocha'] },
  { name: 'cypress', aliases: ['cypress'] },
  { name: 'playwright', aliases: ['playwright'] },
  { name: 'selenium', aliases: ['selenium'] },
  { name: 'supertest', aliases: ['supertest'] },
  { name: 'react testing library', aliases: ['react testing library', 'testing library'] },
  { name: 'junit', aliases: ['junit'] },
  { name: 'pytest', aliases: ['pytest'] },
  { name: 'unit testing', aliases: ['unit testing', 'unit tests'] },
  { name: 'integration testing', aliases: ['integration testing', 'integration tests'] },
  { name: 'tdd', aliases: ['tdd', 'test driven development', 'test-driven development'] },
  { name: 'postman', aliases: ['postman'] },

  // Data, AI & ML
  { name: 'machine learning', aliases: ['machine learning', 'ml'] },
  { name: 'deep learning', aliases: ['deep learning', 'neural networks'] },
  { name: 'nlp', aliases: ['nlp', 'natural language processing'] },
  { name: 'computer vision', aliases: ['computer vision', 'opencv'] },
  { name: 'tensorflow', aliases: ['tensorflow', 'tf'] },
  { name: 'pytorch', aliases: ['pytorch'] },
  { name: 'scikit-learn', aliases: ['scikit-learn', 'sklearn'] },
  { name: 'pandas', aliases: ['pandas'] },
  { name: 'numpy', aliases: ['numpy'] },
  { name: 'matplotlib', aliases: ['matplotlib'] },
  { name: 'data analysis', aliases: ['data analysis', 'data analytics'] },
  { name: 'data visualization', aliases: ['data visualization', 'power bi', 'tableau', 'recharts', 'chart.js'] },
  { name: 'etl', aliases: ['etl', 'data pipelines', 'data pipeline'] },
  { name: 'apache spark', aliases: ['apache spark', 'pyspark'] },
  { name: 'kafka', aliases: ['kafka', 'apache kafka'] },
  { name: 'llm', aliases: ['llm', 'llms', 'large language model', 'large language models', 'generative ai'] },
  { name: 'rag', aliases: ['rag', 'retrieval augmented generation'] },
  { name: 'langchain', aliases: ['langchain'] },
  { name: 'excel', aliases: ['microsoft excel', 'excel'] },

  // Mobile
  { name: 'react native', aliases: ['react native'] },
  { name: 'flutter', aliases: ['flutter'] },
  { name: 'android', aliases: ['android', 'android studio'] },
  { name: 'ios', aliases: ['ios development', 'xcode'] },

  // CS Fundamentals & Methodologies
  { name: 'data structures', aliases: ['data structures', 'dsa'] },
  { name: 'algorithms', aliases: ['algorithms', 'algorithmic'] },
  { name: 'oop', aliases: ['oop', 'object oriented programming', 'object-oriented programming'] },
  { name: 'system design', aliases: ['system design', 'distributed systems', 'scalability'] },
  { name: 'design patterns', aliases: ['design patterns'] },
  { name: 'agile', aliases: ['agile', 'scrum', 'kanban'] },
  { name: 'jira', aliases: ['jira'] },
  { name: 'api security', aliases: ['owasp', 'cybersecurity', 'security best practices', 'rate limiting', 'helmet'] },
  { name: 'performance optimization', aliases: ['performance optimization', 'caching', 'latency', 'optimization'] },

  // Professional / Soft Skills
  { name: 'problem solving', aliases: ['problem solving', 'problem-solving', 'analytical'] },
  { name: 'communication', aliases: ['communication', 'cross-functional communication'] },
  { name: 'collaboration', aliases: ['collaboration', 'teamwork', 'cross-functional'] },
  { name: 'leadership', aliases: ['leadership', 'mentoring', 'mentorship'] },
  { name: 'project management', aliases: ['project management'] },
  { name: 'code review', aliases: ['code review', 'code reviews', 'peer review'] },
  { name: 'technical documentation', aliases: ['documentation', 'technical writing', 'api documentation'] },
  { name: 'debugging', aliases: ['debugging', 'troubleshooting'] },
];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Precompile boundary-aware regex patterns for every skill alias once at module load.
const COMPILED_SKILLS = SKILL_TAXONOMY.map((entry) => ({
  name: entry.name,
  patterns: entry.aliases.map((alias) => {
    const escaped = escapeRegex(alias);
    // Custom word boundaries that handle symbols like c++, c#, .net, ci/cd, node.js properly.
    return new RegExp(`(?:^|[^a-z0-9+#.])${escaped}(?=$|[^a-z0-9+#])`, 'i');
  }),
}));

// Display-case helper for common acronyms & proper names.
const DISPLAY_OVERRIDES = {
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  nodejs: 'Node.js',
  'node.js': 'Node.js',
  'express.js': 'Express.js',
  'next.js': 'Next.js',
  'vue.js': 'Vue.js',
  nestjs: 'NestJS',
  fastapi: 'FastAPI',
  graphql: 'GraphQL',
  grpc: 'gRPC',
  mongodb: 'MongoDB',
  postgresql: 'PostgreSQL',
  mysql: 'MySQL',
  sqlite: 'SQLite',
  dynamodb: 'DynamoDB',
  aws: 'AWS',
  gcp: 'GCP',
  sql: 'SQL',
  html: 'HTML',
  css: 'CSS',
  sass: 'SASS',
  jwt: 'JWT',
  oauth: 'OAuth',
  api: 'API',
  'rest api': 'REST API',
  'ci/cd': 'CI/CD',
  'ui/ux': 'UI/UX',
  tdd: 'TDD',
  nlp: 'NLP',
  llm: 'LLM',
  rag: 'RAG',
  etl: 'ETL',
  oop: 'OOP',
  php: 'PHP',
  'c++': 'C++',
  'c#': 'C#',
  github: 'GitHub',
  'github actions': 'GitHub Actions',
  'gitlab ci': 'GitLab CI',
  'asp.net': 'ASP.NET',
  'tailwind css': 'Tailwind CSS',
  'material ui': 'Material UI',
  'spring boot': 'Spring Boot',
  'react native': 'React Native',
  'react testing library': 'React Testing Library',
  'scikit-learn': 'scikit-learn',
  pytorch: 'PyTorch',
  tensorflow: 'TensorFlow',
  numpy: 'NumPy',
  jquery: 'jQuery',
  ios: 'iOS',
};

const formatSkillDisplay = (canonical) => {
  if (!canonical) return '';
  const lower = canonical.toLowerCase();
  if (DISPLAY_OVERRIDES[lower]) return DISPLAY_OVERRIDES[lower];
  return lower
    .split(' ')
    .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1) : word))
    .join(' ');
};

/**
 * Normalizes text by lowercasing, unifying dashes/bullets, stripping non-content symbols
 * while preserving meaningful tech punctuation (+, #, ., / inside tokens).
 */
const normalizeText = (text = '') =>
  String(text)
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014\u2022\u25CF\u25E6]/g, ' ')
    .replace(/[^a-z0-9+#./\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Lightweight, safe suffix normalization (avoids aggressive stemming distortion).
 */
const lightStem = (token) => {
  if (!token || token.length <= 4) return token;
  if (token.includes('+') || token.includes('#') || token.includes('.') || token.includes('/')) {
    return token;
  }
  if (token.endsWith('ies') && token.length > 5) return `${token.slice(0, -3)}y`;
  if (token.endsWith('ing') && token.length > 6) return token.slice(0, -3);
  if (token.endsWith('ed') && token.length > 5) return token.slice(0, -2);
  if (token.endsWith('es') && token.length > 5 && !/(ss|ch|sh|x|z)$/.test(token.slice(0, -2))) {
    return token.slice(0, -1);
  }
  if (token.endsWith('s') && token.length > 4 && !token.endsWith('ss')) {
    return token.slice(0, -1);
  }
  return token;
};

/**
 * Tokenizes text into normalized content tokens (stopword-filtered).
 */
const tokenize = (text = '', options = {}) => {
  const { removeStopwords = true, stem = false, minLength = 2 } = options;
  const normalized = normalizeText(text);
  if (!normalized) return [];

  const rawTokens = normalized.split(' ').map((t) => t.replace(/^[-./]+|[-./]+$/g, ''));
  const tokens = [];

  for (const raw of rawTokens) {
    if (!raw) continue;
    // Allow 1-char special tech tokens like 'c' or 'r' only when needed elsewhere; default minLength 2.
    if (raw.length < minLength) continue;
    // Ignore pure numbers (years, counts) for keyword matching
    if (/^\d+$/.test(raw)) continue;
    if (removeStopwords && STOPWORDS.has(raw)) continue;
    tokens.push(stem ? lightStem(raw) : raw);
  }

  return tokens;
};

/**
 * Computes raw term frequency map.
 */
const termFrequency = (tokens) => {
  const tf = new Map();
  for (const token of tokens) {
    tf.set(token, (tf.get(token) || 0) + 1);
  }
  return tf;
};

/**
 * Builds TF-IDF vector maps for an array of documents (each document is a string or token array).
 */
const computeTfIdfVectors = (documents) => {
  const tokenizedDocs = documents.map((doc) =>
    Array.isArray(doc) ? doc : tokenize(doc, { removeStopwords: true, stem: true })
  );
  const numDocs = tokenizedDocs.length;
  const df = new Map();

  for (const tokens of tokenizedDocs) {
    const unique = new Set(tokens);
    for (const term of unique) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }

  return tokenizedDocs.map((tokens) => {
    const tf = termFrequency(tokens);
    const totalTerms = tokens.length || 1;
    const vector = new Map();

    for (const [term, count] of tf.entries()) {
      const normalizedTf = count / totalTerms;
      // Smooth IDF so terms present in both docs in a 2-doc comparison keep positive weight!
      const idf = Math.log((numDocs + 1) / ((df.get(term) || 0) + 1)) + 1;
      vector.set(term, normalizedTf * idf);
    }

    return vector;
  });
};

/**
 * Computes cosine similarity between two sparse vectors (Map<term, weight>).
 * Returns a value between 0 and 1.
 */
const cosineSimilarity = (vecA, vecB) => {
  if (!vecA || !vecB || vecA.size === 0 || vecB.size === 0) return 0;

  let dotProduct = 0;
  let magASq = 0;
  let magBSq = 0;

  for (const [term, weightA] of vecA.entries()) {
    magASq += weightA * weightA;
    const weightB = vecB.get(term);
    if (weightB !== undefined) {
      dotProduct += weightA * weightB;
    }
  }

  for (const weightB of vecB.values()) {
    magBSq += weightB * weightB;
  }

  const denominator = Math.sqrt(magASq) * Math.sqrt(magBSq);
  if (denominator === 0) return 0;
  return Math.min(1, Math.max(0, dotProduct / denominator));
};

/**
 * Computes document-level TF-IDF cosine similarity between resume and job description.
 */
const computeTextSimilarity = (resumeText, jobDescription) => {
  const [resumeVec, jdVec] = computeTfIdfVectors([resumeText, jobDescription]);
  return cosineSimilarity(resumeVec, jdVec);
};

/**
 * Extracts unique canonical skills found in the given text.
 */
const extractSkills = (text = '') => {
  const lower = ` ${String(text).toLowerCase()} `;
  const found = [];
  const seen = new Set();

  for (const entry of COMPILED_SKILLS) {
    if (seen.has(entry.name)) continue;
    const matched = entry.patterns.some((regex) => regex.test(lower));
    if (matched) {
      seen.add(entry.name);
      found.push(entry.name);
    }
  }

  return found;
};

/**
 * Extracts meaningful unigram and bigram keywords from a job description,
 * weighted by frequency, phrase specificity, and skill relevance.
 * Deduplicates equivalent terms so repeated words never inflate scores.
 */
const extractWeightedKeywords = (text = '', limit = 30) => {
  const tokens = tokenize(text, { removeStopwords: true, stem: false, minLength: 2 });
  if (tokens.length === 0) return [];

  const skillsSet = new Set(extractSkills(text));
  const counts = new Map();
  const displayMap = new Map();

  // Unigrams
  for (const token of tokens) {
    if (token.length < 3 && !skillsSet.has(token)) continue;
    const stem = lightStem(token);
    counts.set(stem, (counts.get(stem) || 0) + 1);
    if (!displayMap.has(stem)) displayMap.set(stem, token);
  }

  // Bigrams (only when both tokens are meaningful and non-identical)
  const rawTokens = normalizeText(text).split(' ');
  const bigramCounts = new Map();
  for (let i = 0; i < rawTokens.length - 1; i += 1) {
    const first = rawTokens[i].replace(/^[-./]+|[-./]+$/g, '');
    const second = rawTokens[i + 1].replace(/^[-./]+|[-./]+$/g, '');
    if (
      first.length < 2 ||
      second.length < 2 ||
      first === second ||
      /^\d+$/.test(first) ||
      /^\d+$/.test(second) ||
      STOPWORDS.has(first) ||
      STOPWORDS.has(second)
    ) {
      continue;
    }
    const bigram = `${first} ${second}`;
    bigramCounts.set(bigram, (bigramCounts.get(bigram) || 0) + 1);
  }

  const scored = [];

  for (const [stem, freq] of counts.entries()) {
    const term = displayMap.get(stem);
    const isSkill = skillsSet.has(term) || skillsSet.has(stem);
    // Logarithmic dampening prevents one repeated word from dominating weight.
    const baseWeight = 1 + Math.log(freq);
    const weight = baseWeight * (isSkill ? 1.85 : 1.0);
    scored.push({
      term,
      stem,
      display: formatSkillDisplay(term),
      weight: Number(weight.toFixed(3)),
      frequency: freq,
      isBigram: false,
    });
  }

  for (const [bigram, freq] of bigramCounts.entries()) {
    const isSkill = skillsSet.has(bigram);
    if (freq < 2 && !isSkill) continue;
    const weight = (1 + Math.log(freq)) * (isSkill ? 2.2 : 1.4);
    scored.push({
      term: bigram,
      stem: bigram,
      display: formatSkillDisplay(bigram),
      weight: Number(weight.toFixed(3)),
      frequency: freq,
      isBigram: true,
    });
  }

  scored.sort((a, b) => b.weight - a.weight || b.frequency - a.frequency || a.term.localeCompare(b.term));

  const selected = [];
  const seenKeys = new Set();
  for (const item of scored) {
    if (seenKeys.has(item.stem) || seenKeys.has(item.term)) continue;
    seenKeys.add(item.stem);
    seenKeys.add(item.term);
    selected.push(item);
    if (selected.length >= limit) break;
  }

  return selected;
};

/**
 * Checks whether a keyword appears in the resume (exact phrase match or stem-normalized token match).
 */
const keywordMatchesText = (keywordItem, normalizedResumeText, resumeStemSet) => {
  const term = keywordItem.term.toLowerCase();
  if (keywordItem.isBigram || term.includes(' ')) {
    const regex = new RegExp(`(?:^|[^a-z0-9+#.])${escapeRegex(term)}(?=$|[^a-z0-9+#])`, 'i');
    return regex.test(normalizedResumeText);
  }
  const stem = lightStem(term);
  if (resumeStemSet.has(stem) || resumeStemSet.has(term)) return true;
  const regex = new RegExp(`(?:^|[^a-z0-9+#.])${escapeRegex(term)}(?=$|[^a-z0-9+#])`, 'i');
  return regex.test(normalizedResumeText);
};

module.exports = {
  STOPWORDS,
  SKILL_TAXONOMY,
  normalizeText,
  lightStem,
  tokenize,
  termFrequency,
  computeTfIdfVectors,
  cosineSimilarity,
  computeTextSimilarity,
  extractSkills,
  extractWeightedKeywords,
  keywordMatchesText,
  formatSkillDisplay,
};
