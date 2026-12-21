import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck, Save, KeyRound } from 'lucide-react';
import { profileApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, LoadingPage } from '../components/ui/UI';
import { formatDate } from '../utils/resumeDefaults';

export function ProfilePage() {
  const { updateUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ resumeCount: 0, analysisCount: 0 });
  const [accountMeta, setAccountMeta] = useState(null);

  const [name, setName] = useState('');
  const [headline, setHeadline] = useState('');
  const [location, setLocation] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await profileApi.get();
        const u = res.data.user;
        setName(u.name || '');
        setHeadline(u.headline || '');
        setLocation(u.location || '');
        setTargetRole(u.targetRole || '');
        setAccountMeta(u);
        setStats(res.data.stats || { resumeCount: 0, analysisCount: 0 });
      } catch (err) {
        toast.error(err.message || 'Could not load profile.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [toast]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await profileApi.update({
        name: name.trim(),
        headline: headline.trim(),
        location: location.trim(),
        targetRole: targetRole.trim(),
      });
      updateUser(res.data.user);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await profileApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password changed successfully.');
    } catch (err) {
      toast.error(err.message || 'Could not update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (loading) return <LoadingPage label="Loading your profile…" />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile & Settings</h1>
          <p className="page-subtitle">Manage your account details, default resume info, and security.</p>
        </div>
        <Button variant="danger-outline" size="sm" onClick={handleLogout}>
          <LogOut size={15} /> Sign Out
        </Button>
      </div>

      <div className="two-col-grid">
        <Card>
          <div className="card-header">
            <h2 className="card-title">Personal Profile</h2>
            <Badge variant="neutral">Member since {formatDate(accountMeta?.createdAt)}</Badge>
          </div>
          <form onSubmit={handleSaveProfile} className="flex-col gap-4">
            <div className="form-field">
              <label className="form-label">Email address</label>
              <input className="form-input" value={accountMeta?.email || ''} disabled style={{ background: 'var(--color-bg)' }} />
            </div>
            <div className="form-field">
              <label htmlFor="prof-name" className="form-label">Full name</label>
              <input id="prof-name" className="form-input" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="form-field">
              <label htmlFor="prof-headline" className="form-label">Default Headline</label>
              <input id="prof-headline" className="form-input" placeholder="e.g. Computer Science Graduate" value={headline} onChange={(e) => setHeadline(e.target.value)} />
            </div>
            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="prof-role" className="form-label">Target Role</label>
                <input id="prof-role" className="form-input" placeholder="Software Developer" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
              </div>
              <div className="form-field">
                <label htmlFor="prof-loc" className="form-label">Location</label>
                <input id="prof-loc" className="form-input" placeholder="City, Country" value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
            </div>
            <Button type="submit" variant="primary" loading={savingProfile} style={{ alignSelf: 'flex-start' }}>
              <Save size={15} /> Save Profile
            </Button>
          </form>
        </Card>

        <div className="flex-col gap-5">
          <Card>
            <div className="card-header">
              <h2 className="card-title flex items-center gap-2"><KeyRound size={17} /> Change Password</h2>
            </div>
            <form onSubmit={handleChangePassword} className="flex-col gap-4">
              <div className="form-field">
                <label htmlFor="pw-current" className="form-label">Current password</label>
                <input id="pw-current" type="password" className="form-input" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
              </div>
              <div className="form-field">
                <label htmlFor="pw-new" className="form-label">New password</label>
                <input id="pw-new" type="password" className="form-input" placeholder="Min 8 chars, letter & number" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
              </div>
              <div className="form-field">
                <label htmlFor="pw-confirm" className="form-label">Confirm new password</label>
                <input id="pw-confirm" type="password" className="form-input" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
              </div>
              <Button type="submit" variant="secondary" loading={savingPassword} style={{ alignSelf: 'flex-start' }}>
                Update Password
              </Button>
            </form>
          </Card>

          <Card>
            <div className="flex items-center gap-2" style={{ marginBottom: 10 }}>
              <ShieldCheck size={17} color="var(--color-success)" />
              <h3 className="card-title">Privacy & Account Summary</h3>
            </div>
            <div className="flex gap-4 text-sm" style={{ marginBottom: 10 }}>
              <span>Resumes stored: <strong>{stats.resumeCount}</strong></span>
              <span>Analyses saved: <strong>{stats.analysisCount}</strong></span>
            </div>
            <p className="text-xs text-muted" style={{ lineHeight: 1.55 }}>
              All resumes and analyses are scoped strictly to your authenticated account in MongoDB. Uploaded PDF files are parsed in memory and never exposed publicly or saved to server disk.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
