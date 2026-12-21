import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { Button } from '../components/ui/UI';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validateForm = () => {
    if (name.trim().length < 2) return 'Please enter your full name (at least 2 characters).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Please enter a valid email address.';
    if (password.length < 8) return 'Password must be at least 8 characters long.';
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return 'Password must contain at least one letter and one number.';
    }
    if (password !== confirmPassword) return 'Passwords do not match.';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      toast.success('Account created! Welcome to Resumate.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-side">
        <BrandLogo to="/" light />
        <div className="flex-col gap-5" style={{ maxWidth: 420 }}>
          <h2 style={{ color: '#fff', fontSize: 32, lineHeight: 1.2 }}>Build stronger applications with clarity.</h2>
          <p style={{ color: '#cbd5e1', lineHeight: 1.65 }}>
            Create your free Resumate account to craft tailored resumes, analyze job descriptions, and export crisp PDFs.
          </p>
          <div className="flex-col gap-3 text-sm" style={{ color: '#e2e8f0' }}>
            <span className="flex items-center gap-2"><CheckCircle2 size={16} color="#60a5fa" /> Four professional templates included</span>
            <span className="flex items-center gap-2"><CheckCircle2 size={16} color="#60a5fa" /> In-memory PDF resume import & review</span>
            <span className="flex items-center gap-2"><CheckCircle2 size={16} color="#60a5fa" /> Built-in writing assistant with no API fees</span>
          </div>
        </div>
        <p className="text-xs" style={{ color: '#94a3b8' }}>Your Career. Your Story. Your Best Resume.</p>
      </div>

      <div className="auth-form-wrap">
        <div className="auth-card card card-padded">
          <div style={{ marginBottom: 22 }}>
            <h1 style={{ fontSize: 22, marginBottom: 6 }}>Create your account</h1>
            <p className="text-sm text-muted">Start building your best resume in minutes.</p>
          </div>

          {error ? <div className="alert alert-danger" style={{ marginBottom: 16 }}>{error}</div> : null}

          <form onSubmit={handleSubmit} className="flex-col gap-4" noValidate>
            <div className="form-field">
              <label htmlFor="reg-name" className="form-label">Full name</label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                className="form-input"
                placeholder="Alex Morgan"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="reg-email" className="form-label">Email address</label>
              <input
                id="reg-email"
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
              <label htmlFor="reg-password" className="form-label">Password</label>
              <div className="input-with-icon">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className="form-input"
                  placeholder="At least 8 chars with letters & numbers"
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
              <span className="form-hint">Minimum 8 characters, including at least one letter and one number.</span>
            </div>

            <div className="form-field">
              <label htmlFor="reg-confirm" className="form-label">Confirm password</label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className="form-input"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full" style={{ marginTop: 4 }}>
              Create Account
            </Button>
          </form>

          <p className="text-sm text-muted" style={{ marginTop: 20, textAlign: 'center' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--color-accent)', fontWeight: 600 }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
