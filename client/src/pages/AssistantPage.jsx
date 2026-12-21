import { useEffect, useState } from 'react';
import { Sparkles, Copy, Check, Cpu, Wand2 } from 'lucide-react';
import { assistantApi, resumeApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, Modal } from '../components/ui/UI';

const MODES = [
  { id: 'improve', label: 'Improve Wording' },
  { id: 'professional', label: 'Make Professional' },
  { id: 'concise', label: 'Make Concise' },
  { id: 'grammar', label: 'Fix Grammar & Spelling' },
  { id: 'action-verbs', label: 'Strengthen Action Verbs' },
  { id: 'clarity', label: 'Improve Clarity' },
];

export function AssistantPage() {
  const toast = useToast();
  const [status, setStatus] = useState(null);
  const [activeTool, setActiveTool] = useState('improve'); // 'improve' | 'summary'

  // Text improver state
  const [sectionType, setSectionType] = useState('experience');
  const [mode, setMode] = useState('improve');
  const [text, setText] = useState('');
  const [useOllama, setUseOllama] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  // Summary generator state
  const [role, setRole] = useState('');
  const [level, setLevel] = useState('graduate');
  const [skillsInput, setSkillsInput] = useState('');
  const [highlight, setHighlight] = useState('');
  const [summaryOptions, setSummaryOptions] = useState([]);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Apply to resume modal
  const [applyModalText, setApplyModalText] = useState('');
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    assistantApi.status().then((res) => setStatus(res.data)).catch(() => {});
  }, []);

  const handleImprove = async (e) => {
    e.preventDefault();
    if (text.trim().length < 5) {
      toast.error('Please enter at least 5 characters to improve.');
      return;
    }
    setLoading(true);
    try {
      const res = await assistantApi.improve({ text, sectionType, mode, useOllama });
      setResult(res.data);
      if (res.data.warnings?.length) toast.warning(res.data.warnings[0]);
    } catch (err) {
      toast.error(err.message || 'Writing assistant request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleBuildSummary = async (e) => {
    e.preventDefault();
    if (role.trim().length < 2) {
      toast.error('Please enter a target role.');
      return;
    }
    setSummaryLoading(true);
    try {
      const skills = skillsInput.split(',').map((s) => s.trim()).filter(Boolean);
      const res = await assistantApi.summary({ role: role.trim(), level, skills, highlight: highlight.trim(), useOllama });
      setSummaryOptions(res.data.options || []);
      if (res.data.warnings?.length) toast.warning(res.data.warnings[0]);
    } catch (err) {
      toast.error(err.message || 'Could not generate summary drafts.');
    } finally {
      setSummaryLoading(false);
    }
  };

  const copyText = async (content) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toast.success('Copied to clipboard.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Could not copy automatically. Please select and copy manually.');
    }
  };

  const openApplySummary = async (content) => {
    setApplyModalText(content);
    try {
      const res = await resumeApi.list({ limit: 50 });
      const list = res.data.resumes || [];
      setResumes(list);
      setSelectedResumeId(list[0]?._id || '');
    } catch {
      toast.error('Could not load your resumes.');
    }
  };

  const confirmApplySummary = async () => {
    if (!selectedResumeId) return;
    setApplying(true);
    try {
      const res = await resumeApi.get(selectedResumeId);
      const current = res.data.resume;
      await resumeApi.update(selectedResumeId, {
        ...current,
        professionalSummary: applyModalText,
      });
      toast.success(`Applied summary to "${current.title}".`);
      setApplyModalText('');
    } catch (err) {
      toast.error(err.message || 'Could not update resume.');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Resumate Writing Assistant</h1>
          <p className="page-subtitle">
            Polish bullets, fix wording, and draft truthful summaries without fabricating qualifications.
          </p>
        </div>

        <Badge variant={status?.connected && status?.modelAvailable ? 'success' : 'neutral'}>
          <Cpu size={13} />
          {status?.connected && status?.modelAvailable
            ? `Ollama Connected (${status.model})`
            : 'Built-in Rule-Based Engine'}
        </Badge>
      </div>

      {/* Mode switcher */}
      <div className="flex gap-2" style={{ marginBottom: 18 }}>
        <Button variant={activeTool === 'improve' ? 'primary' : 'secondary'} size="sm" onClick={() => setActiveTool('improve')}>
          <Wand2 size={14} /> Improve Existing Text
        </Button>
        <Button variant={activeTool === 'summary' ? 'primary' : 'secondary'} size="sm" onClick={() => setActiveTool('summary')}>
          <Sparkles size={14} /> Draft Professional Summary
        </Button>
      </div>

      {activeTool === 'improve' ? (
        <div className="flex-col gap-5">
          <Card>
            <form onSubmit={handleImprove} className="flex-col gap-4">
              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor="wa-section" className="form-label">Section Type</label>
                  <select id="wa-section" className="form-select" value={sectionType} onChange={(e) => setSectionType(e.target.value)}>
                    <option value="experience">Experience Bullet(s)</option>
                    <option value="project">Project Description</option>
                    <option value="summary">Professional Summary</option>
                    <option value="achievement">Achievement Statement</option>
                    <option value="skills">Skills Description</option>
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="wa-mode" className="form-label">Improvement Mode</label>
                  <select id="wa-mode" className="form-select" value={mode} onChange={(e) => setMode(e.target.value)}>
                    {MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="wa-text" className="form-label">Original Text</label>
                <textarea
                  id="wa-text"
                  className="form-textarea"
                  rows={5}
                  placeholder="Example: I was responsible for working on a reactjs dashboard and fixed a lot of bugs in order to improve performace."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-between flex-wrap gap-3">
                <label className="flex items-center gap-2 text-xs text-muted">
                  <input
                    type="checkbox"
                    checked={useOllama}
                    disabled={!status?.enabled}
                    onChange={(e) => setUseOllama(e.target.checked)}
                  />
                  Use optional local Ollama model {status?.enabled ? '' : '(disabled in server config)'}
                </label>

                <Button type="submit" variant="primary" loading={loading}>
                  <Sparkles size={15} /> Improve Text
                </Button>
              </div>
            </form>
          </Card>

          {result ? (
            <Card>
              <div className="card-header">
                <div className="flex items-center gap-2">
                  <h2 className="card-title">Side-by-Side Comparison</h2>
                  <Badge variant="neutral">Engine: {result.engine}</Badge>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => copyText(result.improved)}>
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy Improved'}
                  </Button>
                  {sectionType === 'summary' ? (
                    <Button variant="primary" size="sm" onClick={() => openApplySummary(result.improved)}>
                      Apply to Resume
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="two-col-grid" style={{ marginBottom: 16 }}>
                <div>
                  <span className="text-xs font-semibold text-muted">ORIGINAL</span>
                  <div style={{ marginTop: 6, padding: 14, borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', background: 'var(--color-bg)', whiteSpace: 'pre-wrap', fontSize: 13.5, lineHeight: 1.55 }}>
                    {result.original}
                  </div>
                </div>
                <div>
                  <span className="text-xs font-semibold" style={{ color: 'var(--color-success)' }}>IMPROVED</span>
                  <div style={{ marginTop: 6, padding: 14, borderRadius: 'var(--radius-md)', border: '1px solid var(--color-success-border)', background: 'var(--color-success-bg)', whiteSpace: 'pre-wrap', fontSize: 13.5, lineHeight: 1.55 }}>
                    {result.improved}
                  </div>
                </div>
              </div>

              <div className="two-col-grid">
                <div>
                  <span className="text-xs font-semibold text-muted">CHANGES MADE</span>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 13, color: 'var(--color-text-secondary)' }}>
                    {(result.changes || []).map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </div>
                <div>
                  <span className="text-xs font-semibold text-muted">SUGGESTED ACTION VERBS</span>
                  <div className="chip-list" style={{ marginTop: 6 }}>
                    {(result.suggestedActionVerbs || []).map((v) => <Badge key={v} variant="accent">{v}</Badge>)}
                  </div>
                </div>
              </div>

              {result.tips?.length ? (
                <div className="alert alert-info text-xs" style={{ marginTop: 14 }}>
                  <span>{result.tips.join(' ')}</span>
                </div>
              ) : null}
            </Card>
          ) : null}
        </div>
      ) : (
        <div className="flex-col gap-5">
          <Card>
            <form onSubmit={handleBuildSummary} className="flex-col gap-4">
              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor="sum-role" className="form-label">Target Role</label>
                  <input id="sum-role" className="form-input" placeholder="e.g. Junior React Developer" value={role} onChange={(e) => setRole(e.target.value)} required />
                </div>
                <div className="form-field">
                  <label htmlFor="sum-level" className="form-label">Career Stage</label>
                  <select id="sum-level" className="form-select" value={level} onChange={(e) => setLevel(e.target.value)}>
                    <option value="student">Student</option>
                    <option value="graduate">Recent Graduate</option>
                    <option value="entry">Entry-Level</option>
                    <option value="mid">Mid-Level</option>
                    <option value="senior">Senior</option>
                  </select>
                </div>
              </div>
              <div className="form-field">
                <label htmlFor="sum-skills" className="form-label">Your Real Skills (comma-separated)</label>
                <input id="sum-skills" className="form-input" placeholder="React, Node.js, MongoDB, Git, REST APIs" value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} />
              </div>
              <div className="form-field">
                <label htmlFor="sum-highlight" className="form-label">One True Project or Achievement (optional)</label>
                <input id="sum-highlight" className="form-input" placeholder="e.g. building a full-stack resume analyzer with automated Jest tests" value={highlight} onChange={(e) => setHighlight(e.target.value)} />
              </div>
              <div className="flex justify-end">
                <Button type="submit" variant="primary" loading={summaryLoading}>
                  <Sparkles size={15} /> Generate Summary Drafts
                </Button>
              </div>
            </form>
          </Card>

          {summaryOptions.length > 0 ? (
            <div className="flex-col gap-3">
              {summaryOptions.map((option, idx) => (
                <Card key={idx}>
                  <div className="flex justify-between items-center gap-2" style={{ marginBottom: 8 }}>
                    <Badge variant="accent">Option {idx + 1}</Badge>
                    <div className="flex gap-2">
                      <Button variant="secondary" size="sm" onClick={() => copyText(option)}>
                        <Copy size={13} /> Copy
                      </Button>
                      <Button variant="primary" size="sm" onClick={() => openApplySummary(option)}>
                        Apply to Resume
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm" style={{ lineHeight: 1.6 }}>{option}</p>
                </Card>
              ))}
            </div>
          ) : null}
        </div>
      )}

      {/* Apply summary modal */}
      <Modal
        open={Boolean(applyModalText)}
        onClose={() => setApplyModalText('')}
        title="Apply Summary to Resume"
        footer={
          <>
            <Button variant="secondary" onClick={() => setApplyModalText('')}>Cancel</Button>
            <Button variant="primary" loading={applying} disabled={!selectedResumeId} onClick={confirmApplySummary}>
              Apply Summary
            </Button>
          </>
        }
      >
        {resumes.length === 0 ? (
          <p className="text-sm text-secondary">No saved resumes found yet. Copy the text above and paste it after creating a resume.</p>
        ) : (
          <div className="form-field">
            <label htmlFor="apply-resume-select" className="form-label">Select Resume</label>
            <select id="apply-resume-select" className="form-select" value={selectedResumeId} onChange={(e) => setSelectedResumeId(e.target.value)}>
              {resumes.map((r) => <option key={r._id} value={r._id}>{r.title}</option>)}
            </select>
          </div>
        )}
      </Modal>
    </div>
  );
}
