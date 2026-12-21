import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  FilePlus2,
  ScanSearch,
  CheckCircle2,
  BarChart3,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { dashboardApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingPage,
  ProgressBar,
} from '../components/ui/UI';
import { formatDate, getScoreTone } from '../utils/resumeDefaults';

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardApi.stats();
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) return <LoadingPage label="Loading your dashboard…" />;
  if (error) return <ErrorState description={error} onRetry={loadDashboard} />;

  const firstName = user?.name?.split(' ')[0] || 'there';
  const latestResume = data?.recentResumes?.[0] || null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {firstName}</h1>
          <p className="page-subtitle">
            Track your resumes, compatibility analyses, and readiness at a glance.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {latestResume ? (
            <Button variant="secondary" onClick={() => navigate(`/resumes/${latestResume._id}/edit`)}>
              Continue Editing
            </Button>
          ) : null}
          <Button variant="secondary" onClick={() => navigate('/analyzer')}>
            <ScanSearch size={16} />
            Analyze Resume
          </Button>
          <Button variant="primary" onClick={() => navigate('/resumes/new')}>
            <FilePlus2 size={16} />
            Create Resume
          </Button>
        </div>
      </div>

      {/* KPI Cards — Real MongoDB Aggregates */}
      <div className="kpi-grid">
        <Card>
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-muted" style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Resumes Created
            </span>
            <FileText size={18} color="var(--color-navy-700)" />
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, marginTop: 10, color: 'var(--color-navy-900)' }}>
            {data.totalResumes}
          </div>
          <p className="text-xs text-muted" style={{ marginTop: 4 }}>
            {data.totalResumes === 0 ? 'Create your first resume' : 'Saved across role versions'}
          </p>
        </Card>

        <Card>
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-muted" style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Avg. Completion
            </span>
            <CheckCircle2 size={18} color="var(--color-success)" />
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, marginTop: 10, color: 'var(--color-navy-900)' }}>
            {data.avgCompletion}%
          </div>
          <div style={{ marginTop: 8 }}>
            <ProgressBar value={data.avgCompletion} color="var(--color-success)" />
          </div>
        </Card>

        <Card>
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-muted" style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Avg. Quality Score
            </span>
            <BarChart3 size={18} color="var(--color-accent)" />
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, marginTop: 10, color: 'var(--color-navy-900)' }}>
            {data.avgScore !== null ? `${data.avgScore}` : '—'}
            {data.avgScore !== null ? (
              <span className="text-sm font-medium text-muted"> /100</span>
            ) : null}
          </div>
          <p className="text-xs text-muted" style={{ marginTop: 4 }}>
            {data.totalAnalyses > 0
              ? `Across ${data.totalAnalyses} analysis report${data.totalAnalyses > 1 ? 's' : ''}`
              : 'Run an ATS analysis to measure'}
          </p>
        </Card>

        <Card>
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-muted" style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Best Match Score
            </span>
            <Sparkles size={18} color="#1d4ed8" />
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, marginTop: 10, color: 'var(--color-navy-900)' }}>
            {data.bestScore !== null ? `${data.bestScore}` : '—'}
            {data.bestScore !== null ? (
              <span className="text-sm font-medium text-muted"> /100</span>
            ) : null}
          </div>
          <p className="text-xs text-muted" style={{ marginTop: 4 }}>
            Highest compatibility estimate
          </p>
        </Card>
      </div>

      {/* Main content grid */}
      <div className="dashboard-grid">
        {/* Recent Resumes */}
        <Card>
          <div className="card-header">
            <h2 className="card-title">Recent Resumes</h2>
            <Link to="/resumes" className="text-sm font-semibold flex items-center gap-1" style={{ color: 'var(--color-accent)' }}>
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {data.recentResumes.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No resumes yet"
              description="Start building your first professional resume from scratch or import an existing PDF."
              action={
                <Button variant="primary" size="sm" onClick={() => navigate('/resumes/new')}>
                  <FilePlus2 size={15} /> Create Resume
                </Button>
              }
            />
          ) : (
            <div className="flex-col gap-3">
              {data.recentResumes.map((resume) => (
                <div
                  key={resume._id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                    padding: '13px 14px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-bg)',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold" style={{ color: 'var(--color-text-strong)' }}>
                        {resume.title}
                      </span>
                      {resume.targetRole ? <Badge variant="neutral">{resume.targetRole}</Badge> : null}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted" style={{ marginTop: 5 }}>
                      <span className="flex items-center gap-1">
                        <Clock size={12} /> Updated {formatDate(resume.updatedAt)}
                      </span>
                      <span>{resume.completionPercentage}% complete</span>
                    </div>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => navigate(`/resumes/${resume._id}/edit`)}>
                    Edit
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Analyses */}
        <Card>
          <div className="card-header">
            <h2 className="card-title">Recent Analyses</h2>
            <Link to="/analyses" className="text-sm font-semibold flex items-center gap-1" style={{ color: 'var(--color-accent)' }}>
              History <ArrowRight size={14} />
            </Link>
          </div>

          {data.recentAnalyses.length === 0 ? (
            <EmptyState
              icon={ScanSearch}
              title="No analyses yet"
              description="Compare a resume against any job description to see transparent scores and missing skills."
              action={
                <Button variant="secondary" size="sm" onClick={() => navigate('/analyzer')}>
                  Run First Analysis
                </Button>
              }
            />
          ) : (
            <div className="flex-col gap-3">
              {data.recentAnalyses.map((item) => {
                const tone = getScoreTone(item.overallScore);
                return (
                  <Link
                    key={item._id}
                    to={`/analyses/${item._id}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--color-border)',
                      transition: 'border-color 0.14s',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div className="font-semibold text-sm" style={{ color: 'var(--color-text-strong)' }}>
                        {item.jobTitle}
                      </div>
                      <div className="text-xs text-muted" style={{ marginTop: 2 }}>
                        {item.resumeTitle} • {formatDate(item.createdAt)}
                      </div>
                    </div>
                    <span className={`badge ${tone.badge}`}>{item.overallScore}/100</span>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Real Compatibility Trend Chart (shown only when real analyses exist) */}
      {data.scoreTrend.length >= 2 ? (
        <Card style={{ marginTop: 20 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Compatibility Score Trend</h2>
              <p className="text-xs text-muted" style={{ marginTop: 2 }}>
                Based on your actual saved analysis reports.
              </p>
            </div>
          </div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.scoreTrend} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 12.5,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  name="Overall Score"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fill="url(#scoreGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
