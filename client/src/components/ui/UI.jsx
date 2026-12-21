import { X } from 'lucide-react';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  const sizeClass = size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : size === 'icon' ? 'btn-icon' : '';
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`btn btn-${variant} ${sizeClass} ${className}`.trim()}
      {...props}
    >
      {loading ? <span className="spinner spinner-sm spinner-light" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function Badge({ children, variant = 'neutral', className = '' }) {
  return <span className={`badge badge-${variant} ${className}`.trim()}>{children}</span>;
}

export function Card({ children, padded = true, hover = false, className = '', ...props }) {
  return (
    <div
      className={`card ${padded ? 'card-padded' : ''} ${hover ? 'card-hover' : ''} ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}

export function Spinner({ size = 'md' }) {
  return <span className={`spinner ${size === 'sm' ? 'spinner-sm' : ''}`} role="status" aria-label="Loading" />;
}

export function LoadingPage({ label = 'Loading…' }) {
  return (
    <div className="state-box" style={{ minHeight: '55vh' }}>
      <Spinner />
      <p className="text-muted text-sm">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="state-box">
      {Icon ? (
        <div className="state-icon">
          <Icon size={22} />
        </div>
      ) : null}
      <h3 className="state-title">{title}</h3>
      {description ? <p className="state-desc">{description}</p> : null}
      {action ? <div style={{ marginTop: 6 }}>{action}</div> : null}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', description, onRetry }) {
  return (
    <div className="state-box">
      <h3 className="state-title" style={{ color: 'var(--color-danger)' }}>
        {title}
      </h3>
      {description ? <p className="state-desc">{description}</p> : null}
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try Again
        </Button>
      ) : null}
    </div>
  );
}

export function Modal({ open, onClose, title, size = 'md', children, footer }) {
  if (!open) return null;
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className={`modal-panel ${size === 'lg' ? 'modal-lg' : ''}`}>
        <div className="modal-header">
          <h3 style={{ fontSize: 16 }}>{title}</h3>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="btn btn-ghost btn-icon"
          >
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-footer">{footer}</div> : null}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title = 'Confirm action',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  loading = false,
  onConfirm,
  onClose,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-secondary" style={{ lineHeight: 1.55 }}>
        {message}
      </p>
    </Modal>
  );
}

export function ProgressBar({ value = 0, color = 'var(--color-accent)', label }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="flex-col gap-1 w-full">
      {label ? (
        <div className="flex justify-between items-center text-xs">
          <span className="text-secondary font-medium">{label}</span>
          <span className="font-semibold" style={{ color: 'var(--color-text-strong)' }}>
            {clamped}%
          </span>
        </div>
      ) : null}
      <div className="progress-track" role="progressbar" aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-fill" style={{ width: `${clamped}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

export function ScoreRing({ score = 0, size = 128, strokeWidth = 10, label = 'Compatibility' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const color =
    clamped >= 75
      ? '#047857'
      : clamped >= 55
        ? '#2563eb'
        : clamped >= 35
          ? '#b45309'
          : '#b91c1c';

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={{ fontSize: size * 0.26, fontWeight: 800, color: 'var(--color-text-strong)', lineHeight: 1 }}>
          {clamped}
        </span>
        <span style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--color-text-muted)', marginTop: 3 }}>
          {label}
        </span>
      </div>
    </div>
  );
}
