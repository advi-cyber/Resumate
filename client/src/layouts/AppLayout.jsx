import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  FilePlus2,
  ScanSearch,
  History,
  Sparkles,
  UserCircle,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { Button } from '../components/ui/UI';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/resumes', label: 'My Resumes', icon: FileText },
  { to: '/resumes/new', label: 'Resume Builder', icon: FilePlus2 },
  { to: '/analyzer', label: 'ATS Analyzer', icon: ScanSearch },
  { to: '/analyses', label: 'Analysis History', icon: History },
  { to: '/assistant', label: 'Writing Assistant', icon: Sparkles },
  { to: '/profile', label: 'Profile & Settings', icon: UserCircle },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.info('You have been signed out.');
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`app-sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div className="app-sidebar-header">
          <BrandLogo to="/dashboard" size="sm" />
          <button
            type="button"
            className="btn btn-ghost btn-icon mobile-menu-btn"
            aria-label="Close navigation menu"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="app-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/resumes'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `app-nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="app-sidebar-footer">
          <div style={{ padding: '8px 10px', borderRadius: 'var(--radius-sm)', background: 'var(--color-bg)' }}>
            <div className="font-semibold text-sm" style={{ color: 'var(--color-text-strong)' }}>
              {user?.name || 'Account'}
            </div>
            <div className="text-xs text-muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.email}
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout} style={{ justifyContent: 'flex-start' }}>
            <LogOut size={16} />
            Sign Out
          </Button>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="btn btn-ghost btn-icon mobile-menu-btn"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={20} />
            </button>
            <span className="text-xs font-medium text-muted" style={{ display: 'inline-block' }}>
              Your Career. Your Story. Your Best Resume.
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => navigate('/analyzer')}>
              <ScanSearch size={15} />
              Analyze
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/resumes/new')}>
              <FilePlus2 size={15} />
              New Resume
            </Button>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
