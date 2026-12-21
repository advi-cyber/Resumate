import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Save,
  Download,
  FileUp,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  Edit3,
  Sparkles,
  ScanSearch,
  ChevronLeft,
  AlertTriangle,
} from 'lucide-react';
import { assistantApi, resumeApi, uploadApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ResumePreview } from '../components/ResumePreview';
import { Badge, Button, Card, LoadingPage, Modal } from '../components/ui/UI';
import { exportResumeToPdf } from '../utils/pdfExport';
import {
  createEmptyResume,
  DEFAULT_SECTION_ORDER,
  RESUME_TEMPLATES,
  SECTION_META,
} from '../utils/resumeDefaults';

const EDITOR_TABS = [
  { id: 'personal', label: 'Personal' },
  { id: 'summary', label: 'Summary' },
  { id: 'education', label: 'Education' },
  { id: 'skills', label: 'Skills' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'certifications', label: 'Certifications' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'languages', label: 'Languages' },
  { id: 'design', label: 'Template & Order' },
];

export function ResumeBuilderPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [resume, setResume] = useState(() => createEmptyResume(user));
  const [activeTab, setActiveTab] = useState('personal');
  const [mobileView, setMobileView] = useState('editor'); // 'editor' | 'preview'
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dirty, setDirty] = useState(false);

  // PDF import review modal
  const [importPreview, setImportPreview] = useState(null);

  // Quick inline assistant modal
  const [assistState, setAssistState] = useState(null);
  const [assistLoading, setAssistLoading] = useState(false);

  useEffect(() => {
    if (!isEditing) return;
    const loadResume = async () => {
      setLoading(true);
      try {
        const res = await resumeApi.get(id);
        setResume({
          ...createEmptyResume(user),
          ...res.data.resume,
          sectionOrder:
            res.data.resume.sectionOrder?.length > 0
              ? res.data.resume.sectionOrder
              : [...DEFAULT_SECTION_ORDER],
        });
      } catch (err) {
        toast.error(err.message || 'Could not load resume.');
        navigate('/resumes');
      } finally {
        setLoading(false);
      }
    };
    loadResume();
  }, [id, isEditing, navigate, toast, user]);

  const updateField = (updater) => {
    setDirty(true);
    setResume((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }));
  };

  const updatePersonal = (key, value) => {
    updateField((prev) => ({
      ...prev,
      personalInformation: { ...prev.personalInformation, [key]: value },
    }));
  };

  const handleSave = async () => {
    if (!resume.title.trim()) {
      toast.error('Please enter a resume title before saving.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: resume.title.trim(),
        targetRole: resume.targetRole || '',
        personalInformation: resume.personalInformation,
        professionalSummary: resume.professionalSummary,
        education: resume.education,
        skills: resume.skills,
        experience: resume.experience,
        projects: resume.projects,
        certifications: resume.certifications,
        achievements: resume.achievements,
        languages: resume.languages,
        sectionOrder: resume.sectionOrder,
        selectedTemplate: resume.selectedTemplate,
      };

      if (isEditing) {
        const res = await resumeApi.update(id, payload);
        setResume((prev) => ({ ...prev, completionPercentage: res.data.resume.completionPercentage }));
        toast.success('Resume saved.');
      } else {
        const res = await resumeApi.create(payload);
        toast.success('Resume created and saved.');
        navigate(`/resumes/${res.data.resume._id}/edit`, { replace: true });
      }
      setDirty(false);
    } catch (err) {
      toast.error(err.message || 'Failed to save resume.');
    } finally {
      setSaving(false);
    }
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please select a valid PDF file (.pdf).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('PDF file must be smaller than 5MB.');
      return;
    }

    setUploading(true);
    try {
      const res = await uploadApi.parseResumePdf(file);
      setImportPreview(res.data);
    } catch (err) {
      toast.error(err.message || 'Could not parse uploaded PDF.');
    } finally {
      setUploading(false);
    }
  };

  const applyImportedResume = () => {
    if (!importPreview?.extractedResume) return;
    const ext = importPreview.extractedResume;
    updateField((prev) => ({
      ...prev,
      title: prev.title === 'Untitled Resume' ? (importPreview.fileName?.replace(/\.pdf$/i, '') || 'Imported Resume') : prev.title,
      personalInformation: {
        ...prev.personalInformation,
        ...Object.fromEntries(Object.entries(ext.personalInformation || {}).filter(([, v]) => Boolean(v))),
      },
      professionalSummary: ext.professionalSummary || prev.professionalSummary,
      education: ext.education?.length ? ext.education : prev.education,
      skills: ext.skills?.length ? ext.skills : prev.skills,
      experience: ext.experience?.length ? ext.experience : prev.experience,
      projects: ext.projects?.length ? ext.projects : prev.projects,
      certifications: ext.certifications?.length ? ext.certifications : prev.certifications,
      achievements: ext.achievements?.length ? ext.achievements : prev.achievements,
      languages: ext.languages?.length ? ext.languages : prev.languages,
    }));
    setImportPreview(null);
    toast.success('Imported extracted fields. Please review and refine each section before saving.');
  };

  const moveSectionOrder = (index, direction) => {
    updateField((prev) => {
      const list = [...(prev.sectionOrder || DEFAULT_SECTION_ORDER)];
      const target = index + direction;
      if (target < 0 || target >= list.length) return prev;
      [list[index], list[target]] = [list[target], list[index]];
      return { ...prev, sectionOrder: list };
    });
  };

  const openQuickImprove = async (text, sectionType, onApply) => {
    if (!text || text.trim().length < 5) {
      toast.info('Write a short draft first, then click Improve.');
      return;
    }
    setAssistState({ text, sectionType, result: null, onApply });
    setAssistLoading(true);
    try {
      const res = await assistantApi.improve({ text, sectionType, mode: 'improve' });
      setAssistState((prev) => (prev ? { ...prev, result: res.data } : null));
    } catch (err) {
      toast.error(err.message || 'Could not run writing assistant.');
      setAssistState(null);
    } finally {
      setAssistLoading(false);
    }
  };

  const handleExportPdf = () => {
    try {
      exportResumeToPdf(resume);
      toast.success('PDF resume exported.');
    } catch {
      toast.error('Failed to generate PDF. Please try again.');
    }
  };

  if (loading) return <LoadingPage label="Loading resume editor…" />;

  const renderSectionEditor = () => {
    switch (activeTab) {
      case 'personal': {
        const pi = resume.personalInformation || {};
        return (
          <div className="flex-col gap-4">
            <div className="form-grid-2">
              <div className="form-field">
                <label className="form-label">Full Name</label>
                <input className="form-input" placeholder="Priya Sharma" value={pi.fullName || ''} onChange={(e) => updatePersonal('fullName', e.target.value)} />
              </div>
              <div className="form-field">
                <label className="form-label">Professional Headline</label>
                <input className="form-input" placeholder="Full-Stack Software Engineer" value={pi.headline || ''} onChange={(e) => updatePersonal('headline', e.target.value)} />
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-field">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" placeholder="name@example.com" value={pi.email || ''} onChange={(e) => updatePersonal('email', e.target.value)} />
              </div>
              <div className="form-field">
                <label className="form-label">Phone</label>
                <input className="form-input" placeholder="+91 98000 00000" value={pi.phone || ''} onChange={(e) => updatePersonal('phone', e.target.value)} />
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-field">
                <label className="form-label">Location</label>
                <input className="form-input" placeholder="City, Country" value={pi.location || ''} onChange={(e) => updatePersonal('location', e.target.value)} />
              </div>
              <div className="form-field">
                <label className="form-label">Portfolio URL</label>
                <input className="form-input" placeholder="https://yourportfolio.com" value={pi.portfolio || ''} onChange={(e) => updatePersonal('portfolio', e.target.value)} />
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-field">
                <label className="form-label">LinkedIn</label>
                <input className="form-input" placeholder="linkedin.com/in/username" value={pi.linkedin || ''} onChange={(e) => updatePersonal('linkedin', e.target.value)} />
              </div>
              <div className="form-field">
                <label className="form-label">GitHub</label>
                <input className="form-input" placeholder="github.com/username" value={pi.github || ''} onChange={(e) => updatePersonal('github', e.target.value)} />
              </div>
            </div>
          </div>
        );
      }

      case 'summary':
        return (
          <div className="flex-col gap-3">
            <div className="flex justify-between items-center">
              <label className="form-label">Professional Summary</label>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  openQuickImprove(resume.professionalSummary, 'summary', (improved) =>
                    updateField({ professionalSummary: improved })
                  )
                }
              >
                <Sparkles size={14} /> Improve Wording
              </Button>
            </div>
            <textarea
              className="form-textarea"
              rows={5}
              placeholder="Write a concise 2–3 sentence summary highlighting your target role, core skills, and strongest project or achievement."
              value={resume.professionalSummary || ''}
              onChange={(e) => updateField({ professionalSummary: e.target.value })}
            />
            <span className="form-hint">Tip: Avoid first-person pronouns (I, my, we). Keep it crisp and role-focused.</span>
          </div>
        );

      case 'education':
        return (
          <div className="flex-col gap-4">
            {(resume.education || []).map((edu, idx) => (
              <div key={idx} style={{ padding: 14, border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', background: 'var(--color-bg)' }}>
                <div className="flex justify-between items-center" style={{ marginBottom: 10 }}>
                  <span className="text-xs font-semibold text-muted">Education #{idx + 1}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    style={{ color: 'var(--color-danger)' }}
                    onClick={() => updateField((prev) => ({ ...prev, education: prev.education.filter((_, i) => i !== idx) }))}
                  >
                    <Trash2 size={14} /> Remove
                  </Button>
                </div>
                <div className="form-grid-2">
                  <input className="form-input" placeholder="Institution / University" value={edu.institution || ''} onChange={(e) => updateField((prev) => { const list = [...prev.education]; list[idx] = { ...list[idx], institution: e.target.value }; return { ...prev, education: list }; })} />
                  <input className="form-input" placeholder="Degree (e.g. B.Tech, B.Sc)" value={edu.degree || ''} onChange={(e) => updateField((prev) => { const list = [...prev.education]; list[idx] = { ...list[idx], degree: e.target.value }; return { ...prev, education: list }; })} />
                  <input className="form-input" placeholder="Field of Study" value={edu.fieldOfStudy || ''} onChange={(e) => updateField((prev) => { const list = [...prev.education]; list[idx] = { ...list[idx], fieldOfStudy: e.target.value }; return { ...prev, education: list }; })} />
                  <input className="form-input" placeholder="GPA / Percentage (optional)" value={edu.gpa || ''} onChange={(e) => updateField((prev) => { const list = [...prev.education]; list[idx] = { ...list[idx], gpa: e.target.value }; return { ...prev, education: list }; })} />
                  <input className="form-input" placeholder="Start (e.g. 2021)" value={edu.startDate || ''} onChange={(e) => updateField((prev) => { const list = [...prev.education]; list[idx] = { ...list[idx], startDate: e.target.value }; return { ...prev, education: list }; })} />
                  <input className="form-input" placeholder="End (e.g. 2025 or Present)" value={edu.endDate || ''} onChange={(e) => updateField((prev) => { const list = [...prev.education]; list[idx] = { ...list[idx], endDate: e.target.value }; return { ...prev, education: list }; })} />
                </div>
              </div>
            ))}
            <Button
              variant="secondary"
              onClick={() =>
                updateField((prev) => ({
                  ...prev,
                  education: [...(prev.education || []), { institution: '', degree: '', fieldOfStudy: '', location: '', startDate: '', endDate: '', gpa: '', highlights: [] }],
                }))
              }
            >
              <Plus size={15} /> Add Education
            </Button>
          </div>
        );

      case 'skills':
        return (
          <div className="flex-col gap-4">
            <p className="form-hint">Group skills by category and separate items with commas (e.g., JavaScript, React, Node.js).</p>
            {(resume.skills || []).map((group, idx) => (
              <div key={idx} style={{ padding: 14, border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', background: 'var(--color-bg)' }}>
                <div className="flex justify-between items-center gap-2" style={{ marginBottom: 10 }}>
                  <input
                    className="form-input"
                    placeholder="Category (e.g. Languages, Frameworks)"
                    value={group.category || ''}
                    onChange={(e) => updateField((prev) => { const list = [...prev.skills]; list[idx] = { ...list[idx], category: e.target.value }; return { ...prev, skills: list }; })}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    style={{ color: 'var(--color-danger)' }}
                    onClick={() => updateField((prev) => ({ ...prev, skills: prev.skills.filter((_, i) => i !== idx) }))}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
                <input
                  className="form-input"
                  placeholder="Comma-separated skills: React, Node.js, MongoDB, Git"
                  value={(group.items || []).join(', ')}
                  onChange={(e) =>
                    updateField((prev) => {
                      const list = [...prev.skills];
                      list[idx] = {
                        ...list[idx],
                        items: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      };
                      return { ...prev, skills: list };
                    })
                  }
                />
              </div>
            ))}
            <Button
              variant="secondary"
              onClick={() => updateField((prev) => ({ ...prev, skills: [...(prev.skills || []), { category: '', items: [] }] }))}
            >
              <Plus size={15} /> Add Skill Group
            </Button>
          </div>
        );

      case 'experience':
        return (
          <div className="flex-col gap-4">
            {(resume.experience || []).map((exp, idx) => (
              <div key={idx} style={{ padding: 14, border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', background: 'var(--color-bg)' }}>
                <div className="flex justify-between items-center" style={{ marginBottom: 10 }}>
                  <span className="text-xs font-semibold text-muted">Experience #{idx + 1}</span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        openQuickImprove((exp.bullets || []).join('\n'), 'experience', (improved) =>
                          updateField((prev) => {
                            const list = [...prev.experience];
                            list[idx] = { ...list[idx], bullets: improved.split('\n').map((l) => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean) };
                            return { ...prev, experience: list };
                          })
                        )
                      }
                    >
                      <Sparkles size={13} /> Improve Bullets
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      style={{ color: 'var(--color-danger)' }}
                      onClick={() => updateField((prev) => ({ ...prev, experience: prev.experience.filter((_, i) => i !== idx) }))}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
                <div className="form-grid-2" style={{ marginBottom: 10 }}>
                  <input className="form-input" placeholder="Job Title / Position" value={exp.position || ''} onChange={(e) => updateField((prev) => { const list = [...prev.experience]; list[idx] = { ...list[idx], position: e.target.value }; return { ...prev, experience: list }; })} />
                  <input className="form-input" placeholder="Company" value={exp.company || ''} onChange={(e) => updateField((prev) => { const list = [...prev.experience]; list[idx] = { ...list[idx], company: e.target.value }; return { ...prev, experience: list }; })} />
                  <input className="form-input" placeholder="Location" value={exp.location || ''} onChange={(e) => updateField((prev) => { const list = [...prev.experience]; list[idx] = { ...list[idx], location: e.target.value }; return { ...prev, experience: list }; })} />
                  <div className="flex gap-2">
                    <input className="form-input" placeholder="Start" value={exp.startDate || ''} onChange={(e) => updateField((prev) => { const list = [...prev.experience]; list[idx] = { ...list[idx], startDate: e.target.value }; return { ...prev, experience: list }; })} />
                    <input className="form-input" placeholder="End" disabled={exp.current} value={exp.current ? 'Present' : (exp.endDate || '')} onChange={(e) => updateField((prev) => { const list = [...prev.experience]; list[idx] = { ...list[idx], endDate: e.target.value }; return { ...prev, experience: list }; })} />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-secondary" style={{ marginBottom: 8 }}>
                  <input type="checkbox" checked={Boolean(exp.current)} onChange={(e) => updateField((prev) => { const list = [...prev.experience]; list[idx] = { ...list[idx], current: e.target.checked }; return { ...prev, experience: list }; })} />
                  Currently working here
                </label>
                <div className="form-field">
                  <label className="form-label text-xs">Bullet points (one per line)</label>
                  <textarea
                    className="form-textarea"
                    rows={4}
                    placeholder={'Built REST API endpoints using Express.js and MongoDB\nReduced page load time by 25% via code splitting'}
                    value={(exp.bullets || []).join('\n')}
                    onChange={(e) =>
                      updateField((prev) => {
                        const list = [...prev.experience];
                        list[idx] = { ...list[idx], bullets: e.target.value.split('\n') };
                        return { ...prev, experience: list };
                      })
                    }
                  />
                </div>
              </div>
            ))}
            <Button
              variant="secondary"
              onClick={() =>
                updateField((prev) => ({
                  ...prev,
                  experience: [...(prev.experience || []), { company: '', position: '', location: '', startDate: '', endDate: '', current: false, bullets: [] }],
                }))
              }
            >
              <Plus size={15} /> Add Work Experience
            </Button>
          </div>
        );

      case 'projects':
        return (
          <div className="flex-col gap-4">
            {(resume.projects || []).map((proj, idx) => (
              <div key={idx} style={{ padding: 14, border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', background: 'var(--color-bg)' }}>
                <div className="flex justify-between items-center" style={{ marginBottom: 10 }}>
                  <span className="text-xs font-semibold text-muted">Project #{idx + 1}</span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        openQuickImprove((proj.bullets || []).join('\n'), 'project', (improved) =>
                          updateField((prev) => {
                            const list = [...prev.projects];
                            list[idx] = { ...list[idx], bullets: improved.split('\n').map((l) => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean) };
                            return { ...prev, projects: list };
                          })
                        )
                      }
                    >
                      <Sparkles size={13} /> Improve
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      style={{ color: 'var(--color-danger)' }}
                      onClick={() => updateField((prev) => ({ ...prev, projects: prev.projects.filter((_, i) => i !== idx) }))}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
                <div className="form-grid-2" style={{ marginBottom: 10 }}>
                  <input className="form-input" placeholder="Project Name" value={proj.name || ''} onChange={(e) => updateField((prev) => { const list = [...prev.projects]; list[idx] = { ...list[idx], name: e.target.value }; return { ...prev, projects: list }; })} />
                  <input className="form-input" placeholder="Role (e.g. Sole Developer)" value={proj.role || ''} onChange={(e) => updateField((prev) => { const list = [...prev.projects]; list[idx] = { ...list[idx], role: e.target.value }; return { ...prev, projects: list }; })} />
                  <input className="form-input" placeholder="Technologies (comma-separated)" value={(proj.technologies || []).join(', ')} onChange={(e) => updateField((prev) => { const list = [...prev.projects]; list[idx] = { ...list[idx], technologies: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) }; return { ...prev, projects: list }; })} />
                  <input className="form-input" placeholder="Live Demo or GitHub URL" value={proj.link || ''} onChange={(e) => updateField((prev) => { const list = [...prev.projects]; list[idx] = { ...list[idx], link: e.target.value }; return { ...prev, projects: list }; })} />
                </div>
                <textarea
                  className="form-textarea"
                  rows={3}
                  placeholder="Describe what you built and its outcome (one bullet per line)."
                  value={(proj.bullets || []).join('\n')}
                  onChange={(e) => updateField((prev) => { const list = [...prev.projects]; list[idx] = { ...list[idx], bullets: e.target.value.split('\n') }; return { ...prev, projects: list }; })}
                />
              </div>
            ))}
            <Button
              variant="secondary"
              onClick={() =>
                updateField((prev) => ({
                  ...prev,
                  projects: [...(prev.projects || []), { name: '', role: '', technologies: [], link: '', github: '', startDate: '', endDate: '', bullets: [] }],
                }))
              }
            >
              <Plus size={15} /> Add Project
            </Button>
          </div>
        );

      case 'certifications':
        return (
          <div className="flex-col gap-3">
            {(resume.certifications || []).map((cert, idx) => (
              <div key={idx} className="form-grid-2" style={{ padding: 12, border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', background: 'var(--color-bg)', alignItems: 'center' }}>
                <input className="form-input" placeholder="Certification Name" value={cert.name || ''} onChange={(e) => updateField((prev) => { const list = [...prev.certifications]; list[idx] = { ...list[idx], name: e.target.value }; return { ...prev, certifications: list }; })} />
                <div className="flex gap-2">
                  <input className="form-input" placeholder="Issuer" value={cert.issuer || ''} onChange={(e) => updateField((prev) => { const list = [...prev.certifications]; list[idx] = { ...list[idx], issuer: e.target.value }; return { ...prev, certifications: list }; })} />
                  <input className="form-input" placeholder="Date" style={{ maxWidth: 110 }} value={cert.date || ''} onChange={(e) => updateField((prev) => { const list = [...prev.certifications]; list[idx] = { ...list[idx], date: e.target.value }; return { ...prev, certifications: list }; })} />
                  <Button variant="ghost" size="sm" style={{ color: 'var(--color-danger)' }} onClick={() => updateField((prev) => ({ ...prev, certifications: prev.certifications.filter((_, i) => i !== idx) }))}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            ))}
            <Button variant="secondary" onClick={() => updateField((prev) => ({ ...prev, certifications: [...(prev.certifications || []), { name: '', issuer: '', date: '', credentialId: '', link: '' }] }))}>
              <Plus size={15} /> Add Certification
            </Button>
          </div>
        );

      case 'achievements':
        return (
          <div className="flex-col gap-3">
            <label className="form-label">Achievements (one per line)</label>
            <textarea
              className="form-textarea"
              rows={5}
              placeholder={'Finalist at Smart India Hackathon 2024\nSolved 400+ algorithmic problems across competitive platforms'}
              value={(resume.achievements || []).join('\n')}
              onChange={(e) => updateField({ achievements: e.target.value.split('\n') })}
            />
          </div>
        );

      case 'languages':
        return (
          <div className="flex-col gap-3">
            {(resume.languages || []).map((lang, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <input className="form-input" placeholder="Language (e.g. English)" value={lang.name || ''} onChange={(e) => updateField((prev) => { const list = [...prev.languages]; list[idx] = { ...list[idx], name: e.target.value }; return { ...prev, languages: list }; })} />
                <select className="form-select" style={{ maxWidth: 180 }} value={lang.proficiency || 'Professional'} onChange={(e) => updateField((prev) => { const list = [...prev.languages]; list[idx] = { ...list[idx], proficiency: e.target.value }; return { ...prev, languages: list }; })}>
                  <option value="Native">Native</option>
                  <option value="Fluent">Fluent</option>
                  <option value="Professional">Professional</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Basic">Basic</option>
                </select>
                <Button variant="ghost" size="sm" style={{ color: 'var(--color-danger)' }} onClick={() => updateField((prev) => ({ ...prev, languages: prev.languages.filter((_, i) => i !== idx) }))}>
                  <Trash2 size={14} />
                </Button>
              </div>
            ))}
            <Button variant="secondary" onClick={() => updateField((prev) => ({ ...prev, languages: [...(prev.languages || []), { name: '', proficiency: 'Professional' }] }))}>
              <Plus size={15} /> Add Language
            </Button>
          </div>
        );

      case 'design':
        return (
          <div className="flex-col gap-5">
            <div>
              <h3 className="text-sm font-semibold" style={{ marginBottom: 10 }}>Choose Resume Template</h3>
              <div className="form-grid-2">
                {RESUME_TEMPLATES.map((tpl) => {
                  const selected = resume.selectedTemplate === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => updateField({ selectedTemplate: tpl.id })}
                      style={{
                        textAlign: 'left',
                        padding: 14,
                        borderRadius: 'var(--radius-md)',
                        border: selected ? '2px solid var(--color-accent)' : '1px solid var(--color-border)',
                        background: selected ? 'var(--color-accent-soft)' : 'var(--color-surface)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 5,
                      }}
                    >
                      <div className="flex justify-between items-center gap-2">
                        <span className="font-semibold text-sm" style={{ color: 'var(--color-text-strong)' }}>{tpl.name}</span>
                        <Badge variant={selected ? 'accent' : 'neutral'}>{tpl.badge}</Badge>
                      </div>
                      <span className="text-xs text-muted">{tpl.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold" style={{ marginBottom: 10 }}>Reorder Resume Sections</h3>
              <div className="flex-col gap-2">
                {(resume.sectionOrder || DEFAULT_SECTION_ORDER).map((key, idx, arr) => (
                  <div
                    key={key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--color-bg)',
                    }}
                  >
                    <span className="text-sm font-medium">{SECTION_META[key]?.label || key}</span>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" disabled={idx === 0} aria-label={`Move ${key} up`} onClick={() => moveSectionOrder(idx, -1)}>
                        <ArrowUp size={14} />
                      </Button>
                      <Button variant="ghost" size="sm" disabled={idx === arr.length - 1} aria-label={`Move ${key} down`} onClick={() => moveSectionOrder(idx, 1)}>
                        <ArrowDown size={14} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div>
      {/* Builder Header */}
      <div className="page-header" style={{ marginBottom: 18 }}>
        <div className="flex-col gap-2" style={{ flex: '1 1 280px' }}>
          <button
            type="button"
            onClick={() => navigate('/resumes')}
            className="flex items-center gap-1 text-xs font-semibold text-muted"
            style={{ border: 'none', background: 'transparent', padding: 0, width: 'fit-content' }}
          >
            <ChevronLeft size={14} /> Back to My Resumes
          </button>
          <div className="flex items-center gap-3 flex-wrap">
            <input
              aria-label="Resume title"
              className="form-input"
              style={{ fontSize: 18, fontWeight: 700, padding: '6px 10px', maxWidth: 340 }}
              value={resume.title}
              onChange={(e) => updateField({ title: e.target.value })}
              placeholder="Resume Title"
            />
            <input
              aria-label="Target role"
              className="form-input"
              style={{ maxWidth: 220, padding: '8px 10px' }}
              value={resume.targetRole || ''}
              onChange={(e) => updateField({ targetRole: e.target.value })}
              placeholder="Target Role (optional)"
            />
            {dirty ? <Badge variant="warning">Unsaved changes</Badge> : isEditing ? <Badge variant="success">Saved</Badge> : null}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <input ref={fileInputRef} type="file" accept=".pdf,application/pdf" style={{ display: 'none' }} onChange={handlePdfUpload} />
          <Button variant="secondary" size="sm" loading={uploading} onClick={() => fileInputRef.current?.click()}>
            <FileUp size={15} /> Import PDF
          </Button>
          {isEditing ? (
            <Button variant="secondary" size="sm" onClick={() => navigate(`/analyzer?resumeId=${id}`)}>
              <ScanSearch size={15} /> Analyze
            </Button>
          ) : null}
          <Button variant="secondary" size="sm" onClick={handleExportPdf}>
            <Download size={15} /> Export PDF
          </Button>
          <Button variant="primary" size="sm" loading={saving} onClick={handleSave}>
            <Save size={15} /> Save
          </Button>
        </div>
      </div>

      {/* Mobile Editor / Preview Toggle */}
      <div className="builder-mobile-toggle gap-2">
        <Button variant={mobileView === 'editor' ? 'primary' : 'secondary'} size="sm" className="w-full" onClick={() => setMobileView('editor')}>
          <Edit3 size={15} /> Editor
        </Button>
        <Button variant={mobileView === 'preview' ? 'primary' : 'secondary'} size="sm" className="w-full" onClick={() => setMobileView('preview')}>
          <Eye size={15} /> Live Preview
        </Button>
      </div>

      {/* Two-panel desktop workspace */}
      <div className="builder-layout">
        {/* Left: Form Editor */}
        <div className={mobileView === 'preview' ? 'builder-hide-mobile' : ''}>
          <div className="section-tabs" role="tablist" aria-label="Resume sections">
            {EDITOR_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`section-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Card>{renderSectionEditor()}</Card>
        </div>

        {/* Right: Live Preview */}
        <div className={`builder-preview-sticky ${mobileView === 'editor' ? 'builder-hide-mobile' : ''}`}>
          <div className="flex justify-between items-center" style={{ marginBottom: 10 }}>
            <span className="text-xs font-semibold text-muted" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Live Preview
            </span>
            <select
              aria-label="Quick template selector"
              className="form-select"
              style={{ width: 'auto', padding: '5px 10px', fontSize: 12.5 }}
              value={resume.selectedTemplate}
              onChange={(e) => updateField({ selectedTemplate: e.target.value })}
            >
              {RESUME_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <ResumePreview resume={resume} />
        </div>
      </div>

      {/* PDF Import Review Modal */}
      <Modal
        open={Boolean(importPreview)}
        onClose={() => setImportPreview(null)}
        title="Review Extracted Resume Details"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setImportPreview(null)}>Cancel</Button>
            <Button variant="primary" onClick={applyImportedResume}>Apply to Builder</Button>
          </>
        }
      >
        {importPreview ? (
          <div className="flex-col gap-4">
            <div className="alert alert-warning">
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <div className="flex-col gap-1 text-xs">
                <strong>Please verify extracted fields before saving.</strong>
                {(importPreview.warnings || []).map((w, i) => (
                  <span key={i}>• {w}</span>
                ))}
              </div>
            </div>
            <div className="text-sm text-secondary">
              Parsed <strong>{importPreview.fileName}</strong> ({importPreview.pageCount} page{importPreview.pageCount > 1 ? 's' : ''}, {importPreview.wordCount} words) strictly in memory.
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-muted">Detected sections:</span>
              {importPreview.detectedSections?.length ? (
                importPreview.detectedSections.map((s) => <Badge key={s} variant="accent">{s}</Badge>)
              ) : (
                <span className="text-xs text-muted">General text only</span>
              )}
            </div>
            <div>
              <span className="text-xs font-semibold text-muted">Extracted text preview:</span>
              <pre
                style={{
                  marginTop: 6,
                  padding: 12,
                  background: 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  maxHeight: 220,
                  overflowY: 'auto',
                  fontSize: 12,
                  whiteSpace: 'pre-wrap',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                {importPreview.rawText?.slice(0, 2200)}
              </pre>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Quick Inline Assistant Modal */}
      <Modal
        open={Boolean(assistState)}
        onClose={() => setAssistState(null)}
        title="Writing Assistant Suggestion"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAssistState(null)}>Keep Original</Button>
            <Button
              variant="primary"
              disabled={!assistState?.result}
              onClick={() => {
                assistState?.onApply?.(assistState.result.improved);
                setAssistState(null);
                toast.success('Applied improved wording to your resume.');
              }}
            >
              Apply Suggestion
            </Button>
          </>
        }
      >
        {assistLoading ? (
          <LoadingPage label="Refining your text…" />
        ) : assistState?.result ? (
          <div className="flex-col gap-4">
            <div className="two-col-grid">
              <div>
                <span className="text-xs font-semibold text-muted">ORIGINAL</span>
                <div style={{ marginTop: 6, padding: 12, borderRadius: 'var(--radius-sm)', background: 'var(--color-bg)', border: '1px solid var(--color-border)', whiteSpace: 'pre-wrap', fontSize: 13 }}>
                  {assistState.result.original}
                </div>
              </div>
              <div>
                <span className="text-xs font-semibold" style={{ color: 'var(--color-success)' }}>IMPROVED</span>
                <div style={{ marginTop: 6, padding: 12, borderRadius: 'var(--radius-sm)', background: 'var(--color-success-bg)', border: '1px solid var(--color-success-border)', whiteSpace: 'pre-wrap', fontSize: 13 }}>
                  {assistState.result.improved}
                </div>
              </div>
            </div>
            <div>
              <span className="text-xs font-semibold text-muted">CHANGES APPLIED</span>
              <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
                {assistState.result.changes.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
