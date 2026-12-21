import { Link } from 'react-router-dom';

export function BrandLogo({ to = '/', light = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 28 : 32;
  return (
    <Link
      to={to}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        textDecoration: 'none',
      }}
    >
      <span
        style={{
          width: iconSize,
          height: iconSize,
          borderRadius: 8,
          background: light ? '#ffffff' : 'var(--color-navy-900)',
          color: light ? 'var(--color-navy-900)' : '#ffffff',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 800,
          fontSize: size === 'sm' ? 14 : 16,
          letterSpacing: '-0.03em',
          flexShrink: 0,
        }}
      >
        R
      </span>
      <span
        style={{
          fontSize: size === 'sm' ? 16 : 18,
          fontWeight: 800,
          letterSpacing: '-0.03em',
          color: light ? '#ffffff' : 'var(--color-navy-900)',
        }}
      >
        Resu<span style={{ color: light ? '#93c5fd' : 'var(--color-accent)' }}>mate</span>
      </span>
    </Link>
  );
}
