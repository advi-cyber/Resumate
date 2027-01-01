<div align="center">

# Resumate

### Your Career. Your Story. Your Best Resume.

A full-stack resume builder with ATS analysis, resume management, PDF export, and writing assistance.

[**🚀 Live Demo**](https://resumateapp.vercel.app) ·
[**📂 GitHub Repository**](https://github.com/advi-cyber/Resumate) ·
[**⚡ Backend Health**](https://resumate-backend-2nxq.onrender.com/api/health)

![React](https://img.shields.io/badge/React-Frontend-blue)
![Node.js](https://img.shields.io/badge/Node.js-Backend-green)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-brightgreen)
![Deployment](https://img.shields.io/badge/Deployment-Live-success)

</div>

---
# Resumate

> **"Your Career. Your Story. Your Best Resume."**

Resumate is a full-stack SaaS-style resume builder, transparent ATS compatibility analyzer, and writing assistant designed for students, fresh graduates, software developers, and job seekers. It works completely independently without paid AI API keys.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Objectives](#3-objectives)
4. [Main Features](#4-main-features)
5. [Technology Stack](#5-technology-stack)
6. [Architecture Explanation](#6-architecture-explanation)
7. [Folder Structure](#7-folder-structure)
8. [Database Design](#8-database-design)
9. [API Documentation](#9-api-documentation)
10. [Installation Instructions](#10-installation-instructions)
11. [Environment Configuration](#11-environment-configuration)
12. [Running Frontend & Backend](#12-running-frontend--backend)
13. [ATS Scoring Methodology](#13-ats-scoring-methodology)
14. [NLP Implementation Explanation](#14-nlp-implementation-explanation)
15. [Security & Authentication Strategy](#15-security--authentication-strategy)
16. [Testing Instructions](#16-testing-instructions)
17. [Deployment Guide (Free Tier)](#17-deployment-guide-free-tier)
18. [Screenshots](#18-screenshots)
19. [Known Limitations](#19-known-limitations)
20. [Future Enhancements](#20-future-enhancements)
21. [Related AI Agent Skill](#21-related-ai-agent-skill)

---

## 1. Project Overview

Resumate combines three core career-prep workflows into a single cohesive web application:

- **Resume Creation**: Structured multi-section editor with live preview, section reordering, four professional templates, and real selectable-text vector PDF export.
- **Resume Intelligence & ATS Analysis**: Deterministic, explainable resume-to-job-description comparison powered by text normalization, TF-IDF cosine similarity, deduplicated keyword weighting, and canonical skill matching.
- **Writing Assistance**: Rule-based bullet/summary improver (action verbs, passive phrase cleanup, grammar/spelling fixes, concise phrasing) with optional local Ollama support (disabled by default).

## 2. Problem Statement

Students and entry-level job seekers often struggle to tailor resumes for each role, rely on opaque "ATS score" tools that offer no transparent breakdown, or risk sending private resumes to expensive third-party APIs. Resumate addresses this with private user-scoped storage, explainable NLP scoring, and zero-cost open-source tooling.

## 3. Objectives

- Enable rapid creation and version management of tailored, ATS-friendly resumes.
- Provide transparent, reproducible compatibility analysis against target job descriptions.
- Keep PDF parsing strictly in memory without relying on ephemeral cloud disk storage.
- Enforce strong authentication, authorization, input validation, and rate limiting.
- Maintain automated CI verification covering backend APIs, NLP logic, PDF parsing, linting, tests, and production builds.

## 4. Main Features

- **Public Landing Page**: Product overview, workflow guide, live mini-previews of all 4 templates, transparent ATS methodology breakdown, clearly labelled illustrative persona examples, and FAQ accordion.
- **Authentication & Profile**: Registration, login, logout, password visibility toggle, bcrypt hashing (`12` rounds), JWT session guard, profile editing, and password change.
- **Dashboard**: Real MongoDB aggregations showing total resumes, average completion, average/best compatibility scores, recent resumes, recent analyses, score trend chart (Recharts), and meaningful empty states.
- **Resume Builder & Live Preview**:
  - Two-panel desktop layout (editor left, live preview right) with mobile Editor/Preview toggle.
  - All 9 sections: Personal Information, Professional Summary, Education, Technical Skills, Work Experience, Projects, Certifications, Achievements, Languages.
  - Add/edit/delete entries, reorder sections, switch templates live.
  - Inline "Improve Wording" assistant shortcut and PDF import-with-review modal.
- **Four Templates**:
  1. *Classic Professional* (single-column, ATS-friendly serif hierarchy)
  2. *Modern Developer* (navy header band, crisp sans-serif, structured skill tags)
  3. *Minimal Graduate* (clean whitespace tailored for students & fresh grads)
  4. *Technical Professional* (compact high-signal format with accent dividers)
- **Browser-Side Vector PDF Export**: Built with `jsPDF` so exported PDFs contain true selectable text (not screenshots).
- **In-Memory PDF Resume Parsing**: Validates extension, MIME type, size limit (5MB), and `%PDF-` magic byte signature before extracting text with `pdf-parse` v2 strictly in memory, returning explicit review warnings.
- **ATS Resume Analyzer & History**: Analyze saved resumes, uploaded PDFs, or pasted text against any job description; inspect dimension charts, matched/missing keywords & skills, section completeness, readability indicators, and prioritized recommendations. Compare two historical reports side by side.
- **Writing Assistant**: Six improvement modes (`improve`, `professional`, `concise`, `grammar`, `action-verbs`, `clarity`), side-by-side comparison, clipboard copy, summary drafting strictly from user-provided data, and optional local Ollama integration.

## 5. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 6, JavaScript (JSX), React Router 7, CSS3 Design Tokens, Lucide React, Recharts, jsPDF |
| **Backend** | Node.js, Express 4, REST APIs, Mongoose 8, MongoDB |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs`, Helmet, explicit CORS allowlist, `express-rate-limit`, Zod validation, Multer v2 (memory storage) |
| **NLP & PDF** | Custom deterministic NLP service (TF-IDF, cosine similarity, alias-normalized skill taxonomy), `pdf-parse` v2 |
| **Testing** | Jest, Supertest, Vitest, React Testing Library |
| **DevOps** | Git, GitHub Actions CI, Vercel (frontend config), Render Blueprint (backend config), MongoDB Atlas M0 |

## 6. Architecture Explanation

- **Decoupled Client/Server**: React SPA (`client/`) communicates with Express REST API (`server/`) over JSON + `Authorization: Bearer <token>` (plus `multipart/form-data` for in-memory PDF parsing).
- **Layered Backend**: `routes/` map endpoints and attach middleware (`protect`, `validate`, rate limiters, `pdfUpload`) → `controllers/` orchestrate HTTP responses and ownership verification → `services/` contain pure business logic (`nlpService`, `atsService`, `pdfParserService`, `writingAssistantService`, `ollamaService`) → `models/` define Mongoose schemas & indexes.
- **Stateless File Handling**: Uploaded PDFs are processed exclusively inside `multer.memoryStorage()` buffers and discarded immediately after parsing. Only structured resume/analysis JSON is persisted in MongoDB.

## 7. Folder Structure

```text
resumate/
├── client/
│   ├── src/
│   │   ├── components/         # BrandLogo, ProtectedRoute, ResumePreview, ui/UI
│   │   ├── context/            # AuthContext, ToastContext
│   │   ├── layouts/            # AppLayout (responsive sidebar + topbar)
│   │   ├── pages/              # Landing, Login, Register, Dashboard, Resumes,
│   │   │                       # Builder, Analyzer, Report, History, Assistant, Profile
│   │   ├── services/           # api.js (centralized REST client)
│   │   ├── styles/             # tokens.css, global.css, components.css, app.css, resume-templates.css
│   │   ├── test/               # Vitest + RTL tests
│   │   ├── utils/              # resumeDefaults.js, pdfExport.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── eslint.config.js
│   ├── vercel.json
│   ├── vite.config.js
│   └── package.json
├── server/
│   ├── config/                 # env.js, db.js
│   ├── controllers/            # auth, resume, analysis, upload, assistant, profile, dashboard
│   ├── middleware/             # auth, validate, upload, rateLimiter, errorHandler
│   ├── models/                 # User, Resume, Analysis
│   ├── routes/                 # Modular Express routers
│   ├── services/               # nlpService, atsService, pdfParserService,
│   │                           # writingAssistantService, ollamaService
│   ├── tests/                  # nlp, ats, assistant, pdf, api integration tests
│   ├── utils/                  # ApiError, asyncHandler, validators, resumeText
│   ├── .env.example
│   ├── app.js
│   ├── server.js
│   └── package.json
├── .github/workflows/ci.yml
├── .env.example
├── .gitignore
├── render.yaml
└── README.md
```

## 8. Database Design

### `User`
- `name`, `email` (unique, lowercase, indexed), `passwordHash` (`select: false`), `headline`, `location`, `targetRole`, `createdAt`, `updatedAt`.

### `Resume`
- `userId` (ObjectId ref `User`, indexed), `title`, `targetRole`, `personalInformation`, `professionalSummary`, `education[]`, `skills[]`, `experience[]`, `projects[]`, `certifications[]`, `achievements[]`, `languages[]`, `sectionOrder[]`, `selectedTemplate`, `completionPercentage` (computed via Mongoose pre-save hook), timestamps.
- Indexes: `{ userId: 1, updatedAt: -1 }`, text index on `{ title, targetRole }`.

### `Analysis`
- `userId` (ObjectId ref `User`, indexed), `resumeId` (optional ref `Resume`), `sourceType` (`resume` | `pdf` | `text`), `resumeTitle`, `jobTitle`, `jobDescription`, `overallScore`, `keywordScore`, `skillScore`, `similarityScore`, `completenessScore`, `formattingScore`, `matchedKeywords[]`, `missingKeywords[]`, `matchedSkills[]`, `missingSkills[]`, `sectionBreakdown`, `formattingChecks[]`, `recommendations[]`, `weights`, `metrics`, timestamps.
- Indexes: `{ userId: 1, createdAt: -1 }`, `{ userId: 1, resumeId: 1 }`.

## 9. API Documentation

All protected routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Safe service & DB health check |
| `POST` | `/api/auth/register` | Public | Register account & issue JWT |
| `POST` | `/api/auth/login` | Public | Sign in & issue JWT |
| `POST` | `/api/auth/logout` | Public | Logout confirmation |
| `GET` | `/api/auth/me` | Protected | Current authenticated user |
| `GET` | `/api/dashboard/stats` | Protected | Real aggregated dashboard metrics & score trend |
| `GET` | `/api/resumes` | Protected | List user resumes (search, sort, pagination) |
| `POST` | `/api/resumes` | Protected | Create resume |
| `GET` | `/api/resumes/:id` | Protected | Fetch resume (owner only) |
| `PUT` | `/api/resumes/:id` | Protected | Update resume (owner only) |
| `DELETE` | `/api/resumes/:id` | Protected | Delete resume (owner only) |
| `POST` | `/api/resumes/:id/duplicate` | Protected | Clone resume version (owner only) |
| `POST` | `/api/upload/resume` | Protected | Parse uploaded PDF in memory (5MB max) |
| `POST` | `/api/analyses` | Protected | Run ATS analysis & save report |
| `GET` | `/api/analyses` | Protected | List user analysis history |
| `GET` | `/api/analyses/:id` | Protected | Fetch single report (owner only) |
| `DELETE` | `/api/analyses/:id` | Protected | Delete report (owner only) |
| `GET` | `/api/assistant/status` | Protected | Check writing engine / optional Ollama status |
| `POST` | `/api/assistant/improve` | Protected | Improve section text (6 modes) |
| `POST` | `/api/assistant/summary` | Protected | Generate summary drafts from user inputs |
| `GET` | `/api/profile` | Protected | Fetch user profile & counts |
| `PUT` | `/api/profile` | Protected | Update profile fields |
| `PUT` | `/api/profile/password` | Protected | Change password securely |

## 10. Installation Instructions

Prerequisites: Node.js `>= 20.0.0`, npm, and a MongoDB connection (local MongoDB or MongoDB Atlas M0 free cluster).

```bash
git clone <your-repo-url>
cd resumate
npm run install:all
```

## 11. Environment Configuration

Copy the example environment templates and fill in real values locally (never commit `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Required backend variables (`server/.env`):
- `MONGODB_URI`: MongoDB Atlas connection string or local URI
- `JWT_SECRET`: Strong random string (`>= 32` characters in production)
- `CLIENT_URL`: Comma-separated allowed frontend origin(s), e.g., `https://your-app.vercel.app`
- `OLLAMA_ENABLED`: Keep `false` in production unless connecting to a self-hosted Ollama instance

Frontend variable (`client/.env`):
- `VITE_API_URL`: Backend API base URL ending with `/api`, e.g., `https://your-api.onrender.com/api`

## 12. Running Frontend & Backend

Open two terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:server

# Terminal 2 — Frontend App (http://localhost:5173)
npm run dev:client
```

## 13. ATS Scoring Methodology

Resumate calculates a deterministic, configurable compatibility score out of `100`:

| Dimension | Default Weight | Method |
|---|---:|---|
| Keyword Relevance | `35%` | Weighted unique unigrams & bigrams extracted from the job description with logarithmic frequency dampening |
| Technical Skill Matching | `30%` | Canonical skill taxonomy (~130+ skills) with alias normalization (e.g., `reactjs` → `React`, `k8s` → `Kubernetes`, `postgres` → `PostgreSQL`) |
| Job-Description Similarity | `20%` | TF-IDF vectorization + cosine similarity (rescaled conservatively, capped at 100) |
| Resume Completeness | `10%` | Contact info, LinkedIn/GitHub/portfolio links, summary, education, skills, experience, projects |
| Readability & Formatting | `5%` | Word count band, bullet scannability, action verbs, quantifiable metrics, concise line lengths, pronoun-free tone |

> **Important Disclaimer:** This score is an internal resume-to-job-description compatibility estimate. It does **not** predict an employer's proprietary ATS decision or guarantee interviews.

## 14. NLP Implementation Explanation

Implemented in `server/services/nlpService.js`:

1. **Normalization & Tokenization**: Lowercases text, unifies dashes/bullets, and preserves technical tokens (`C++`, `C#`, `Node.js`, `CI/CD`).
2. **Stopword Filtering & Light Stemming**: Strips common English & job-posting boilerplate stopwords and pure numbers, then applies conservative suffix normalization.
3. **Skill Canonicalization**: Boundary-aware precompiled regexes map aliases to canonical names so duplicates are never counted twice.
4. **Weighted Keywords**: Combines unigrams and meaningful bigrams with logarithmic frequency dampening so repeated words cannot inflate scores.
5. **TF-IDF & Cosine Similarity**: Uses smooth IDF (`log((N+1)/(df+1)) + 1`) so shared terms retain positive weight in pairwise resume-vs-JD comparisons.

## 15. Security & Authentication Strategy

- **Password Security**: `bcryptjs` with `12` salt rounds; `passwordHash` excluded from queries and JSON serialization.
- **Cross-Origin JWT Strategy**: Because Vercel (`*.vercel.app`) and Render (`*.onrender.com`) run on different domains and modern browsers increasingly restrict third-party `SameSite=None` cookies, Resumate issues short-lived signed JWT access tokens (`2h` default, with issuer/audience claims) sent via `Authorization: Bearer <token>`.
  - *Trade-off documented transparently*: Storing tokens in `localStorage` avoids cross-origin cookie blocking and CSRF, but requires strict XSS hygiene (no `dangerouslySetInnerHTML`, React auto-escaping, Helmet headers, explicit CORS allowlist, input validation via Zod).
- **Ownership Enforcement**: Every resume and analysis route queries with `{ _id, userId: req.userId }` derived solely from the verified JWT — never trusting client-supplied `userId`.
- **Upload Hardening**: Multer memory storage, 5MB limit, extension check, MIME check, `%PDF-` magic byte verification, and safe 4xx error responses.
- **Production Safety**: Strict CORS allowlist (wildcards rejected in production), Helmet security headers, rate limiting (`authLimiter`, `uploadLimiter`, `apiLimiter`), and sanitized production error messages.

## 16. Testing Instructions

```bash
# Run all backend & frontend tests
npm test

# Individual suites
npm run test:server   # Jest + Supertest (NLP, ATS, Writing Assistant, PDF Parser, REST API)
npm run test:client   # Vitest + React Testing Library
npm run lint          # ESLint check
npm run build         # Vite production build
```

## 17. Deployment Guide (Free Tier)

> **Note:** Resumate uses strictly free-tier services. Never enable billing or paid plans without explicit approval.

### Step 1: MongoDB Atlas (M0 Free Cluster)
1. Create a free M0 cluster in MongoDB Atlas.
2. Create a database user with a strong password scoped to the `resumate` database.
3. Configure Network Access to allow Render's outbound connections.
4. Copy the connection URI (`mongodb+srv://...`).

### Step 2: Render Backend (Free Web Service)
1. Connect your GitHub repository in Render (or deploy using `render.yaml`).
2. Set Root Directory to `server`, Build Command to `npm install --omit=dev`, Start Command to `npm start`.
3. Add environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (auto-generated or 32+ chars), `CLIENT_URL` (your Vercel URL), `OLLAMA_ENABLED=false`.
4. Verify `GET https://<your-api>.onrender.com/api/health` returns `"status": "healthy"`.
   - *Limitation*: Render free instances sleep after inactivity (~30–60s cold start on first request) and have ephemeral filesystems.

### Step 3: Vercel Frontend (Hobby Plan)
1. Import the same GitHub repository in Vercel.
2. Set Root Directory to `client` (`vercel.json` handles SPA routing rewrites).
3. Add environment variable `VITE_API_URL=https://<your-api>.onrender.com/api`.
4. Deploy and copy the resulting `https://...vercel.app` URL back into Render's `CLIENT_URL`.
5. Run smoke tests: register, create resume, export PDF, run ATS analysis, upload PDF, check writing assistant.

## 18. Screenshots

> Deployment screenshots should be added after configuring your MongoDB Atlas, Render, and Vercel environments and verifying the live public URL.

## 19. Known Limitations

- Heuristic PDF parsing cannot perfectly reconstruct complex multi-column, graphic, or scanned image PDFs (users are prompted to review extracted fields).
- Keyword & TF-IDF similarity capture lexical overlap, not deep semantic equivalence.
- Render free-tier cold starts may add latency after idle periods.
- Optional local Ollama generation works only when connected to a running local/self-hosted Ollama server.

## 20. Future Enhancements

- Refresh-token rotation via same-site custom domain proxy cookies.
- Additional two-column modern visual templates (with ATS compatibility indicator).
- Drag-and-drop section reordering.
- Export to `.docx` format alongside vector PDF.
- Cover letter drafting assistant grounded strictly in resume + job description details.

 ## 21. Related AI Agent Skill

### Resumate ATS Checker

I also published **Resumate ATS Checker**, an AI agent skill on Agensi, designed to help job seekers review and improve their resumes.

**What it helps with:**
- Identify missing keywords and skills.
- Review resume formatting issues.
- Compare experience against job requirements.
- Suggest clearer resume bullet points without inventing achievements.
- Generate practice interview questions based on the resume and target role.

**Try the skill:** [Resumate ATS Checker on Agensi](https://www.agensi.io/skills/resumate-ats-checker)

**Note:** This is a separately published AI agent skill, not a built-in feature of the Resumate web application.
---

## 👨‍💻 Developer

**Advaita Praveen Kumar Parikkal**

Creator and developer of **Resumate**.

- GitHub: [@advi-cyber](https://github.com/advi-cyber)
- Live Application: [Resumate](https://resumateapp.vercel.app)
  
Copyright © 2026 Advaita Praveen Kumar Parikkal.
All rights reserved.

No permission is granted to copy, modify,
distribute, or commercially use this project
without prior written permission.
