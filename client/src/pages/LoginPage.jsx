import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { Button } from '../components/ui/UI';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      toast.success('Welcome back to Resumate!');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-side">
        <BrandLogo to="/" light />
        <div className="flex-col gap-5" style={{ maxWidth: 420 }}>
          <h2 style={{ color: '#fff', fontSize: 32, lineHeight: 1.2 }}>Welcome back to your career workspace.</h2>
          <p style={{ color: '#cbd5e1', lineHeight: 1.65 }}>
            Continue editing your tailored resumes, review ATS compatibility reports, and refine your impact statements.
          </p>
          <div className="flex-col gap-3 text-sm" style={{ color: '#e2e8f0' }}>
            <span className="flex items-center gap-2"><CheckCircle2 size={16} color="#60a5fa" /> Private, user-scoped MongoDB storage</span>
            <span className="flex items-center gap-2"><CheckCircle2 size={16} color="#60a5fa" /> Instant live resume preview & vector PDF export</span>
            <span className="flex items-center gap-2"><CheckCircle2 size={16} color="#60a5fa" /> Deterministic TF-IDF & skill-gap analysis</span>
          </div>
        </div>
        <p className="text-xs" style={{ color: '#94a3b8' }}>Your Career. Your Story. Your Best Resume.</p>
      </div>

      <div className="auth-form-wrap">
        <div className="auth-card card card-padded">
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ fontSize: 22, marginBottom: 6 }}>Sign in to Resumate</h1>
            <p className="text-sm text-muted">Enter your account details to access your dashboard.</p>
          </div>

          {error ? <div className="alert alert-danger" style={{ marginBottom: 16 }}>{error}</div> : null}

          <form onSubmit={handleSubmit} className="flex-col gap-4" noValidate>
            <div className="form-field">
              <label htmlFor="login-email" className="form-label">Email address</label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                className="form-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="login-password" className="form-label">Password</label>
              <div className="input-with-icon">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="form-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="input-action"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full" style={{ marginTop: 4 }}>
              Sign In
            </Button>
          </form>

          <p className="text-sm text-muted" style={{ marginTop: 20, textAlign: 'center' }}>
            New to Resumate?{' '}
            <Link to="/register" style={{ color: 'var(--color-accent)', fontWeight: 600 }}>
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
