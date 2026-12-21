import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ScanSearch,
  FileUp,
  FileText,
  Info,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { analysisApi, resumeApi, uploadApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, LoadingPage } from '../components/ui/UI';

export function AnalyzerPage() {
  const [searchParams] = useSearchParams();
  const initialResumeId = searchParams.get('resumeId') || '';
  const navigate = useNavigate();
  const toast = useToast();
  const fileRef = useRef(null);

  const [sourceMode, setSourceMode] = useState(initialResumeId ? 'resume' : 'resume'); // 'resume' | 'pdf' | 'text'
  const [resumes, setResumes] = useState([]);
  const [loadingResumes, setLoadingResumes] = useState(true);
  const [selectedResumeId, setSelectedResumeId] = useState(initialResumeId);

  const [uploadedPdf, setUploadedPdf] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [pastedText, setPastedText] = useState('');
  const [pastedTitle, setPastedTitle] = useState('');

  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await resumeApi.list({ limit: 50 });
        const list = res.data.resumes || [];
        setResumes(list);
        if (!initialResumeId && list.length > 0) {
          setSelectedResumeId(list[0]._id);
        } else if (list.length === 0) {
          setSourceMode('pdf');
        }
      } catch {
        setSourceMode('text');
      } finally {
        setLoadingResumes(false);
      }
    };
    load();
  }, [initialResumeId]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please upload a valid .pdf file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File exceeds the 5MB upload limit.');
      return;
    }

    setUploading(true);
    setError('');
    try {
      const res = await uploadApi.parseResumePdf(file);
      setUploadedPdf(res.data);
      toast.success(`Extracted ${res.data.wordCount} words from ${res.data.fileName}.`);
    } catch (err) {
      setError(err.message || 'Could not parse uploaded PDF.');
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setError('');

    if (jobDescription.trim().length < 30) {
      setError('Please paste a job description of at least 30 characters.');
      return;
    }

    const payload = {
      jobTitle: jobTitle.trim() || 'Target Role',
      jobDescription: jobDescription.trim(),
    };

    if (sourceMode === 'resume') {
      if (!selectedResumeId) {
        setError('Please select a saved resume, or switch to PDF Upload / Paste Text.');
        return;
      }
      payload.resumeId = selectedResumeId;
      payload.sourceType = 'resume';
    } else if (sourceMode === 'pdf') {
      if (!uploadedPdf?.rawText) {
        setError('Please upload a PDF resume first.');
        return;
      }
      payload.resumeText = uploadedPdf.rawText;
      payload.resumeData = uploadedPdf.extractedResume;
      payload.resumeTitle = uploadedPdf.fileName || 'Uploaded PDF Resume';
      payload.sourceType = 'pdf';
    } else {
      if (pastedText.trim().length < 20) {
        setError('Please paste at least 20 characters of your resume text.');
        return;
      }
      payload.resumeText = pastedText.trim();
      payload.resumeTitle = pastedTitle.trim() || 'Pasted Resume';
      payload.sourceType = 'text';
    }

    setAnalyzing(true);
    try {
      const res = await analysisApi.create(payload);
      toast.success('ATS compatibility analysis complete!');
      navigate(`/analyses/${res.data.analysis._id}`);
    } catch (err) {
      setError(err.message || 'Analysis failed. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  if (loadingResumes) return <LoadingPage label="Preparing ATS analyzer…" />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">ATS Resume Analyzer</h1>
          <p className="page-subtitle">
            Evaluate how well your resume aligns with a specific job description using transparent NLP scoring.
          </p>
        </div>
      </div>

      <div className="alert alert-info" style={{ marginBottom: 20 }}>
        <Info size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <span className="text-xs">
          <strong>Scoring Methodology:</strong> Keyword relevance (35%) + Technical skill matching (30%) + TF-IDF Cosine similarity (20%) + Completeness (10%) + Formatting & readability (5%). Scores represent an internal compatibility estimate and do not predict employer ATS decisions.
        </span>
      </div>

      {error ? <div className="alert alert-danger" style={{ marginBottom: 16 }}>{error}</div> : null}

      <form onSubmit={handleAnalyze} className="two-col-grid">
        {/* Left: Resume Source */}
        <Card style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 className="card-title">1. Select Resume Source</h2>

          <div className="flex gap-2 flex-wrap">
            {[
              { id: 'resume', label: 'Saved Resume', icon: FileText },
              { id: 'pdf', label: 'Upload PDF', icon: FileUp },
              { id: 'text', label: 'Paste Text', icon: ScanSearch },
            ].map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                variant={sourceMode === id ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setSourceMode(id)}
              >
                <Icon size={14} /> {label}
              </Button>
            ))}
          </div>

          {sourceMode === 'resume' ? (
            resumes.length === 0 ? (
              <div className="alert alert-warning text-xs">
                <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                <span>You haven’t saved a resume yet. Upload a PDF, paste text, or create one in the Resume Builder.</span>
              </div>
            ) : (
              <div className="form-field">
                <label htmlFor="select-resume" className="form-label">Choose a saved resume</label>
                <select
                  id="select-resume"
                  className="form-select"
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                >
                  {resumes.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.title} ({r.completionPercentage}% complete)
                    </option>
                  ))}
                </select>
              </div>
            )
          ) : null}

          {sourceMode === 'pdf' ? (
            <div className="flex-col gap-3">
              <input ref={fileRef} type="file" accept=".pdf,application/pdf" style={{ display: 'none' }} onChange={handleFileChange} />
              <div
                style={{
                  border: '2px dashed var(--color-border-strong)',
                  borderRadius: 'var(--radius-md)',
                  padding: '28px 20px',
                  textAlign: 'center',
                  background: 'var(--color-bg)',
                }}
              >
                <FileUp size={26} color="var(--color-accent)" style={{ margin: '0 auto 10px' }} />
                <p className="font-semibold text-sm">Upload an existing PDF resume</p>
                <p className="text-xs text-muted" style={{ margin: '4px 0 14px' }}>
                  Max 5MB. Parsed strictly in memory — never stored on server disk.
                </p>
                <Button variant="secondary" size="sm" loading={uploading} onClick={() => fileRef.current?.click()}>
                  Select PDF File
                </Button>
              </div>

              {uploadedPdf ? (
                <div className="alert alert-success text-xs" style={{ flexDirection: 'column', gap: 6 }}>
                  <span className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 size={15} /> Ready: {uploadedPdf.fileName} ({uploadedPdf.wordCount} words, {uploadedPdf.pageCount} page{uploadedPdf.pageCount > 1 ? 's' : ''})
                  </span>
                  {uploadedPdf.detectedSections?.length > 0 ? (
                    <div className="flex gap-1 flex-wrap">
                      {uploadedPdf.detectedSections.map((s) => <Badge key={s} variant="neutral">{s}</Badge>)}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {sourceMode === 'text' ? (
            <div className="flex-col gap-3">
              <div className="form-field">
                <label htmlFor="pasted-title" className="form-label">Label (optional)</label>
                <input
                  id="pasted-title"
                  className="form-input"
                  placeholder="e.g. Backend Resume Draft"
                  value={pastedTitle}
                  onChange={(e) => setPastedTitle(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="pasted-text" className="form-label">Resume text</label>
                <textarea
                  id="pasted-text"
                  className="form-textarea"
                  rows={10}
                  placeholder="Paste your full resume text here…"
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                />
              </div>
            </div>
          ) : null}
        </Card>

        {/* Right: Target Job Description */}
        <Card style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 className="card-title">2. Target Job Description</h2>

          <div className="form-field">
            <label htmlFor="jd-title" className="form-label">Target Job Title</label>
            <input
              id="jd-title"
              className="form-input"
              placeholder="e.g. Junior Full-Stack Developer"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
            />
          </div>

          <div className="form-field" style={{ flex: 1 }}>
            <label htmlFor="jd-body" className="form-label">Paste Job Description</label>
            <textarea
              id="jd-body"
              className="form-textarea"
              rows={11}
              placeholder="Paste the responsibilities, required skills, and qualifications from the job posting…"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              required
            />
            <span className="form-hint">
              {jobDescription.trim().length} characters • Longer descriptions produce more meaningful TF-IDF keyword extraction.
            </span>
          </div>

          <Button type="submit" variant="accent" size="lg" loading={analyzing} className="w-full">
            <ScanSearch size={18} />
            Run Compatibility Analysis
          </Button>
        </Card>
      </form>
    </div>
  );
}
