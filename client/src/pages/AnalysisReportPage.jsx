import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Trash2,
  ScanSearch,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { analysisApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ErrorState,
  LoadingPage,
  ScoreRing,
} from '../components/ui/UI';
import { formatDate, getScoreTone } from '../utils/resumeDefaults';

export function AnalysisReportPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analysisApi.get(id);
      setAnalysis(res.data.analysis);
    } catch (err) {
      setError(err.message || 'Analysis report could not be found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await analysisApi.remove(id);
      toast.success('Analysis report deleted.');
      navigate('/analyses');
    } catch (err) {
      toast.error(err.message || 'Could not delete report.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingPage label="Loading analysis report…" />;
  if (error || !analysis) return <ErrorState description={error} onRetry={load} />;

  const tone = getScoreTone(analysis.overallScore);

  const dimensionData = [
    { name: 'Keywords (35%)', score: analysis.keywordScore, fill: '#0f172a' },
    { name: 'Skills (30%)', score: analysis.skillScore, fill: '#2563eb' },
    { name: 'Similarity (20%)', score: analysis.similarityScore, fill: '#1e3a5f' },
    { name: 'Completeness (10%)', score: analysis.completenessScore, fill: '#475569' },
    { name: 'Formatting (5%)', score: analysis.formattingScore, fill: '#64748b' },
  ];

  const sectionEntries = Object.entries(analysis.sectionBreakdown || {});
  const SECTION_LABELS = {
    contactEmail: 'Contact Email',
    contactPhone: 'Phone Number',
    professionalLinks: 'LinkedIn / GitHub / Portfolio',
    summary: 'Professional Summary',
    education: 'Education',
    skills: 'Skills Section',
    experience: 'Experience',
    projects: 'Projects',
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <button
            type="button"
            onClick={() => navigate('/analyses')}
            className="flex items-center gap-1 text-xs font-semibold text-muted"
            style={{ border: 'none', background: 'transparent', padding: 0, marginBottom: 6 }}
          >
            <ChevronLeft size={14} /> Back to Analysis History
          </button>
          <h1 className="page-title">{analysis.jobTitle}</h1>
          <p className="page-subtitle">
            Resume: <strong>{analysis.resumeTitle}</strong> • Analyzed on {formatDate(analysis.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {analysis.resumeId ? (
            <Link to={`/resumes/${analysis.resumeId}/edit`} className="btn btn-secondary btn-sm">
              Edit Resume
            </Link>
          ) : null}
          <Button variant="primary" size="sm" onClick={() => navigate('/analyzer')}>
            <ScanSearch size={15} /> New Analysis
          </Button>
          <Button variant="danger-outline" size="sm" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={15} />
          </Button>
        </div>
      </div>

      {/* Overview Hero Card */}
      <Card style={{ marginBottom: 20 }}>
        <div className="flex items-center gap-6 flex-wrap">
          <ScoreRing score={analysis.overallScore} size={136} strokeWidth={11} label="Out of 100" />
          <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`badge ${tone.badge}`}>{tone.label}</span>
              <Badge variant="neutral">Keyword Match: {analysis.keywordScore}%</Badge>
              <Badge variant="neutral">Skill Match: {analysis.skillScore}%</Badge>
            </div>
            <p className="text-secondary text-sm" style={{ lineHeight: 1.6 }}>
              This report evaluates <strong>{analysis.metrics?.jdKeywordCount || 0}</strong> weighted unique keywords and{' '}
              <strong>{analysis.metrics?.jdSkillCount || 0}</strong> canonical skills extracted from the job description
              alongside TF-IDF cosine similarity (raw cosine: <code>{analysis.metrics?.rawCosineSimilarity ?? '—'}</code>).
            </p>
            <div className="alert alert-info text-xs" style={{ padding: '8px 12px' }}>
              <Info size={14} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>
                {analysis.metrics?.disclaimer ||
                  'Internal compatibility estimate. Does not predict an employer ATS decision or guarantee interviews.'}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Dimension Chart + Formatting Checks */}
      <div className="two-col-grid" style={{ marginBottom: 20 }}>
        <Card>
          <h2 className="card-title" style={{ marginBottom: 14 }}>Score Breakdown by Dimension</h2>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dimensionData} layout="vertical" margin={{ top: 4, right: 20, left: 20, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis type="category" dataKey="name" width={125} tick={{ fontSize: 11.5, fill: '#334155' }} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12.5 }} />
                <Bar dataKey="score" name="Score (%)" radius={[0, 6, 6, 0]} barSize={20}>
                  {dimensionData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="card-title" style={{ marginBottom: 14 }}>Section & Contact Completeness</h2>
          <div className="flex-col gap-2">
            {sectionEntries.map(([key, ok]) => (
              <div
                key={key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-bg)',
                  fontSize: 13,
                }}
              >
                <span>{SECTION_LABELS[key] || key}</span>
                {ok ? (
                  <span className="flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--color-success)' }}>
                    <CheckCircle2 size={14} /> Present
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--color-danger)' }}>
                    <XCircle size={14} /> Missing
                  </span>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Skills & Keywords */}
      <div className="two-col-grid" style={{ marginBottom: 20 }}>
        <Card>
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            Technical Skills ({analysis.matchedSkills?.length || 0} Matched / {analysis.missingSkills?.length || 0} Missing)
          </h2>
          <div className="flex-col gap-4">
            <div>
              <span className="text-xs font-semibold" style={{ color: 'var(--color-success)' }}>MATCHED SKILLS</span>
              <div className="chip-list" style={{ marginTop: 8 }}>
                {analysis.matchedSkills?.length ? (
                  analysis.matchedSkills.map((s) => <Badge key={s} variant="success">{s}</Badge>)
                ) : (
                  <span className="text-xs text-muted">No taxonomy skills matched.</span>
                )}
              </div>
            </div>
            <div>
              <span className="text-xs font-semibold" style={{ color: 'var(--color-danger)' }}>MISSING RELEVANT SKILLS</span>
              <div className="chip-list" style={{ marginTop: 8 }}>
                {analysis.missingSkills?.length ? (
                  analysis.missingSkills.map((s) => <Badge key={s} variant="danger">{s}</Badge>)
                ) : (
                  <span className="text-xs text-muted">No missing taxonomy skills detected!</span>
                )}
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            Keywords ({analysis.matchedKeywords?.length || 0} Matched / {analysis.missingKeywords?.length || 0} Missing)
          </h2>
          <div className="flex-col gap-4">
            <div>
              <span className="text-xs font-semibold" style={{ color: 'var(--color-success)' }}>MATCHED KEYWORDS</span>
              <div className="chip-list" style={{ marginTop: 8 }}>
                {analysis.matchedKeywords?.length ? (
                  analysis.matchedKeywords.map((k) => <Badge key={k} variant="success">{k}</Badge>)
                ) : (
                  <span className="text-xs text-muted">No weighted keywords matched.</span>
                )}
              </div>
            </div>
            <div>
              <span className="text-xs font-semibold" style={{ color: 'var(--color-warning)' }}>MISSING KEYWORDS</span>
              <div className="chip-list" style={{ marginTop: 8 }}>
                {analysis.missingKeywords?.length ? (
                  analysis.missingKeywords.map((k) => <Badge key={k} variant="warning">{k}</Badge>)
                ) : (
                  <span className="text-xs text-muted">All top extracted keywords appear in your resume!</span>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Formatting & Readability + Recommendations */}
      <div className="two-col-grid">
        <Card>
          <h2 className="card-title" style={{ marginBottom: 14 }}>Formatting & Readability Indicators</h2>
          <div className="flex-col gap-3">
            {(analysis.formattingChecks || []).map((check) => (
              <div
                key={check.id}
                style={{
                  padding: '10px 12px',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  display: 'flex',
                  gap: 10,
                  alignItems: 'flex-start',
                }}
              >
                {check.passed ? (
                  <CheckCircle2 size={17} color="var(--color-success)" style={{ flexShrink: 0, marginTop: 2 }} />
                ) : (
                  <AlertTriangle size={17} color="var(--color-warning)" style={{ flexShrink: 0, marginTop: 2 }} />
                )}
                <div style={{ flex: 1 }}>
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-semibold text-sm">{check.label}</span>
                    <Badge variant={check.passed ? 'success' : 'warning'}>{check.value}</Badge>
                  </div>
                  <p className="text-xs text-muted" style={{ marginTop: 3 }}>{check.hint}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="card-title" style={{ marginBottom: 14 }}>Actionable Recommendations</h2>
          <div className="flex-col gap-3">
            {(analysis.recommendations || []).map((rec, idx) => (
              <div
                key={idx}
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border)',
                  background: 'var(--color-bg)',
                }}
              >
                <div className="flex items-center justify-between gap-2" style={{ marginBottom: 5 }}>
                  <span className="font-semibold text-sm">{rec.title}</span>
                  <div className="flex gap-1">
                    <Badge variant="neutral">{rec.category}</Badge>
                    <Badge variant={rec.priority === 'high' ? 'danger' : rec.priority === 'medium' ? 'warning' : 'success'}>
                      {rec.priority}
                    </Badge>
                  </div>
                </div>
                <p className="text-xs text-secondary" style={{ lineHeight: 1.55 }}>{rec.description}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        loading={deleting}
        danger
        title="Delete Analysis Report?"
        message="This will permanently remove this analysis report from your history."
        confirmLabel="Delete Report"
      />
    </div>
  );
}
