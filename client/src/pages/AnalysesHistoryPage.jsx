import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { History, Search, ScanSearch, Trash2, GitCompare, Eye } from 'lucide-react';
import { analysisApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingPage,
  Modal,
} from '../components/ui/UI';
import { formatDate, getScoreTone } from '../utils/resumeDefaults';

export function AnalysesHistoryPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [analyses, setAnalyses] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAnalyses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { limit: 50 };
      if (search.trim()) params.search = search.trim();
      const res = await analysisApi.list(params);
      setAnalyses(res.data.analyses || []);
    } catch (err) {
      setError(err.message || 'Could not load analysis history.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(fetchAnalyses, 200);
    return () => window.clearTimeout(timer);
  }, [fetchAnalyses]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await analysisApi.remove(deleteTarget._id);
      toast.success('Analysis report deleted.');
      setSelectedIds((prev) => prev.filter((x) => x !== deleteTarget._id));
      setDeleteTarget(null);
      fetchAnalyses();
    } catch (err) {
      toast.error(err.message || 'Failed to delete report.');
    } finally {
      setDeleting(false);
    }
  };

  const compared = selectedIds
    .map((id) => analyses.find((a) => a._id === id))
    .filter(Boolean);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Analysis History</h1>
          <p className="page-subtitle">
            Review past compatibility reports or select two reports to compare side by side.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {selectedIds.length === 2 ? (
            <Button variant="secondary" onClick={() => setCompareOpen(true)}>
              <GitCompare size={15} /> Compare Selected (2)
            </Button>
          ) : null}
          <Button variant="primary" onClick={() => navigate('/analyzer')}>
            <ScanSearch size={15} /> New Analysis
          </Button>
        </div>
      </div>

      <Card style={{ marginBottom: 20, padding: '14px 16px' }}>
        <div style={{ position: 'relative', maxWidth: 420 }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: 11,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--color-text-muted)',
            }}
          />
          <input
            className="form-input"
            style={{ paddingLeft: 34 }}
            placeholder="Search by job title or resume name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </Card>

      {loading ? (
        <LoadingPage label="Loading analysis history…" />
      ) : error ? (
        <ErrorState description={error} onRetry={fetchAnalyses} />
      ) : analyses.length === 0 ? (
        <Card>
          <EmptyState
            icon={History}
            title="No analysis reports yet"
            description="Run your first resume-to-job comparison to track keyword coverage and skill gaps over time."
            action={
              <Button variant="primary" onClick={() => navigate('/analyzer')}>
                <ScanSearch size={15} /> Analyze a Resume
              </Button>
            }
          />
        </Card>
      ) : (
        <Card padded={false}>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 42 }}>Compare</th>
                  <th>Job Title</th>
                  <th>Resume</th>
                  <th>Overall</th>
                  <th>Keywords</th>
                  <th>Skills</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {analyses.map((item) => {
                  const tone = getScoreTone(item.overallScore);
                  const checked = selectedIds.includes(item._id);
                  return (
                    <tr key={item._id}>
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Select ${item.jobTitle} for comparison`}
                          checked={checked}
                          onChange={() => toggleSelect(item._id)}
                        />
                      </td>
                      <td>
                        <Link to={`/analyses/${item._id}`} className="font-semibold" style={{ color: 'var(--color-navy-900)' }}>
                          {item.jobTitle}
                        </Link>
                      </td>
                      <td className="text-secondary">{item.resumeTitle}</td>
                      <td><span className={`badge ${tone.badge}`}>{item.overallScore}/100</span></td>
                      <td>{item.keywordScore}%</td>
                      <td>{item.skillScore}%</td>
                      <td className="text-muted text-xs">{formatDate(item.createdAt)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="flex justify-end gap-1" style={{ justifyContent: 'flex-end' }}>
                          <Button variant="ghost" size="sm" onClick={() => navigate(`/analyses/${item._id}`)} title="View Report">
                            <Eye size={14} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            style={{ color: 'var(--color-danger)' }}
                            onClick={() => setDeleteTarget(item)}
                            title="Delete Report"
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Side-by-side comparison modal */}
      <Modal
        open={compareOpen && compared.length === 2}
        onClose={() => setCompareOpen(false)}
        title="Compare Analysis Reports"
        size="lg"
        footer={<Button variant="secondary" onClick={() => setCompareOpen(false)}>Close</Button>}
      >
        {compared.length === 2 ? (
          <div className="two-col-grid">
            {compared.map((rep) => (
              <div key={rep._id} style={{ padding: 14, border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', background: 'var(--color-bg)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <h3 style={{ fontSize: 15 }}>{rep.jobTitle}</h3>
                  <p className="text-xs text-muted">{rep.resumeTitle} • {formatDate(rep.createdAt)}</p>
                </div>
                <div className="flex-col gap-1 text-sm">
                  <div className="flex justify-between"><span>Overall Score</span><strong>{rep.overallScore}/100</strong></div>
                  <div className="flex justify-between"><span>Keyword Match</span><strong>{rep.keywordScore}%</strong></div>
                  <div className="flex justify-between"><span>Skill Match</span><strong>{rep.skillScore}%</strong></div>
                  <div className="flex justify-between"><span>TF-IDF Similarity</span><strong>{rep.similarityScore}%</strong></div>
                  <div className="flex justify-between"><span>Completeness</span><strong>{rep.completenessScore}%</strong></div>
                  <div className="flex justify-between"><span>Formatting</span><strong>{rep.formattingScore}%</strong></div>
                </div>
                <div>
                  <span className="text-xs font-semibold" style={{ color: 'var(--color-danger)' }}>Missing Skills ({rep.missingSkills?.length || 0})</span>
                  <div className="chip-list" style={{ marginTop: 6 }}>
                    {(rep.missingSkills || []).slice(0, 6).map((s) => <Badge key={s} variant="danger">{s}</Badge>)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        danger
        title="Delete Analysis Report?"
        message="This report will be permanently deleted from your analysis history."
        confirmLabel="Delete Report"
      />
    </div>
  );
}
