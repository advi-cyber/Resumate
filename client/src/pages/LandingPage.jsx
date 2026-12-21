import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  ScanSearch,
  Sparkles,
  FileUp,
  Download,
  ShieldCheck,
  CheckCircle2,
  ChevronDown,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { Badge, Button, Card, ProgressBar } from '../components/ui/UI';
import { ResumePreview } from '../components/ResumePreview';
import { ILLUSTRATIVE_SAMPLE_RESUME, RESUME_TEMPLATES } from '../utils/resumeDefaults';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: FileText,
    title: 'Live Resume Builder',
    desc: 'Structured forms with instant side-by-side preview, section reordering, and four crisp, recruiter-ready templates.',
  },
  {
    icon: ScanSearch,
    title: 'Transparent ATS Analyzer',
    desc: 'Compare your resume against any job description using TF-IDF, cosine similarity, deduplicated keywords, and skill matching.',
  },
  {
    icon: Sparkles,
    title: 'Smart Writing Assistant',
    desc: 'Strengthen action verbs, remove weak phrasing, polish grammar, and draft summaries with zero paid API dependency.',
  },
  {
    icon: FileUp,
    title: 'In-Memory PDF Parsing',
    desc: 'Upload existing PDF resumes securely. Files are parsed in memory and never stored publicly on disk.',
  },
  {
    icon: Download,
    title: 'Vector PDF Export',
    desc: 'Download clean, selectable-text PDF documents built directly in your browser so ATS parsers read every word accurately.',
  },
  {
    icon: Layers,
    title: 'Version & History Tracking',
    desc: 'Duplicate tailored resumes for different roles and review or compare past analysis reports anytime.',
  },
];

const STEPS = [
  { num: '01', title: 'Build or Import', desc: 'Start from scratch with guided sections or upload an existing PDF resume to extract details.' },
  { num: '02', title: 'Pick a Template', desc: 'Choose from four clean templates including an ATS-friendly single-column classic format.' },
  { num: '03', title: 'Analyze Against Jobs', desc: 'Paste a job description to see weighted keyword relevance, missing skills, and readability checks.' },
  { num: '04', title: 'Refine & Export', desc: 'Polish bullet points with the writing assistant and download a crisp vector PDF.' },
];

const FAQS = [
  {
    q: 'Does Resumate guarantee that I will pass an employer’s ATS?',
    a: 'No. Every employer uses different screening criteria and human review. Resumate provides a transparent, deterministic compatibility estimate to help you spot missing relevant terminology, skills, and formatting gaps before applying.',
  },
  {
    q: 'Do I need a paid AI API key to use Resumate?',
    a: 'No. The core NLP scoring engine (TF-IDF, cosine similarity, skill taxonomy matching) and rule-based writing assistant work completely independently with zero paid APIs. An optional local Ollama integration is supported for advanced users.',
  },
  {
    q: 'How are uploaded PDF resumes handled?',
    a: 'Uploaded PDFs are validated (extension, MIME type, %PDF- magic bytes, and size limit) and parsed strictly in memory. Original PDF files are never persisted to temporary server disk or exposed via public URLs.',
  },
  {
    q: 'Are the generated PDF resumes readable by real ATS parsers?',
    a: 'Yes. Resumate exports true selectable vector text PDFs using jsPDF rather than rasterized screenshots, preserving clean section hierarchy and copyable text.',
  },
  {
    q: 'Why might the first request take a few seconds on the free demo host?',
    a: 'Free-tier backend services can sleep after periods of inactivity. Once woken up, subsequent requests respond quickly.',
  },
];

