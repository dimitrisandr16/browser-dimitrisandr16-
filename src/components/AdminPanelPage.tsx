import {useCallback, useEffect, useRef, useState, type FormEvent} from 'react';
import {
  Activity,
  AlertCircle,
  Ban,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Megaphone,
  Plus,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  AdminOverview,
  AdminStatus,
  AnnouncementSeverity,
  BrowserPolicy,
  BrowserProfile,
  SearchEngineId,
} from '../types/browser';
import {formatRelativeTime, isProtectedAdminIdentifier, normalizeAccountIdentifier} from '../lib/browserUtils';
import {ProfileAvatar} from './ProfileAvatar';

interface AdminPanelPageProps {
  adminToken: string | null;
  activeProfile: BrowserProfile;
  profiles: BrowserProfile[];
  tabsCount: number;
  bookmarksCount: number;
  historyCount: number;
  downloadsCount: number;
  onTokenChange: (token: string | null) => void;
  onPolicyUpdated: (policy: BrowserPolicy) => void;
  onRemoveProfile: (id: string) => void;
  onExportSnapshot: () => void;
}

type AdminSection = 'overview' | 'bans' | 'announcements' | 'policies' | 'accounts' | 'audit' | 'security';

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function AdminPanelPage({
  adminToken,
  activeProfile,
  profiles,
  tabsCount,
  bookmarksCount,
  historyCount,
  downloadsCount,
  onTokenChange,
  onPolicyUpdated,
  onRemoveProfile,
  onExportSnapshot,
}: AdminPanelPageProps) {
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [section, setSection] = useState<AdminSection>('overview');

  // Auth forms
  const [username, setUsername] = useState('dimitrisandr16');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Policy draft
  const [policyDraft, setPolicyDraft] = useState<BrowserPolicy | null>(null);
  const [newDomain, setNewDomain] = useState('');
  const [savingPolicy, setSavingPolicy] = useState(false);

  // Ban form
  const [banIdentifier, setBanIdentifier] = useState('');
  const [banReason, setBanReason] = useState('');
  const [submittingBan, setSubmittingBan] = useState(false);

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annSeverity, setAnnSeverity] = useState<AnnouncementSeverity>('info');
  const [submittingAnn, setSubmittingAnn] = useState(false);

  // Change password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [nextPasswordConfirm, setNextPasswordConfirm] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const onPolicyUpdatedRef = useRef(onPolicyUpdated);
  const onTokenChangeRef = useRef(onTokenChange);
  useEffect(() => {
    onPolicyUpdatedRef.current = onPolicyUpdated;
    onTokenChangeRef.current = onTokenChange;
  }, [onPolicyUpdated, onTokenChange]);

  const loadStatusAndOverview = useCallback(
    async (tokenOverride?: string | null) => {
      const token = tokenOverride !== undefined ? tokenOverride : adminToken;
      setError('');
      try {
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;

        const stRes = await fetch('/api/admin/status', {headers});
        if (!stRes.ok) throw new Error('Unable to reach admin service.');
        const stData = (await stRes.json()) as AdminStatus;
        setStatus(stData);

        if (stData.authenticated && token) {
          const ovRes = await fetch('/api/admin/overview', {
            headers: {Authorization: `Bearer ${token}`},
          });
          if (ovRes.status === 401) {
            onTokenChangeRef.current(null);
            setOverview(null);
            setStatus({...stData, authenticated: false, username: null, expiresAt: null});
          } else if (ovRes.ok) {
            const ovData = (await ovRes.json()) as AdminOverview;
            setOverview(ovData);
            setPolicyDraft(ovData.policy);
            onPolicyUpdatedRef.current(ovData.policy);
          }
        } else {
          if (token && !stData.authenticated) {
            onTokenChangeRef.current(null);
          }
          setOverview(null);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load admin status.');
      } finally {
        setLoading(false);
      }
    },
    [adminToken],
  );

  useEffect(() => {
    loadStatusAndOverview();
  }, [loadStatusAndOverview]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? '' : curr));
    }, 3500);
  };

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({username: 'dimitrisandr16', password}),
      });
      const data = (await res.json()) as {token?: string; error?: string};
      if (!res.ok || !data.token) {
        setError(data.error || 'Could not complete admin setup.');
        return;
      }
      setPassword('');
      setConfirmPassword('');
      onTokenChange(data.token);
      showNotice('Admin password configured for dimitrisandr16.');
      await loadStatusAndOverview(data.token);
    } catch {
      setError('Could not reach server for admin setup.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({username, password}),
      });
      const data = (await res.json()) as {token?: string; error?: string; needsSetup?: boolean};
      if (!res.ok || !data.token) {
        setError(data.error || 'Sign-in failed.');
        if (data.needsSetup) {
          await loadStatusAndOverview(null);
        }
        return;
      }
      setPassword('');
      onTokenChange(data.token);
      await loadStatusAndOverview(data.token);
    } catch {
      setError('Could not reach server to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (adminToken) {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: {Authorization: `Bearer ${adminToken}`},
        });
      }
    } finally {
      onTokenChange(null);
      setOverview(null);
      setPolicyDraft(null);
      await loadStatusAndOverview(null);
    }
  };

  const handleLogoutAll = async () => {
    if (!adminToken) return;
    setError('');
    try {
      const res = await fetch('/api/admin/logout-all', {
        method: 'POST',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      if (!res.ok) {
        const d = (await res.json()) as {error?: string};
        setError(d.error || 'Unable to revoke sessions.');
        return;
      }
      onTokenChange(null);
      setOverview(null);
      setPolicyDraft(null);
      await loadStatusAndOverview(null);
    } catch {
      setError('Unable to reach server.');
    }
  };

  const savePolicy = async (next: BrowserPolicy) => {
    if (!adminToken) return;
    setSavingPolicy(true);
    setError('');
    try {
      const res = await fetch('/api/admin/policy', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(next),
      });
      const data = (await res.json()) as BrowserPolicy & {error?: string};
      if (!res.ok) {
        setError(data.error || 'Could not update policy.');
        return;
      }
      setPolicyDraft(data);
      onPolicyUpdated(data);
      showNotice('Browser policy saved.');
      await loadStatusAndOverview(adminToken);
    } catch {
      setError('Could not save policy.');
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleAddDomain = async (e: FormEvent) => {
    e.preventDefault();
    if (!policyDraft) return;
    const cleaned = newDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .split('/')[0]
      .replace(/^www\./, '');
    if (!cleaned) return;
    const nextDomains = Array.from(new Set([...policyDraft.blockedDomains, cleaned]));
    const updated = {...policyDraft, blockedDomains: nextDomains};
    setNewDomain('');
    await savePolicy(updated);
  };

  const handleRemoveDomain = async (domain: string) => {
    if (!policyDraft) return;
    const updated = {
      ...policyDraft,
      blockedDomains: policyDraft.blockedDomains.filter((d) => d !== domain),
    };
    await savePolicy(updated);
  };

  const handleBanAccount = async (identifier: string, reason: string) => {
    if (!adminToken || !identifier.trim()) return;
    if (isProtectedAdminIdentifier(identifier)) {
      setError('dimitrisandr16 (dimitris.andritsos16@hotmail.com) is protected and cannot be banned.');
      return;
    }
    setSubmittingBan(true);
    setError('');
    try {
      const res = await fetch('/api/admin/bans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({identifier: identifier.trim(), reason: reason.trim()}),
      });
      const data = (await res.json()) as BrowserPolicy & {error?: string};
      if (!res.ok) {
        setError(data.error || 'Could not ban account.');
        return;
      }
      setBanIdentifier('');
      setBanReason('');
      setPolicyDraft(data);
      onPolicyUpdatedRef.current(data);
      showNotice(`Banned ${identifier.trim()}.`);
      await loadStatusAndOverview(adminToken);
    } catch {
      setError('Could not reach server to ban account.');
    } finally {
      setSubmittingBan(false);
    }
  };

  const handleUnbanAccount = async (banId: string, label: string) => {
    if (!adminToken) return;
    setError('');
    try {
      const res = await fetch(`/api/admin/bans/${encodeURIComponent(banId)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      const data = (await res.json()) as BrowserPolicy & {error?: string};
      if (!res.ok) {
        setError(data.error || 'Could not unban account.');
        return;
      }
      setPolicyDraft(data);
      onPolicyUpdatedRef.current(data);
      showNotice(`Unbanned ${label}.`);
      await loadStatusAndOverview(adminToken);
    } catch {
      setError('Could not reach server to unban account.');
    }
  };

  const handlePublishAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken || !annMessage.trim()) return;
    setSubmittingAnn(true);
    setError('');
    try {
      const res = await fetch('/api/admin/announcements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: annTitle.trim(),
          message: annMessage.trim(),
          severity: annSeverity,
        }),
      });
      const data = (await res.json()) as BrowserPolicy & {error?: string};
      if (!res.ok) {
        setError(data.error || 'Could not publish announcement.');
        return;
      }
      setAnnTitle('');
      setAnnMessage('');
      setAnnSeverity('info');
      setPolicyDraft(data);
      onPolicyUpdatedRef.current(data);
      showNotice('Announcement published to browser.');
      await loadStatusAndOverview(adminToken);
    } catch {
      setError('Could not reach server to publish announcement.');
    } finally {
      setSubmittingAnn(false);
    }
  };

  const handleToggleAnnouncement = async (id: string, active: boolean) => {
    if (!adminToken) return;
    setError('');
    try {
      const res = await fetch(`/api/admin/announcements/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({active}),
      });
      const data = (await res.json()) as BrowserPolicy & {error?: string};
      if (!res.ok) {
        setError(data.error || 'Could not update announcement.');
        return;
      }
      setPolicyDraft(data);
      onPolicyUpdatedRef.current(data);
      await loadStatusAndOverview(adminToken);
    } catch {
      setError('Could not update announcement.');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!adminToken) return;
    setError('');
    try {
      const res = await fetch(`/api/admin/announcements/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      const data = (await res.json()) as BrowserPolicy & {error?: string};
      if (!res.ok) {
        setError(data.error || 'Could not delete announcement.');
        return;
      }
      setPolicyDraft(data);
      onPolicyUpdatedRef.current(data);
      showNotice('Announcement removed.');
      await loadStatusAndOverview(adminToken);
    } catch {
      setError('Could not delete announcement.');
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setError('');
    if (nextPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (nextPassword !== nextPasswordConfirm) {
      setError('New passwords do not match.');
      return;
    }
    setChangingPassword(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({currentPassword, newPassword: nextPassword}),
      });
      const data = (await res.json()) as {error?: string};
      if (!res.ok) {
        setError(data.error || 'Could not update password.');
        return;
      }
      setCurrentPassword('');
      setNextPassword('');
      setNextPasswordConfirm('');
      showNotice('Admin password updated and other sessions revoked.');
      await loadStatusAndOverview(adminToken);
    } catch {
      setError('Could not update password.');
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-white dark:bg-[#12141A]">
        <div className="flex items-center gap-2.5 text-[13.5px] text-slate-500 dark:text-slate-400">
          <span className="w-4 h-4 rounded-full border-2 border-slate-300 border-t-[var(--browser-accent)] animate-spin" />
          Checking administrator access…
        </div>
      </div>
    );
  }

  // Unauthenticated gate (Setup or Sign-In)
  if (!overview) {
    const needsSetup = Boolean(status?.needsSetup);
    const isOtherProfile =
      activeProfile.name.trim().toLowerCase() !== 'dimitrisandr16' &&
      activeProfile.email.trim().toLowerCase() !== 'dimitris.andritsos16@hotmail.com';

    return (
      <div className="w-full h-full overflow-y-auto bg-[#F5F7FA] dark:bg-[#0F1116] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-[#272C38] shadow-sm p-7">
          <div className="flex items-center gap-3 mb-5">
            <span className="w-10 h-10 rounded-xl accent-soft flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 accent-text" />
            </span>
            <div>
              <h1 className="font-display text-[20px] font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                {needsSetup ? 'Set up Admin Panel' : 'Admin Sign-in'}
              </h1>
              <p className="text-[12.5px] text-slate-500 dark:text-slate-400">
                Restricted strictly to <span className="font-mono font-medium text-slate-700 dark:text-slate-200">dimitrisandr16</span>
              </p>
            </div>
          </div>

          {isOtherProfile && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 flex items-start gap-2.5 text-[12.5px] text-amber-900 dark:text-amber-200">
              <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                You are currently browsing as <strong>{activeProfile.name}</strong>. Only the <strong>dimitrisandr16</strong> administrator can unlock this panel.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/50 flex items-start gap-2 text-[12.5px] text-rose-800 dark:text-rose-200">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {needsSetup ? (
            <form onSubmit={handleSetupSubmit} className="space-y-4">
              <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Create the administrator password for <strong>dimitrisandr16</strong>. This one-time setup locks immediately after saving. For permanent persistence across restarts, you can also configure <span className="font-mono text-[12px]">ADMIN_PASSCODE</span> in Settings &rarr; Secrets.
              </p>

              <label className="block">
                <span className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Administrator account
                </span>
                <input
                  type="text"
                  value="dimitrisandr16 (dimitris.andritsos16@hotmail.com)"
                  readOnly
                  className="w-full h-10 px-3 rounded-lg bg-slate-100 dark:bg-[#111318] border border-slate-200 dark:border-[#2A303E] text-[12.5px] font-mono text-slate-700 dark:text-slate-300"
                />
              </label>

              <label className="block">
                <span className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  New admin password
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  minLength={8}
                  required
                  autoComplete="new-password"
                  className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#111318] border border-slate-200 dark:border-[#2E3444] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
                />
              </label>

              <label className="block">
                <span className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Confirm password
                </span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter admin password"
                  minLength={8}
                  required
                  autoComplete="new-password"
                  className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#111318] border border-slate-200 dark:border-[#2E3444] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-lg accent-bg text-white text-[13.5px] font-medium flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <KeyRound className="w-4 h-4" />
                {submitting ? 'Setting up…' : 'Claim admin panel'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <label className="block">
                <span className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Username or admin email
                </span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="dimitrisandr16 or dimitris.andritsos16@hotmail.com"
                  required
                  autoComplete="username"
                  className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#111318] border border-slate-200 dark:border-[#2E3444] text-[13px] font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
                />
              </label>

              <label className="block">
                <span className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Password
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  required
                  autoComplete="current-password"
                  className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#111318] border border-slate-200 dark:border-[#2E3444] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-lg accent-bg text-white text-[13.5px] font-medium flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Lock className="w-4 h-4" />
                {submitting ? 'Verifying…' : 'Sign in as dimitrisandr16'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const totalRequests =
    overview.counters.searches +
    overview.counters.youtubeSearches +
    overview.counters.newsLoads +
    overview.counters.readerLoads;

  const navItems: Array<{id: AdminSection; label: string; icon: typeof Shield}> = [
    {id: 'overview', label: 'Overview', icon: ShieldCheck},
    {id: 'bans', label: 'Bans', icon: Ban},
    {id: 'announcements', label: 'Announcements', icon: Megaphone},
    {id: 'policies', label: 'Browser Policy', icon: Sliders},
    {id: 'accounts', label: 'Accounts', icon: Users},
    {id: 'audit', label: 'Activity Log', icon: Activity},
    {id: 'security', label: 'Security', icon: KeyRound},
  ];

  return (
    <div className="w-full h-full overflow-y-auto bg-white dark:bg-[#12141A]">
      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#242834]">
          <div className="flex items-center gap-3.5">
            <span className="w-11 h-11 rounded-xl accent-soft flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 accent-text" />
            </span>
            <div>
              <h1 className="font-display text-[24px] font-semibold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
                Admin Panel
              </h1>
              <p className="text-[13px] text-slate-500 dark:text-slate-400">
                Signed in as{' '}
                <span className="font-mono font-medium text-slate-700 dark:text-slate-200">
                  {overview.username}
                </span>{' '}
                ({overview.adminEmail})
                {' · '}
                {overview.envConfigured ? 'Secret-managed passcode' : 'Session-verified password'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadStatusAndOverview()}
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-[#2C313E] text-[12.5px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1C202A] inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-[#2C313E] text-[12.5px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1C202A] inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="mt-5 flex items-center gap-1 overflow-x-auto border-b border-slate-200 dark:border-[#242834]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`px-3.5 py-2.5 text-[13px] font-medium inline-flex items-center gap-2 border-b-2 -mb-px transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[var(--browser-accent)] text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mt-5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/50 flex items-center gap-2 text-[13px] text-rose-800 dark:text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="mt-5 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/50 flex items-center gap-2 text-[13px] text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* Section: Overview */}
        {section === 'overview' && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#171A21] border border-slate-200/80 dark:border-[#252A36]">
                <p className="text-[12px] text-slate-500 dark:text-slate-400">Server uptime</p>
                <p className="mt-1 font-display text-[22px] font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatUptime(overview.uptimeSeconds)}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#171A21] border border-slate-200/80 dark:border-[#252A36]">
                <p className="text-[12px] text-slate-500 dark:text-slate-400">Active admin sessions</p>
                <p className="mt-1 font-display text-[22px] font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {overview.activeSessions}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#171A21] border border-slate-200/80 dark:border-[#252A36]">
                <p className="text-[12px] text-slate-500 dark:text-slate-400">Requests served</p>
                <p className="mt-1 font-display text-[22px] font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {totalRequests}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#171A21] border border-slate-200/80 dark:border-[#252A36]">
                <p className="text-[12px] text-slate-500 dark:text-slate-400">Banned accounts</p>
                <p className="mt-1 font-display text-[22px] font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {overview.policy.bannedAccounts.length}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#171A21] border border-slate-200/80 dark:border-[#252A36]">
                <p className="text-[12px] text-slate-500 dark:text-slate-400">Active announcements</p>
                <p className="mt-1 font-display text-[22px] font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {overview.policy.announcements.filter((a) => a.active).length}
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-5 rounded-xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-[#252A36]">
                <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100 mb-3">
                  Service activity
                </h2>
                <div className="space-y-2.5 text-[13px]">
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-[#232834]">
                    <span className="text-slate-600 dark:text-slate-300">Web &amp; Google searches</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {overview.counters.searches}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-[#232834]">
                    <span className="text-slate-600 dark:text-slate-300">YouTube searches</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {overview.counters.youtubeSearches}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-[#232834]">
                    <span className="text-slate-600 dark:text-slate-300">Google News loads</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {overview.counters.newsLoads}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-[#232834]">
                    <span className="text-slate-600 dark:text-slate-300">Reader View fetches</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {overview.counters.readerLoads}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-slate-600 dark:text-slate-300">Google Search grounding</span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {overview.services.googleSearchConfigured ? 'Ready' : 'Not configured'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-[#252A36]">
                <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100 mb-3">
                  This browser window
                </h2>
                <div className="space-y-2.5 text-[13px]">
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-[#232834]">
                    <span className="text-slate-600 dark:text-slate-300">Open tabs</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">{tabsCount}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-[#232834]">
                    <span className="text-slate-600 dark:text-slate-300">Saved bookmarks</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">{bookmarksCount}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-[#232834]">
                    <span className="text-slate-600 dark:text-slate-300">History entries</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">{historyCount}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-[#232834]">
                    <span className="text-slate-600 dark:text-slate-300">Downloads recorded</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">{downloadsCount}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-slate-600 dark:text-slate-300">Local profiles</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">{profiles.length}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Section: Bans (accounts & websites) */}
        {section === 'bans' && policyDraft && (
          <div className="mt-6 space-y-6">
            <div className="p-5 rounded-xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-[#252A36]">
              <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                Ban an account
              </h2>
              <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                Suspend a user by username or email address. The dimitrisandr16 administrator account cannot be banned.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleBanAccount(banIdentifier, banReason);
                }}
                className="mt-4 grid sm:grid-cols-12 gap-2.5"
              >
                <input
                  type="text"
                  value={banIdentifier}
                  onChange={(e) => setBanIdentifier(e.target.value)}
                  placeholder="Username or email (e.g. user@hotmail.com)"
                  required
                  className="sm:col-span-5 h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#2E3444] text-[13px] font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
                />
                <input
                  type="text"
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  placeholder="Reason (optional)"
                  maxLength={200}
                  className="sm:col-span-5 h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#2E3444] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
                />
                <button
                  type="submit"
                  disabled={submittingBan || !banIdentifier.trim() || isProtectedAdminIdentifier(banIdentifier)}
                  className="sm:col-span-2 h-9 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Ban
                </button>
              </form>

              {isProtectedAdminIdentifier(banIdentifier) && (
                <p className="mt-2.5 text-[12.5px] font-medium text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  dimitrisandr16 (dimitris.andritsos16@hotmail.com) is protected and cannot be banned.
                </p>
              )}

              {policyDraft.bannedAccounts.length === 0 ? (
                <p className="mt-4 text-[13px] text-slate-500 dark:text-slate-400">
                  No accounts are currently banned.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100 dark:divide-[#232834] border-t border-slate-100 dark:border-[#232834]">
                  {policyDraft.bannedAccounts.map((ban) => (
                    <div key={ban.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[13px] font-mono font-semibold text-rose-700 dark:text-rose-400 truncate">
                          {ban.identifier}
                        </p>
                        <p className="text-[12px] text-slate-500 dark:text-slate-400 truncate">
                          {ban.reason} · {formatRelativeTime(ban.bannedAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUnbanAccount(ban.id, ban.identifier)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2C313E] text-[12px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E232E] whitespace-nowrap"
                      >
                        Unban
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-5 rounded-xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-[#252A36]">
              <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                Ban websites / domains
              </h2>
              <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                Block specific websites and their subdomains across the browser.
              </p>

              <form onSubmit={handleAddDomain} className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  placeholder="e.g. example.com"
                  className="flex-1 h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#2E3444] text-[13px] font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
                />
                <button
                  type="submit"
                  disabled={savingPolicy || !newDomain.trim()}
                  className="h-9 px-4 rounded-lg accent-bg text-white text-[13px] font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  Block site
                </button>
              </form>

              {policyDraft.blockedDomains.length === 0 ? (
                <p className="mt-4 text-[13px] text-slate-500 dark:text-slate-400">
                  No websites are currently blocked.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100 dark:divide-[#232834] border-t border-slate-100 dark:border-[#232834]">
                  {policyDraft.blockedDomains.map((domain) => (
                    <div key={domain} className="py-2.5 flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-[13px] font-mono text-slate-800 dark:text-slate-200">
                        <Globe className="w-3.5 h-3.5 text-slate-400" />
                        {domain}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveDomain(domain)}
                        className="text-[12px] font-medium text-rose-600 dark:text-rose-400 hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Unblock
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Section: Announcements */}
        {section === 'announcements' && policyDraft && (
          <div className="mt-6 space-y-6">
            <form
              onSubmit={handlePublishAnnouncement}
              className="p-5 rounded-xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-[#252A36] space-y-4"
            >
              <div>
                <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                  Publish announcement
                </h2>
                <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Send a live banner announcement shown across dimitrisandr16 browser.
                </p>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <label className="sm:col-span-2 block">
                  <span className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Title
                  </span>
                  <input
                    type="text"
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="e.g. Maintenance notice"
                    maxLength={90}
                    className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#2E3444] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Priority
                  </span>
                  <select
                    value={annSeverity}
                    onChange={(e) => setAnnSeverity(e.target.value as AnnouncementSeverity)}
                    className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#2E3444] text-[13px] text-slate-900 dark:text-slate-100"
                  >
                    <option value="info">Info (blue)</option>
                    <option value="warning">Warning (amber)</option>
                    <option value="urgent">Urgent (red)</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Message
                </span>
                <textarea
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  placeholder="Write the message users will see at the top of the browser…"
                  maxLength={360}
                  rows={3}
                  required
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#2E3444] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)] resize-none"
                />
              </label>

              <div className="flex items-center justify-between gap-3">
                <span className="text-[11.5px] font-mono tabular-nums text-slate-400">
                  {annMessage.length}/360
                </span>
                <button
                  type="submit"
                  disabled={submittingAnn || !annMessage.trim()}
                  className="h-9 px-4 rounded-lg accent-bg text-white text-[13px] font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Megaphone className="w-4 h-4" />
                  {submittingAnn ? 'Publishing…' : 'Publish announcement'}
                </button>
              </div>
            </form>

            <div className="p-5 rounded-xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-[#252A36]">
              <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                Announcement history
              </h2>
              {policyDraft.announcements.length === 0 ? (
                <p className="mt-3 text-[13px] text-slate-500 dark:text-slate-400">
                  No announcements have been published yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {policyDraft.announcements.map((ann) => {
                    const tone =
                      ann.severity === 'urgent'
                        ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25'
                        : ann.severity === 'warning'
                          ? 'border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/25'
                          : 'border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/25';
                    return (
                      <div
                        key={ann.id}
                        className={`p-4 rounded-xl border ${ann.active ? tone : 'border-slate-200 dark:border-[#262B38] opacity-65'}`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">
                              {ann.title}
                              <span className="ml-2 text-[11px] font-normal uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                {ann.severity}{ann.active ? '' : ' · hidden'}
                              </span>
                            </p>
                            <p className="mt-1 text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed">
                              {ann.message}
                            </p>
                            <p className="mt-1.5 text-[11.5px] font-mono text-slate-400">
                              {formatRelativeTime(ann.createdAt)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleAnnouncement(ann.id, !ann.active)}
                              title={ann.active ? 'Hide announcement' : 'Show announcement'}
                              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2E3444] bg-white dark:bg-[#171A21] text-[12px] font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                            >
                              {ann.active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              {ann.active ? 'Hide' : 'Show'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAnnouncement(ann.id)}
                              aria-label="Delete announcement"
                              className="h-8 w-8 rounded-lg border border-slate-200 dark:border-[#2E3444] bg-white dark:bg-[#171A21] text-rose-600 dark:text-rose-400 flex items-center justify-center hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Section: Browser Policy */}
        {section === 'policies' && policyDraft && (
          <div className="mt-6 space-y-6">
            <div className="p-5 rounded-xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-[#252A36] space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                    Global browser controls
                  </h2>
                  <p className="text-[12.5px] text-slate-500 dark:text-slate-400">
                    Changes apply across all profiles using this server.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={savingPolicy}
                  onClick={() => savePolicy(policyDraft)}
                  className="h-9 px-4 rounded-lg accent-bg text-white text-[13px] font-medium disabled:opacity-60"
                >
                  {savingPolicy ? 'Saving…' : 'Save policy'}
                </button>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-[#232834]">
                <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
                  <div>
                    <p className="text-[13.5px] font-medium text-slate-900 dark:text-slate-100">Allow external websites</p>
                    <p className="text-[12px] text-slate-500 dark:text-slate-400">When disabled, users can only open built-in browser pages.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={policyDraft.allowExternalSites}
                    onChange={(e) => setPolicyDraft({...policyDraft, allowExternalSites: e.target.checked})}
                    className="w-4 h-4 accent-[var(--browser-accent)]"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
                  <div>
                    <p className="text-[13.5px] font-medium text-slate-900 dark:text-slate-100">Allow Reader View</p>
                    <p className="text-[12px] text-slate-500 dark:text-slate-400">Enable server-side article extraction in Reader View.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={policyDraft.allowReaderMode}
                    onChange={(e) => setPolicyDraft({...policyDraft, allowReaderMode: e.target.checked})}
                    className="w-4 h-4 accent-[var(--browser-accent)]"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
                  <div>
                    <p className="text-[13.5px] font-medium text-slate-900 dark:text-slate-100">Allow Google &amp; YouTube Sites hub</p>
                    <p className="text-[12px] text-slate-500 dark:text-slate-400">Show the built-in directory for Google, YouTube, and email services.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={policyDraft.allowGoogleHub}
                    onChange={(e) => setPolicyDraft({...policyDraft, allowGoogleHub: e.target.checked})}
                    className="w-4 h-4 accent-[var(--browser-accent)]"
                  />
                </label>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[13.5px] font-medium text-slate-900 dark:text-slate-100">Default search engine</p>
                    <p className="text-[12px] text-slate-500 dark:text-slate-400">Recommended engine enforced for searches.</p>
                  </div>
                  <select
                    value={policyDraft.defaultSearchEngine}
                    onChange={(e) =>
                      setPolicyDraft({
                        ...policyDraft,
                        defaultSearchEngine: e.target.value as SearchEngineId,
                      })
                    }
                    className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#2E3444] text-[13px] text-slate-900 dark:text-slate-100"
                  >
                    <option value="google">Google</option>
                    <option value="duckduckgo">DuckDuckGo</option>
                    <option value="wikipedia">Wikipedia</option>
                    <option value="bing">Bing</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Section: Accounts */}
        {section === 'accounts' && (
          <div className="mt-6 p-5 rounded-xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-[#252A36]">
            <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100">
              Saved browser accounts
            </h2>
            <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
              Profiles saved in this browser window. Removing a profile does not delete external Gmail or Hotmail accounts.
            </p>

            <div className="mt-4 divide-y divide-slate-100 dark:divide-[#232834]">
              {profiles.map((p) => {
                const isAdminName =
                  isProtectedAdminIdentifier(p.id) ||
                  isProtectedAdminIdentifier(p.name) ||
                  isProtectedAdminIdentifier(p.email);
                const isActive = p.id === activeProfile.id;
                return (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <ProfileAvatar profile={p} size="md" />
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {p.name}
                          {isAdminName && (
                            <span className="ml-2 text-[11.5px] font-medium accent-text">Admin</span>
                          )}
                          {isActive && (
                            <span className="ml-2 text-[11.5px] font-normal text-slate-500 dark:text-slate-400">
                              Active
                            </span>
                          )}
                        </p>
                        <p className="text-[12px] text-slate-500 dark:text-slate-400 truncate">
                          {p.email || 'No email linked'}
                        </p>
                      </div>
                    </div>
                    {isAdminName ? (
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Protected · Can&apos;t be banned
                      </span>
                    ) : (() => {
                      const matchedBan = policyDraft?.bannedAccounts.find((b) => {
                        const banNorm = normalizeAccountIdentifier(b.identifier);
                        return (
                          banNorm === normalizeAccountIdentifier(p.name) ||
                          (Boolean(p.email) && banNorm === normalizeAccountIdentifier(p.email))
                        );
                      });
                      return (
                        <div className="flex items-center gap-2 shrink-0">
                          {matchedBan ? (
                            <button
                              type="button"
                              onClick={() => handleUnbanAccount(matchedBan.id, p.name)}
                              className="px-2.5 py-1.5 rounded-lg text-[12px] font-medium border border-slate-200 dark:border-[#2E3444] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E232E]"
                            >
                              Unban
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleBanAccount(
                                  (p.email || p.name).trim(),
                                  `Banned from Admin Panel (${p.name})`,
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg text-[12px] font-medium bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60"
                            >
                              Ban
                            </button>
                          )}
                          {profiles.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onRemoveProfile(p.id)}
                              className="px-2.5 py-1.5 rounded-lg text-[12px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Section: Activity Log */}
        {section === 'audit' && (
          <div className="mt-6 p-5 rounded-xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-[#252A36]">
            <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100">
              Admin activity log
            </h2>
            <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
              Recent sign-ins, blocked attempts, and policy updates on this server.
            </p>

            {overview.auditLog.length === 0 ? (
              <p className="mt-4 text-[13px] text-slate-500 dark:text-slate-400">No events recorded yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-[#232834]">
                {overview.auditLog.map((entry) => (
                  <div key={entry.id} className="py-2.5 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p
                        className={`text-[13px] font-medium ${
                          entry.outcome === 'blocked'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {entry.action}
                      </p>
                      <p className="text-[12px] text-slate-500 dark:text-slate-400 truncate">
                        {entry.detail}
                      </p>
                    </div>
                    <span className="text-[11.5px] font-mono tabular-nums text-slate-400 whitespace-nowrap shrink-0">
                      {formatRelativeTime(entry.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Section: Security */}
        {section === 'security' && (
          <div className="mt-6 grid md:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-[#252A36] space-y-4">
              <div>
                <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                  Admin password
                </h2>
                <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {overview.envConfigured
                    ? 'Managed via the ADMIN_PASSCODE secret in Settings → Secrets.'
                    : 'Update the password used by dimitrisandr16 to unlock this panel.'}
                </p>
              </div>

              {!overview.envConfigured && (
                <form onSubmit={handleChangePassword} className="space-y-3">
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password"
                    required
                    autoComplete="current-password"
                    className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#2E3444] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
                  />
                  <input
                    type="password"
                    value={nextPassword}
                    onChange={(e) => setNextPassword(e.target.value)}
                    placeholder="New password (min 8 characters)"
                    minLength={8}
                    required
                    autoComplete="new-password"
                    className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#2E3444] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
                  />
                  <input
                    type="password"
                    value={nextPasswordConfirm}
                    onChange={(e) => setNextPasswordConfirm(e.target.value)}
                    placeholder="Confirm new password"
                    minLength={8}
                    required
                    autoComplete="new-password"
                    className="w-full h-9 px-3 rounded-lg bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-[#2E3444] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
                  />
                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="h-9 px-4 rounded-lg accent-bg text-white text-[13px] font-medium disabled:opacity-60"
                  >
                    {changingPassword ? 'Updating…' : 'Update password'}
                  </button>
                </form>
              )}
            </div>

            <div className="p-5 rounded-xl bg-white dark:bg-[#171A21] border border-slate-200 dark:border-[#252A36] flex flex-col justify-between gap-4">
              <div>
                <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                  Session &amp; backup
                </h2>
                <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Your session token is held in memory only and expires automatically.
                  {overview.expiresAt && (
                    <>
                      {' '}Expires at{' '}
                      <span className="font-mono text-slate-700 dark:text-slate-200">
                        {new Date(overview.expiresAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>.
                    </>
                  )}
                </p>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={onExportSnapshot}
                  className="w-full h-9 px-3.5 rounded-lg border border-slate-200 dark:border-[#2C313E] text-[13px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1C202A] flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Export browser snapshot (JSON)
                </button>
                <button
                  type="button"
                  onClick={handleLogoutAll}
                  className="w-full h-9 px-3.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-[13px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Revoke all admin sessions
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
