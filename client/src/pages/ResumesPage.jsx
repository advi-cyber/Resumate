import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FilePlus2,
  Search,
  Edit3,
  Copy,
  Trash2,
  Download,
  FileText,
  Pencil,
  ScanSearch,
} from 'lucide-react';
import { resumeApi } from '../services/api';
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
  ProgressBar,
} from '../components/ui/UI';
import { exportResumeToPdf } from '../utils/pdfExport';
import { formatDate, RESUME_TEMPLATES } from '../utils/resumeDefaults';

export function ResumesPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [resumes, setResumes] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('updatedAt');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [renameTarget, setRenameTarget] = useState(null);
  const [renameTitle, setRenameTitle] = useState('');
  const [renameRole, setRenameRole] = useState('');
  const [renaming, setRenaming] = useState(false);

  const fetchResumes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { sort, limit: 50 };
      if (search.trim()) params.search = search.trim();
      const res = await resumeApi.list(params);
      setResumes(res.data.resumes || []);
    } catch (err) {
      setError(err.message || 'Could not load your resumes.');
    } finally {
      setLoading(false);
    }
  }, [search, sort]);

  useEffect(() => {
    const timer = window.setTimeout(fetchResumes, 200);
    return () => window.clearTimeout(timer);
  }, [fetchResumes]);

  const handleDuplicate = async (resume) => {
    try {
      await resumeApi.duplicate(resume._id);
      toast.success(`Duplicated "${resume.title}".`);
      fetchResumes();
    } catch (err) {
      toast.error(err.message || 'Could not duplicate resume.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await resumeApi.remove(deleteTarget._id);
      toast.success(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
      fetchResumes();
    } catch (err) {
      toast.error(err.message || 'Failed to delete resume.');
    } finally {
      setDeleting(false);
    }
  };

  const openRename = (resume) => {
    setRenameTarget(resume);
    setRenameTitle(resume.title);
    setRenameRole(resume.targetRole || '');
  };

  const handleRenameSubmit = async (e) => {
    e.preventDefault();
    if (!renameTarget || !renameTitle.trim()) return;
    setRenaming(true);
    try {
      await resumeApi.update(renameTarget._id, {
        ...renameTarget,
        title: renameTitle.trim(),
        targetRole: renameRole.trim(),
      });
      toast.success('Resume details updated.');
      setRenameTarget(null);
      fetchResumes();
    } catch (err) {
      toast.error(err.message || 'Could not rename resume.');
    } finally {
      setRenaming(false);
    }
  };

  const getTemplateName = (id) => RESUME_TEMPLATES.find((t) => t.id === id)?.name || 'Classic Professional';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Resumes</h1>
          <p className="page-subtitle">
            Manage tailored resume versions for different target roles.
          </p>
        </div>
        <Button variant="primary" onClick={() => navigate('/resumes/new')}>
          <FilePlus2 size={16} />
          Create Resume
        </Button>
      </div>

      {/* Toolbar */}
      <Card style={{ marginBottom: 20, padding: '14px 16px' }}>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 420 }}>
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
              type="text"
              className="form-input"
              style={{ paddingLeft: 34 }}
              placeholder="Search by title, role, or name…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search resumes"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="resume-sort" className="text-xs font-medium text-muted">
              Sort by
            </label>
            <select
              id="resume-sort"
              className="form-select"
              style={{ width: 'auto', padding: '7px 10px' }}
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="updatedAt">Recently Modified</option>
              <option value="createdAt">Newest Created</option>
              <option value="title">Title (A–Z)</option>
              <option value="completion">Highest Completion</option>
            </select>
          </div>
        </div>
      </Card>

      {loading ? (
        <LoadingPage label="Loading your resumes…" />
      ) : error ? (
        <ErrorState description={error} onRetry={fetchResumes} />
      ) : resumes.length === 0 ? (
        <Card>
          <EmptyState
            icon={FileText}
            title={search ? 'No matching resumes found' : 'Create your first resume'}
            description={
              search
                ? `No resumes matched "${search}". Try clearing your search filter.`
                : 'Build a master resume, then duplicate it to tailor versions for each role you apply to.'
            }
            action={
              search ? (
                <Button variant="secondary" onClick={() => setSearch('')}>Clear Search</Button>
              ) : (
                <Button variant="primary" onClick={() => navigate('/resumes/new')}>
                  <FilePlus2 size={16} /> Create Resume
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="resume-grid">
          {resumes.map((resume) => (
            <Card key={resume._id} hover style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="flex justify-between items-start gap-2">
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ fontSize: 16, wordBreak: 'break-word' }}>{resume.title}</h3>
                  {resume.targetRole ? (
                    <Badge variant="accent" className="text-xs" style={{ marginTop: 6 }}>
                      {resume.targetRole}
                    </Badge>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  title="Rename resume"
                  aria-label={`Rename ${resume.title}`}
                  onClick={() => openRename(resume)}
                >
                  <Pencil size={15} />
                </button>
              </div>

              <div className="flex-col gap-2 text-xs text-muted">
                <span>Template: <strong style={{ color: 'var(--color-text)' }}>{getTemplateName(resume.selectedTemplate)}</strong></span>
                <span>Created {formatDate(resume.createdAt)} • Updated {formatDate(resume.updatedAt)}</span>
              </div>

              <ProgressBar
                value={resume.completionPercentage || 0}
                color={resume.completionPercentage >= 75 ? 'var(--color-success)' : 'var(--color-accent)'}
                label="Completion"
              />

              <div className="flex items-center gap-2 flex-wrap" style={{ marginTop: 'auto', paddingTop: 6, borderTop: '1px solid var(--color-border)' }}>
                <Button variant="primary" size="sm" onClick={() => navigate(`/resumes/${resume._id}/edit`)}>
                  <Edit3 size={14} /> Edit
                </Button>
                <Button variant="secondary" size="sm" onClick={() => exportResumeToPdf(resume)} title="Download PDF">
                  <Download size={14} /> PDF
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate(`/analyzer?resumeId=${resume._id}`)}
                  title="Analyze against a job description"
                >
                  <ScanSearch size={14} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDuplicate(resume)}
                  title="Duplicate resume"
                  aria-label={`Duplicate ${resume.title}`}
                >
                  <Copy size={14} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget(resume)}
                  title="Delete resume"
                  aria-label={`Delete ${resume.title}`}
                  style={{ color: 'var(--color-danger)', marginLeft: 'auto' }}
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Rename Modal */}
      <Modal
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename Resume"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRenameTarget(null)}>Cancel</Button>
            <Button variant="primary" onClick={handleRenameSubmit} loading={renaming}>Save Changes</Button>
          </>
        }
      >
        <form onSubmit={handleRenameSubmit} className="flex-col gap-4">
          <div className="form-field">
            <label htmlFor="rename-title" className="form-label">Resume Title</label>
            <input
              id="rename-title"
              className="form-input"
              value={renameTitle}
              onChange={(e) => setRenameTitle(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor="rename-role" className="form-label">Target Role (optional)</label>
            <input
              id="rename-role"
              className="form-input"
              placeholder="e.g. Frontend Developer"
              value={renameRole}
              onChange={(e) => setRenameRole(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        danger
        title="Delete Resume?"
        message={`This will permanently delete "${deleteTarget?.title || ''}". This action cannot be undone.`}
        confirmLabel="Delete Resume"
      />
    </div>
  );
}