const WEIGHTS = [
  { label: 'Keyword Relevance (weighted, deduplicated)', pct: 35, color: '#0f172a' },
  { label: 'Technical Skill Matching (canonical aliases)', pct: 30, color: '#2563eb' },
  { label: 'Job-Description Similarity (TF-IDF + Cosine)', pct: 20, color: '#1e3a5f' },
  { label: 'Section & Contact Completeness', pct: 10, color: '#475569' },
  { label: 'Readability & Formatting Indicators', pct: 5, color: '#64748b' },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg)' }}>
      {/* Navbar */}
      <header className="lp-nav">
        <div className="container lp-nav-inner">
          <BrandLogo to="/" />
          <nav className="lp-nav-links" aria-label="Landing navigation">
            <a href="#features" className="lp-nav-link">Features</a>
            <a href="#how-it-works" className="lp-nav-link">How It Works</a>
            <a href="#templates" className="lp-nav-link">Templates</a>
            <a href="#analyzer" className="lp-nav-link">ATS Scoring</a>
            <a href="#faq" className="lp-nav-link">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <Button variant="primary" size="sm" onClick={() => navigate('/dashboard')}>
                Open Dashboard
                <ArrowRight size={15} />
              </Button>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">Sign In</Link>
                <Button variant="primary" size="sm" onClick={() => navigate('/register')}>
                  Get Started
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="lp-hero">
        <div className="container lp-hero-grid">
          <div className="flex-col gap-5">
            <Badge variant="accent" style={{ alignSelf: 'flex-start' }}>
              <ShieldCheck size={13} />
              Resume Builder • Transparent NLP Analyzer • Writing Assistant
            </Badge>
            <h1 className="lp-hero-title">Create a Resume That Opens Doors.</h1>
            <p className="lp-hero-subtitle">
              Build professional resumes, discover opportunities for improvement, and make every application count with Resumate.
            </p>
            <div className="flex items-center gap-3 flex-wrap" style={{ paddingTop: 4 }}>
              <Button variant="primary" size="lg" onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}>
                Get Started Free
                <ArrowRight size={17} />
              </Button>
              <a href="#features" className="btn btn-secondary btn-lg">
                Explore Features
              </a>
            </div>
            <div className="flex items-center gap-5 flex-wrap text-xs text-muted" style={{ paddingTop: 8 }}>
              <span className="flex items-center gap-1"><CheckCircle2 size={14} color="var(--color-success)" /> Zero paid APIs required</span>
              <span className="flex items-center gap-1"><CheckCircle2 size={14} color="var(--color-success)" /> Selectable vector PDF export</span>
              <span className="flex items-center gap-1"><CheckCircle2 size={14} color="var(--color-success)" /> Private in-memory PDF parsing</span>
            </div>
          </div>

          <div style={{ position: 'relative' }}>
            <div style={{ border: '1px solid var(--color-border)', borderRadius: 12, overflow: 'hidden', boxShadow: 'var(--shadow-lg)', background: '#fff' }}>
              <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--color-border)', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="text-xs font-semibold" style={{ color: 'var(--color-text-strong)' }}>
                  Live Preview — Illustrative Sample
                </span>
                <Badge variant="success">ATS-Friendly</Badge>
              </div>
              <div style={{ padding: 14, background: '#f1f5f9' }}>
                <ResumePreview resume={{ ...ILLUSTRATIVE_SAMPLE_RESUME, selectedTemplate: 'modern-developer' }} mini />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="lp-section">
        <div className="container">
          <div className="lp-section-head">
            <Badge variant="neutral">Capabilities</Badge>
            <h2 className="lp-section-title">Everything You Need for Smarter Applications</h2>
            <p className="text-secondary">
              Built for students, fresh graduates, and software developers who want clarity, quality, and honest feedback.
            </p>
          </div>
          <div className="lp-features-grid">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <Card key={title} hover>
                <div style={{ width: 40, height: 40, borderRadius: 9, background: 'var(--color-accent-soft)', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                  <Icon size={20} />
                </div>
                <h3 style={{ fontSize: 16, marginBottom: 8 }}>{title}</h3>
                <p className="text-secondary text-sm" style={{ lineHeight: 1.55 }}>{desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="lp-section lp-section-alt">
        <div className="container">
          <div className="lp-section-head">
            <Badge variant="neutral">Workflow</Badge>
            <h2 className="lp-section-title">How Resumate Works</h2>
          </div>
          <div className="lp-steps-grid">
            {STEPS.map((step) => (
              <div key={step.num} className="flex-col gap-2" style={{ padding: 20, border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', background: 'var(--color-bg)' }}>
                <span className="font-mono font-semibold text-sm" style={{ color: 'var(--color-accent)' }}>{step.num}</span>
                <h3 style={{ fontSize: 16 }}>{step.title}</h3>
                <p className="text-secondary text-sm">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Templates */}
      <section id="templates" className="lp-section">
        <div className="container">
          <div className="lp-section-head">
            <Badge variant="neutral">Templates</Badge>
            <h2 className="lp-section-title">Four Clean, Print-Ready Resume Templates</h2>
            <p className="text-secondary">
              Rendered live with illustrative sample content. Switch templates anytime without re-typing your details.
            </p>
          </div>
          <div className="lp-templates-grid">
            {RESUME_TEMPLATES.map((tpl) => (
              <Card key={tpl.id} padded={false} hover style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <div style={{ padding: 12, background: '#f1f5f9', borderBottom: '1px solid var(--color-border)' }}>
                  <ResumePreview resume={{ ...ILLUSTRATIVE_SAMPLE_RESUME, selectedTemplate: tpl.id }} mini />
                </div>
                <div style={{ padding: 16, flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 style={{ fontSize: 14.5 }}>{tpl.name}</h3>
                    <Badge variant={tpl.id === 'classic-professional' ? 'success' : 'neutral'}>{tpl.badge}</Badge>
                  </div>
                  <p className="text-xs text-muted" style={{ lineHeight: 1.5 }}>{tpl.description}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ATS Analyzer Explanation */}
      <section id="analyzer" className="lp-section lp-section-alt">
        <div className="container lp-ats-grid">
          <div className="flex-col gap-4">
            <Badge variant="accent" style={{ alignSelf: 'flex-start' }}>Deterministic NLP Engine</Badge>
            <h2 className="lp-section-title">Explainable Compatibility Scoring — Not a Black Box</h2>
            <p className="text-secondary" style={{ lineHeight: 1.65 }}>
              Instead of returning a mysterious number, Resumate breaks every resume-to-job comparison into five transparent dimensions so you know exactly what to improve.
            </p>
            <div className="alert alert-info text-xs">
              <span>
                <strong>Transparency Note:</strong> Resumate calculates an internal compatibility estimate based on text normalization, TF-IDF cosine similarity, deduplicated keyword weights, and skill taxonomy matching. It does not predict proprietary employer ATS decisions.
              </span>
            </div>
          </div>

          <Card>
            <h3 className="card-title" style={{ marginBottom: 18 }}>Default Scoring Weights</h3>
            <div className="flex-col gap-4">
              {WEIGHTS.map((w) => (
                <ProgressBar key={w.label} value={w.pct} color={w.color} label={w.label} />
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* Illustrative Feedback Examples (Explicitly labelled demo content) */}
      <section className="lp-section">
        <div className="container">
          <div className="lp-section-head">
            <Badge variant="warning">Illustrative Demo Content</Badge>
            <h2 className="lp-section-title">Designed Around Real Job-Seeker Scenarios</h2>
            <p className="text-secondary text-sm">
              The cards below are illustrative persona examples demonstrating how students and developers use Resumate — not real customer endorsements.
            </p>
          </div>
          <div className="lp-features-grid">
            {[
              { role: 'Illustrative Persona: Final-Year CS Student', quote: 'Imports an existing project resume PDF, switches to Minimal Graduate, and adds missing testing keywords identified against a backend internship description.' },
              { role: 'Illustrative Persona: Fresh Graduate', quote: 'Uses the Writing Assistant to turn vague bullet points like "worked on website" into concise, action-verb-led engineering statements.' },
              { role: 'Illustrative Persona: Full-Stack Developer', quote: 'Duplicates one master resume into tailored Frontend and Backend versions and compares compatibility scores side by side in Analysis History.' },
            ].map((item) => (
              <Card key={item.role} style={{ background: 'var(--color-surface)' }}>
                <Badge variant="neutral" className="text-xs" style={{ marginBottom: 10 }}>Illustrative Example</Badge>
                <p className="text-secondary text-sm" style={{ lineHeight: 1.6, marginBottom: 12 }}>“{item.quote}”</p>
                <p className="text-xs font-semibold" style={{ color: 'var(--color-text-strong)' }}>{item.role}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="lp-section lp-section-alt">
        <div className="container">
          <div className="lp-section-head">
            <Badge variant="neutral">FAQ</Badge>
            <h2 className="lp-section-title">Frequently Asked Questions</h2>
          </div>
          <div className="lp-faq-list">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="card" style={{ overflow: 'hidden' }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    style={{
                      width: '100%',
                      padding: '16px 20px',
                      border: 'none',
                      background: 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      textAlign: 'left',
                      fontWeight: 600,
                      color: 'var(--color-text-strong)',
                    }}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={18}
                      style={{
                        color: 'var(--color-text-muted)',
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.16s ease',
                        flexShrink: 0,
                      }}
                    />
                  </button>
                  {isOpen ? (
                    <div style={{ padding: '0 20px 16px', fontSize: 13.5, color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
                      {item.a}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="lp-footer">
        <div className="container flex justify-between items-center flex-wrap gap-6">
          <div className="flex-col gap-2">
            <BrandLogo to="/" light />
            <p className="text-xs" style={{ color: '#94a3b8' }}>Your Career. Your Story. Your Best Resume.</p>
          </div>
          <div className="flex items-center gap-6 flex-wrap text-sm">
            <a href="#features" style={{ color: '#cbd5e1' }}>Features</a>
            <a href="#templates" style={{ color: '#cbd5e1' }}>Templates</a>
            <a href="#analyzer" style={{ color: '#cbd5e1' }}>ATS Methodology</a>
            <Link to="/register" style={{ color: '#93c5fd', fontWeight: 600 }}>Get Started</Link>
          </div>
        </div>
        <div className="container" style={{ marginTop: 28, paddingTop: 20, borderTop: '1px solid #1e293b', fontSize: 12, color: '#94a3b8' }}>
          © {new Date().getFullYear()} Resumate. Built with React, Node.js, Express, MongoDB, and transparent NLP.
        </div>
      </footer>
    </div>
  );
}
