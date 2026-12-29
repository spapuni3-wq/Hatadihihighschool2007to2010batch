import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  Check,
  Copy,
  Database,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileJson,
  FileSpreadsheet,
  Image as ImageIcon,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { registerMemberWithProfile } from '../lib/scrapbookApi';
import { formatTimestamp } from '../lib/imageUtils';
import {
  LIMITS,
  MESSAGE_MOODS,
  NOTE_COLORS,
  PHOTO_CATEGORIES,
  type MaritalStatus,
  type MemberContactRecord,
  type MemberProfileRecord,
  type MessageMood,
  type MessageRecord,
  type NoteColor,
  type PhotoCategory,
  type PhotoRecord,
} from '../types/scrapbook';

type AdminTab = 'overview' | 'friends' | 'photos' | 'messages' | 'access';
type AuthMode = 'env' | 'claimed' | 'unconfigured';

interface AdminPanelProps {
  open: boolean;
  onClose: () => void;
  cloudPhotos: PhotoRecord[];
  cloudMessages: MessageRecord[];
  members: MemberProfileRecord[];
  memberContacts: MemberContactRecord[];
  onRefresh: () => Promise<void>;
  onAddPhoto: () => void;
  onMemberAdded: (record: MemberProfileRecord) => void;
  onInspectPhoto: (photo: PhotoRecord) => void;
  onDownloadPhoto: (photo: PhotoRecord) => void;
  onUpdatePhoto: (
    photoId: string,
    updates: {
      title: string;
      caption: string;
      category: PhotoCategory;
      dateTaken: string;
      location: string;
    }
  ) => Promise<void>;
  onDeletePhoto: (photo: PhotoRecord) => Promise<void>;
  onUpdateMessage: (
    messageId: string,
    updates: { title: string; body: string; mood: MessageMood; color: NoteColor }
  ) => Promise<void>;
  onDeleteMessage: (message: MessageRecord) => Promise<void>;
  onUpdateMember: (
    memberId: string,
    updates: {
      displayName: string;
      bio: string;
      avatarColor: NoteColor;
      maritalStatus: MaritalStatus;
      childrenCount: number;
      remarks: string;
    }
  ) => Promise<void>;
  onDeleteMember: (member: MemberProfileRecord) => Promise<void>;
}

function csvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function triggerFileDownload(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AdminPanel({
  open,
  onClose,
  cloudPhotos,
  cloudMessages,
  members,
  memberContacts,
  onRefresh,
  onAddPhoto,
  onMemberAdded,
  onInspectPhoto,
  onDownloadPhoto,
  onUpdatePhoto,
  onDeletePhoto,
  onUpdateMessage,
  onDeleteMessage,
  onUpdateMember,
  onDeleteMember,
}: AdminPanelProps) {
  const { user, isAdmin, signingIn, authError: googleAuthError, signInWithGoogle, signOutUser } =
    useAuth();

  // Server-verified in-memory admin session token (never saved in localStorage/sessionStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [apiAvailable, setApiAvailable] = useState(true);
  const [authStatusLoading, setAuthStatusLoading] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('env');
  const [unlocked, setUnlocked] = useState(false);

  // Lock screen state
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmSetupInput, setConfirmSetupInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Change password state (inside Access tab)
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmNewPwd, setConfirmNewPwd] = useState('');
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdMessage, setPwdMessage] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  // Dashboard state
  const [tab, setTab] = useState<AdminTab>('overview');
  const [search, setSearch] = useState('');
  const [maritalFilter, setMaritalFilter] = useState<'All' | MaritalStatus>('All');
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Add Friend inline form inside Friends DB
  const [addFriendOpen, setAddFriendOpen] = useState(false);
  const [newFriend, setNewFriend] = useState<{
    displayName: string;
    mobileNumber: string;
    maritalStatus: MaritalStatus;
    childrenCount: number;
    remarks: string;
  }>({
    displayName: '',
    mobileNumber: '',
    maritalStatus: 'Unmarried',
    childrenCount: 0,
    remarks: '',
  });
  const [addingFriend, setAddingFriend] = useState(false);

  // Edit forms
  const [editPhotoId, setEditPhotoId] = useState<string | null>(null);
  const [photoForm, setPhotoForm] = useState<{
    title: string;
    caption: string;
    category: PhotoCategory;
    dateTaken: string;
    location: string;
  }>({
    title: '',
    caption: '',
    category: 'Campus Days',
    dateTaken: '',
    location: '',
  });

  const [editMessageId, setEditMessageId] = useState<string | null>(null);
  const [messageForm, setMessageForm] = useState<{
    title: string;
    body: string;
    mood: MessageMood;
    color: NoteColor;
  }>({
    title: '',
    body: '',
    mood: 'Nostalgic',
    color: 'butter',
  });

  const [editMemberId, setEditMemberId] = useState<string | null>(null);
  const [memberForm, setMemberForm] = useState<{
    displayName: string;
    bio: string;
    avatarColor: NoteColor;
    maritalStatus: MaritalStatus;
    childrenCount: number;
    remarks: string;
  }>({
    displayName: '',
    bio: '',
    avatarColor: 'mint',
    maritalStatus: 'Unmarried',
    childrenCount: 0,
    remarks: '',
  });

  const checkAdminStatus = useCallback(async (tokenToCheck: string | null) => {
    setAuthStatusLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/status', {
        headers: tokenToCheck ? { Authorization: `Bearer ${tokenToCheck}` } : {},
      });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        setApiAvailable(false);
        setUnlocked(false);
        return;
      }
      setApiAvailable(true);
      const data = (await res.json()) as {
        configured?: boolean;
        mode?: AuthMode;
        authenticated?: boolean;
      };
      setAuthMode(data.mode || 'env');
      if (data.authenticated) {
        setUnlocked(true);
      } else {
        setUnlocked(false);
        setSessionToken(null);
      }
    } catch {
      setApiAvailable(false);
      setUnlocked(false);
    } finally {
      setAuthStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void checkAdminStatus(sessionToken);
  }, [open, sessionToken, checkAdminStatus]);

  const contactsById = useMemo(() => {
    const map = new Map<string, MemberContactRecord>();
    memberContacts.forEach((c) => map.set(c.memberId, c));
    return map;
  }, [memberContacts]);

  const canManage = (ownerId: string) => Boolean(user && (isAdmin || user.uid === ownerId));

  const marriedCount = useMemo(
    () => members.filter((m) => m.maritalStatus === 'Married').length,
    [members]
  );
  const unmarriedCount = members.length - marriedCount;

  const activityFeed = useMemo(() => {
    const events: {
      id: string;
      type: 'Friend' | 'Photo' | 'Message';
      title: string;
      actor: string;
      timestamp: number;
    }[] = [
      ...members.map((mem) => ({
        id: `mem-${mem.id}`,
        type: 'Friend' as const,
        title: `Registered (${mem.maritalStatus || 'Unmarried'})`,
        actor: mem.displayName,
        timestamp: mem.createdAtMs,
      })),
      ...cloudPhotos.map((p) => ({
        id: `photo-${p.id}`,
        type: 'Photo' as const,
        title: p.title,
        actor: p.authorName,
        timestamp: p.createdAtMs,
      })),
      ...cloudMessages.map((m) => ({
        id: `msg-${m.id}`,
        type: 'Message' as const,
        title: m.title,
        actor: m.authorName,
        timestamp: m.createdAtMs,
      })),
    ];
    return events.sort((a, b) => b.timestamp - a.timestamp).slice(0, 30);
  }, [members, cloudPhotos, cloudMessages]);

  const totalLikes = useMemo(
    () => cloudPhotos.reduce((acc, p) => acc + p.likesCount, 0),
    [cloudPhotos]
  );

  const effectiveUnlocked = unlocked || (!apiAvailable && isAdmin);

  if (!open) return null;

  const handleUnlockSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passwordInput) {
      setAuthError('Enter password.');
      return;
    }
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setApiAvailable(false);
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        mode?: AuthMode;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Incorrect password.');
        return;
      }
      setSessionToken(data.token);
      setAuthMode(data.mode || 'env');
      setUnlocked(true);
      setPasswordInput('');
      setConfirmSetupInput('');
      setShowPassword(false);
    } catch {
      setApiAvailable(false);
      setAuthError('Unable to verify right now.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (passwordInput.length < 6) {
      setAuthError('Use at least 6 characters.');
      return;
    }
    if (passwordInput !== confirmSetupInput) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setApiAvailable(false);
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        mode?: AuthMode;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not save password.');
        return;
      }
      setSessionToken(data.token);
      setAuthMode(data.mode || 'claimed');
      setUnlocked(true);
      setPasswordInput('');
      setConfirmSetupInput('');
      setShowPassword(false);
    } catch {
      setApiAvailable(false);
      setAuthError('Unable to save right now.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLockPanel = async () => {
    const token = sessionToken;
    setSessionToken(null);
    setUnlocked(false);
    setConfirmDeleteId(null);
    setEditMemberId(null);
    setEditPhotoId(null);
    setEditMessageId(null);
    setAddFriendOpen(false);
    setPasswordInput('');
    setConfirmSetupInput('');
    setAuthError(null);
    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network hiccup on logout
      }
    } else if (!apiAvailable && isAdmin) {
      await signOutUser();
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    if (newPwd.length < 6) {
      setPwdMessage({ tone: 'err', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPwd !== confirmNewPwd) {
      setPwdMessage({ tone: 'err', text: 'New passwords do not match.' });
      return;
    }
    setPwdBusy(true);
    setPwdMessage(null);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          currentPassword: currentPwd,
          newPassword: newPwd,
        }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setPwdMessage({ tone: 'err', text: data.error || 'Could not update password.' });
        return;
      }
      setSessionToken(data.token);
      setCurrentPwd('');
      setNewPwd('');
      setConfirmNewPwd('');
      setPwdMessage({ tone: 'ok', text: 'Admin password updated.' });
    } catch {
      setPwdMessage({ tone: 'err', text: 'Unable to update password right now.' });
    } finally {
      setPwdBusy(false);
    }
  };

  const handleExportFriendsCsv = () => {
    const header = isAdmin
      ? ['Name', 'Mobile Number', 'Status', 'Children', 'Remarks', 'Code', 'Added']
      : ['Name', 'Status', 'Children', 'Remarks', 'Code', 'Added'];

    const rows = members.map((m) => {
      const phone = contactsById.get(m.memberId)?.mobileNumber || '';
      const base = [
        m.displayName,
        m.maritalStatus || 'Unmarried',
        m.maritalStatus === 'Married' ? m.childrenCount ?? 0 : 0,
        m.remarks || '',
        m.memberCode,
        formatTimestamp(m.createdAtMs),
      ];
      const full = isAdmin ? [base[0], phone, ...base.slice(1)] : base;
      return full.map(csvCell).join(',');
    });

    const csv = [header.map(csvCell).join(','), ...rows].join('\r\n');
    triggerFileDownload(csv, 'hatadihi-2010-friends.csv', 'text/csv;charset=utf-8;');
  };

  const handleExportJsonBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      friends: members.map((m) => ({
        ...m,
        ...(isAdmin
          ? { mobileNumber: contactsById.get(m.memberId)?.mobileNumber || '' }
          : {}),
      })),
      photos: cloudPhotos,
      messages: cloudMessages,
    };
    triggerFileDownload(
      JSON.stringify(payload, null, 2),
      'hatadihi-2010-backup.json',
      'application/json;charset=utf-8;'
    );
  };

  const handleCopyPhone = async (memberId: string, phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedId(memberId);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === memberId ? null : prev));
      }, 1800);
    } catch {
      setPanelError('Could not copy phone number.');
    }
  };

  const handleAddFriendSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAddingFriend(true);
    setPanelError(null);
    try {
      const saved = await registerMemberWithProfile(newFriend);
      onMemberAdded(saved);
      setNewFriend({
        displayName: '',
        mobileNumber: '',
        maritalStatus: 'Unmarried',
        childrenCount: 0,
        remarks: '',
      });
      setAddFriendOpen(false);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Could not add friend.');
    } finally {
      setAddingFriend(false);
    }
  };

  // Minimal Lock Screen — strictly zero password hints or instructions
  if (!effectiveUnlocked) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Admin Panel"
        className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className="w-full max-w-sm rounded-2xl border-2 border-amber-400/50 bg-gradient-to-b from-[#111c3d] to-[#090f24] shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 border-2 border-slate-950 flex items-center justify-center shadow-[0_3px_0_#92400e]">
                <Lock className="w-4 h-4" aria-hidden="true" />
              </div>
              <h2 className="font-display text-lg font-bold text-white">
                Admin Panel
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Panel"
              className="btn-3d btn-3d-coral w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6">
            {authStatusLoading ? (
              <div className="py-8 flex justify-center">
                <RefreshCw className="w-6 h-6 text-amber-300 animate-spin" aria-hidden="true" />
              </div>
            ) : !apiAvailable ? (
              <div className="space-y-4">
                {user && !isAdmin && (
                  <p role="alert" className="text-xs font-semibold text-rose-300 text-center">
                    Access denied for {user.email}.
                  </p>
                )}
                {googleAuthError && (
                  <p role="alert" className="text-xs font-semibold text-rose-300 text-center">
                    {googleAuthError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  disabled={signingIn}
                  className="w-full btn-3d btn-3d-mustard min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {signingIn
                      ? 'Signing in...'
                      : user && !isAdmin
                        ? 'Switch Google Account'
                        : 'Sign in with Google'}
                  </span>
                </button>
              </div>
            ) : authMode === 'unconfigured' ? (
              <form onSubmit={(e) => void handleSetupSubmit(e)} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-setup-pwd"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-200"
                  >
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-setup-pwd"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-slate-950/70 border border-white/25 text-white text-sm focus:outline-none focus:border-amber-400"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-setup-confirm"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-200"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="admin-setup-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmSetupInput}
                    onChange={(e) => setConfirmSetupInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-white/25 text-white text-sm focus:outline-none focus:border-amber-400"
                    required
                    minLength={6}
                  />
                </div>

                {authError && (
                  <p role="alert" className="text-xs font-semibold text-rose-300">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full btn-3d btn-3d-mustard min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                  <span>{authSubmitting ? 'Saving...' : 'Set Password'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={(e) => void handleUnlockSubmit(e)} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-pwd-input"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-200"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-pwd-input"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-slate-950/70 border border-white/25 text-white text-sm focus:outline-none focus:border-amber-400"
                      autoFocus
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {authError && (
                  <p role="alert" className="text-xs font-semibold text-rose-300">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full btn-3d btn-3d-mustard min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  <Shield className="w-4 h-4" aria-hidden="true" />
                  <span>{authSubmitting ? 'Checking...' : 'Unlock'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  const q = search.trim().toLowerCase();

  const handleRefresh = async () => {
    setRefreshing(true);
    setPanelError(null);
    try {
      await onRefresh();
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Failed to refresh records.');
    } finally {
      setRefreshing(false);
    }
  };

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    setPanelError(null);
    try {
      await fn();
      setConfirmDeleteId(null);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Operation denied or failed.');
    } finally {
      setBusyId(null);
    }
  };

  const filteredMembers = members.filter((m) => {
    if (maritalFilter !== 'All' && (m.maritalStatus || 'Unmarried') !== maritalFilter) {
      return false;
    }
    if (!q) return true;
    const phone = contactsById.get(m.memberId)?.mobileNumber || '';
    return (
      m.displayName.toLowerCase().includes(q) ||
      (m.remarks || '').toLowerCase().includes(q) ||
      phone.includes(q)
    );
  });

  const filteredPhotos = cloudPhotos.filter(
    (p) =>
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.authorName.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q)
  );

  const filteredMessages = cloudMessages.filter(
    (m) =>
      !q ||
      m.title.toLowerCase().includes(q) ||
      m.body.toLowerCase().includes(q) ||
      m.authorName.toLowerCase().includes(q) ||
      m.mood.toLowerCase().includes(q)
  );

  const tabs: { id: AdminTab; label: string; count?: number; icon: typeof Activity }[] = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'friends', label: 'Friends DB', count: members.length, icon: Database },
    { id: 'photos', label: 'Photos', count: cloudPhotos.length, icon: ImageIcon },
    { id: 'messages', label: 'Board', count: cloudMessages.length, icon: MessageSquare },
    { id: 'access', label: 'Access', icon: KeyRound },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Admin Panel"
      className="fixed inset-0 z-50 bg-ink/80 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-6"
      onClick={onClose}
    >
      <div
        className="zine-card w-full max-w-6xl max-h-[92vh] bg-paper rounded-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="px-4 sm:px-6 py-4 bg-ink text-paper border-b-2 border-ink flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-mustard text-ink border-2 border-white flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-white leading-tight truncate">
                Admin Control Panel
              </h2>
              <p className="text-xs text-paper/75 truncate">
                {user
                  ? isAdmin
                    ? `Full cloud access active (${user.email})`
                    : `Connected as ${user.displayName || user.email}`
                  : 'Panel unlocked · Connect Google account for cloud delete/update'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
              className="btn-3d btn-3d-white inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => void handleLockPanel()}
              className="btn-3d btn-3d-mustard inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Lock</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Panel"
              className="btn-3d btn-3d-coral w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Cloud auth banner when Google admin account isn't connected */}
        {(!user || !isAdmin) && (
          <div className="px-4 sm:px-6 py-3 bg-butter border-b-2 border-ink flex flex-wrap items-center justify-between gap-3 text-xs">
            <p className="font-medium text-ink">
              {user
                ? 'Connect the admin Google account to unlock mobile numbers, edit, and delete across all records.'
                : 'Connect Google account to enable cloud update, delete, and private phone number access.'}
            </p>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={signingIn}
              className="btn-3d btn-3d-cobalt inline-flex items-center gap-1.5 px-4 py-2 font-bold rounded-xl cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{signingIn ? 'Connecting...' : 'Connect Google'}</span>
            </button>
          </div>
        )}

        {/* Navigation tabs + Search */}
        <div className="px-4 sm:px-6 py-3 bg-paper-alt border-b-2 border-ink flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setConfirmDeleteId(null);
                    setPanelError(null);
                  }}
                  className={`btn-3d ${
                    active ? 'btn-3d-teal' : 'btn-3d-white'
                  } inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                  {typeof item.count === 'number' && (
                    <span className="font-mono tabular-nums opacity-85">({item.count})</span>
                  )}
                </button>
              );
            })}
          </div>

          {tab !== 'overview' && tab !== 'access' && (
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${tab}...`}
              aria-label={`Search ${tab}`}
              className="w-full lg:w-64 px-3.5 py-2 text-sm bg-white border-2 border-ink rounded-xl"
            />
          )}
        </div>

        {panelError && (
          <div className="mx-4 sm:mx-6 mt-4 px-4 py-2.5 rounded-xl bg-peach border-2 border-coral text-xs font-semibold text-ink flex items-center justify-between gap-3">
            <span>{panelError}</span>
            <button
              type="button"
              onClick={() => setPanelError(null)}
              className="underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="zine-card-sm rounded-xl bg-skywash p-4">
                  <p className="text-xs font-semibold text-ink-muted">Friends DB</p>
                  <p className="font-display text-3xl font-bold text-ink tabular-nums mt-1">
                    {members.length}
                  </p>
                </div>
                <div className="zine-card-sm rounded-xl bg-peach p-4">
                  <p className="text-xs font-semibold text-ink-muted">Married</p>
                  <p className="font-display text-3xl font-bold text-ink tabular-nums mt-1">
                    {marriedCount}
                  </p>
                </div>
                <div className="zine-card-sm rounded-xl bg-mint p-4">
                  <p className="text-xs font-semibold text-ink-muted">Unmarried</p>
                  <p className="font-display text-3xl font-bold text-ink tabular-nums mt-1">
                    {unmarriedCount}
                  </p>
                </div>
                <div className="zine-card-sm rounded-xl bg-butter p-4">
                  <p className="text-xs font-semibold text-ink-muted">Cloud Photos</p>
                  <p className="font-display text-3xl font-bold text-ink tabular-nums mt-1">
                    {cloudPhotos.length}
                  </p>
                </div>
                <div className="zine-card-sm rounded-xl bg-lilac p-4">
                  <p className="text-xs font-semibold text-ink-muted">Photo Likes</p>
                  <p className="font-display text-3xl font-bold text-ink tabular-nums mt-1">
                    {totalLikes}
                  </p>
                </div>
                <div className="zine-card-sm rounded-xl bg-white p-4">
                  <p className="text-xs font-semibold text-ink-muted">Board Notes</p>
                  <p className="font-display text-3xl font-bold text-ink tabular-nums mt-1">
                    {cloudMessages.length}
                  </p>
                </div>
              </div>

              {/* Quick actions */}
              <div className="zine-card-sm rounded-xl bg-white p-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setTab('friends');
                    setAddFriendOpen(true);
                  }}
                  className="btn-3d btn-3d-teal inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Friend</span>
                </button>
                <button
                  type="button"
                  onClick={onAddPhoto}
                  className="btn-3d btn-3d-coral inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Photo</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportFriendsCsv}
                  className="btn-3d btn-3d-cobalt inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportJsonBackup}
                  className="btn-3d btn-3d-plum inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Full Backup</span>
                </button>
              </div>

              <div className="zine-card-sm rounded-xl bg-white overflow-hidden">
                <div className="px-5 py-3.5 bg-paper-alt border-b-2 border-ink flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-ink">
                    Recent Database Activity
                  </h3>
                  <span className="font-mono text-xs text-ink-muted tabular-nums">
                    Latest {activityFeed.length} events
                  </span>
                </div>
                {activityFeed.length === 0 ? (
                  <p className="p-8 text-center text-sm text-ink-muted">
                    No cloud activity recorded yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="border-b border-ink/20 bg-paper text-xs font-mono text-ink-muted">
                        <tr>
                          <th className="px-5 py-2.5">Type</th>
                          <th className="px-5 py-2.5">Activity</th>
                          <th className="px-5 py-2.5">By</th>
                          <th className="px-5 py-2.5 text-right">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink/10">
                        {activityFeed.map((ev) => (
                          <tr key={ev.id} className="hover:bg-paper/60">
                            <td className="px-5 py-3 font-mono text-xs font-bold text-teal whitespace-nowrap">
                              {ev.type}
                            </td>
                            <td className="px-5 py-3 font-medium text-ink max-w-md truncate">
                              {ev.title}
                            </td>
                            <td className="px-5 py-3 text-ink-muted whitespace-nowrap">
                              {ev.actor}
                            </td>
                            <td className="px-5 py-3 text-right font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap">
                              {formatTimestamp(ev.timestamp)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* FRIENDS DATABASE CRUD */}
          {tab === 'friends' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {(['All', 'Married', 'Unmarried'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setMaritalFilter(status)}
                      className={`btn-3d ${
                        maritalFilter === status ? 'btn-3d-cobalt' : 'btn-3d-white'
                      } px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAddFriendOpen((prev) => !prev)}
                    className="btn-3d btn-3d-teal inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{addFriendOpen ? 'Close Form' : 'Add Friend'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportFriendsCsv}
                    className="btn-3d btn-3d-mustard inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {addFriendOpen && (
                <form
                  onSubmit={(e) => void handleAddFriendSubmit(e)}
                  className="zine-card-sm rounded-xl bg-skywash p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
                >
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={LIMITS.displayNameMax}
                    value={newFriend.displayName}
                    onChange={(e) =>
                      setNewFriend((prev) => ({ ...prev, displayName: e.target.value }))
                    }
                    placeholder="Full Name"
                    className="px-3 py-2 text-sm bg-white border-2 border-ink rounded-xl"
                  />
                  <input
                    type="tel"
                    required
                    value={newFriend.mobileNumber}
                    onChange={(e) =>
                      setNewFriend((prev) => ({ ...prev, mobileNumber: e.target.value }))
                    }
                    placeholder="Mobile Number"
                    className="px-3 py-2 text-sm font-mono bg-white border-2 border-ink rounded-xl"
                  />
                  <select
                    value={newFriend.maritalStatus}
                    onChange={(e) =>
                      setNewFriend((prev) => ({
                        ...prev,
                        maritalStatus: e.target.value as MaritalStatus,
                        childrenCount: e.target.value === 'Married' ? prev.childrenCount : 0,
                      }))
                    }
                    className="px-3 py-2 text-sm bg-white border-2 border-ink rounded-xl"
                  >
                    <option value="Unmarried">Unmarried</option>
                    <option value="Married">Married</option>
                  </select>
                  {newFriend.maritalStatus === 'Married' && (
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={newFriend.childrenCount}
                      onChange={(e) =>
                        setNewFriend((prev) => ({
                          ...prev,
                          childrenCount: Math.max(
                            0,
                            Math.min(20, parseInt(e.target.value, 10) || 0)
                          ),
                        }))
                      }
                      placeholder="No. of Children"
                      className="px-3 py-2 text-sm font-mono bg-white border-2 border-ink rounded-xl"
                    />
                  )}
                  <input
                    type="text"
                    maxLength={LIMITS.remarksMax}
                    value={newFriend.remarks}
                    onChange={(e) =>
                      setNewFriend((prev) => ({ ...prev, remarks: e.target.value }))
                    }
                    placeholder="Remarks (optional)"
                    className="sm:col-span-2 lg:col-span-3 px-3 py-2 text-sm bg-white border-2 border-ink rounded-xl"
                  />
                  <button
                    type="submit"
                    disabled={addingFriend}
                    className="btn-3d btn-3d-teal px-4 py-2 text-xs font-bold rounded-xl cursor-pointer disabled:opacity-60"
                  >
                    {addingFriend ? 'Adding...' : 'Save Friend'}
                  </button>
                </form>
              )}

              {filteredMembers.length === 0 ? (
                <div className="zine-card-sm rounded-xl bg-white p-8 text-center text-sm text-ink-muted">
                  No friends match your filter.
                </div>
              ) : (
                filteredMembers.map((member) => {
                  const contact = contactsById.get(member.memberId);
                  const isEditing = editMemberId === member.memberId;
                  const palette =
                    NOTE_COLORS.find((c) => c.id === member.avatarColor) || NOTE_COLORS[0];
                  const isMarried = member.maritalStatus === 'Married';
                  return (
                    <div
                      key={member.id}
                      className="zine-card-sm rounded-xl bg-white p-4 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={`w-11 h-11 rounded-xl border-2 border-ink flex items-center justify-center font-display text-base font-bold text-ink shrink-0 ${palette.bg}`}
                          >
                            {member.initials}
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-display text-base font-bold text-ink">
                                {member.displayName}
                              </h4>
                              <span
                                className={`font-mono text-xs font-bold ${
                                  isMarried ? 'text-coral' : 'text-teal'
                                }`}
                              >
                                {isMarried
                                  ? `Married · ${member.childrenCount ?? 0} children`
                                  : 'Unmarried'}
                              </span>
                            </div>
                            {member.remarks && (
                              <p className="text-xs text-ink-muted break-words">
                                Remarks: {member.remarks}
                              </p>
                            )}
                            <p className="font-mono text-[11px] text-ink-muted">
                              {member.memberCode} · Added {formatTimestamp(member.createdAtMs)}
                            </p>
                            {isAdmin && contact?.mobileNumber && (
                              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                <a
                                  href={`tel:${contact.mobileNumber}`}
                                  className="inline-flex items-center gap-1 font-mono text-xs font-bold text-cobalt hover:underline"
                                >
                                  <Phone className="w-3 h-3" aria-hidden="true" />
                                  <span>{contact.mobileNumber}</span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopyPhone(member.memberId, contact.mobileNumber)
                                  }
                                  className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted hover:text-ink cursor-pointer"
                                >
                                  {copiedId === member.memberId ? (
                                    <>
                                      <Check className="w-3 h-3 text-teal" aria-hidden="true" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3" aria-hidden="true" />
                                      <span>Copy</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {isAdmin && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditMemberId(isEditing ? null : member.memberId);
                                setMemberForm({
                                  displayName: member.displayName,
                                  bio: member.bio,
                                  avatarColor: member.avatarColor,
                                  maritalStatus:
                                    member.maritalStatus === 'Married'
                                      ? 'Married'
                                      : 'Unmarried',
                                  childrenCount: member.childrenCount ?? 0,
                                  remarks: member.remarks || '',
                                });
                              }}
                              className="btn-3d btn-3d-mint inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{isEditing ? 'Close' : 'Edit'}</span>
                            </button>
                            {confirmDeleteId === `mem-${member.memberId}` ? (
                              <button
                                type="button"
                                disabled={busyId === member.memberId}
                                onClick={() =>
                                  void runAction(member.memberId, () => onDeleteMember(member))
                                }
                                className="btn-3d btn-3d-coral inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Confirm</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(`mem-${member.memberId}`)}
                                className="btn-3d btn-3d-white inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-coral text-xs font-bold cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {isEditing && (
                        <div className="pt-3 border-t border-ink/15 grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <input
                            type="text"
                            maxLength={LIMITS.displayNameMax}
                            value={memberForm.displayName}
                            onChange={(e) =>
                              setMemberForm((prev) => ({
                                ...prev,
                                displayName: e.target.value,
                              }))
                            }
                            placeholder="Friend Name"
                            className="px-3 py-2 text-sm bg-paper border-2 border-ink rounded-xl"
                          />
                          <select
                            value={memberForm.maritalStatus}
                            onChange={(e) =>
                              setMemberForm((prev) => ({
                                ...prev,
                                maritalStatus: e.target.value as MaritalStatus,
                                childrenCount:
                                  e.target.value === 'Married' ? prev.childrenCount : 0,
                              }))
                            }
                            className="px-3 py-2 text-sm bg-paper border-2 border-ink rounded-xl"
                          >
                            <option value="Unmarried">Unmarried</option>
                            <option value="Married">Married</option>
                          </select>
                          {memberForm.maritalStatus === 'Married' ? (
                            <input
                              type="number"
                              min={0}
                              max={20}
                              value={memberForm.childrenCount}
                              onChange={(e) =>
                                setMemberForm((prev) => ({
                                  ...prev,
                                  childrenCount: Math.max(
                                    0,
                                    Math.min(20, parseInt(e.target.value, 10) || 0)
                                  ),
                                }))
                              }
                              placeholder="Children"
                              className="px-3 py-2 text-sm font-mono bg-paper border-2 border-ink rounded-xl"
                            />
                          ) : (
                            <select
                              value={memberForm.avatarColor}
                              onChange={(e) =>
                                setMemberForm((prev) => ({
                                  ...prev,
                                  avatarColor: e.target.value as NoteColor,
                                }))
                              }
                              className="px-3 py-2 text-sm bg-paper border-2 border-ink rounded-xl"
                            >
                              {NOTE_COLORS.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.label}
                                </option>
                              ))}
                            </select>
                          )}
                          <textarea
                            rows={2}
                            maxLength={LIMITS.remarksMax}
                            value={memberForm.remarks}
                            onChange={(e) =>
                              setMemberForm((prev) => ({ ...prev, remarks: e.target.value }))
                            }
                            placeholder="Remarks about self"
                            className="sm:col-span-3 px-3 py-2 text-sm bg-paper border-2 border-ink rounded-xl"
                          />
                          <div className="sm:col-span-3 flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditMemberId(null)}
                              className="btn-3d btn-3d-white px-3.5 py-1.5 text-xs font-bold rounded-xl cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={busyId === member.memberId}
                              onClick={() =>
                                void runAction(member.memberId, async () => {
                                  await onUpdateMember(member.memberId, {
                                    ...memberForm,
                                    bio:
                                      memberForm.remarks.trim().slice(0, LIMITS.memberBioMax) ||
                                      memberForm.bio,
                                  });
                                  setEditMemberId(null);
                                })
                              }
                              className="btn-3d btn-3d-teal px-4 py-1.5 text-xs font-bold rounded-xl cursor-pointer disabled:opacity-60"
                            >
                              {busyId === member.memberId ? 'Saving...' : 'Save Changes'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* PHOTOS CRUD */}
          {tab === 'photos' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onAddPhoto}
                  className="btn-3d btn-3d-coral inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Photo</span>
                </button>
              </div>
              {filteredPhotos.length === 0 ? (
                <div className="zine-card-sm rounded-xl bg-white p-8 text-center text-sm text-ink-muted">
                  No uploaded cloud photos found yet.
                </div>
              ) : (
                filteredPhotos.map((photo) => {
                  const editable = canManage(photo.authorId);
                  const isEditing = editPhotoId === photo.id;
                  return (
                    <div
                      key={photo.id}
                      className="zine-card-sm rounded-xl bg-white p-4 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row gap-4 items-start">
                        <img
                          src={photo.imageSource}
                          alt={photo.title}
                          referrerPolicy="no-referrer"
                          className="w-full sm:w-28 h-24 rounded-lg border-2 border-ink object-cover shrink-0 bg-paper-alt"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <p className="font-mono text-xs text-ink-muted">
                            {photo.category} · {photo.dateTaken} · {photo.likesCount} likes · By{' '}
                            {photo.authorName}
                          </p>
                          <h4 className="font-display text-lg font-bold text-ink truncate">
                            {photo.title}
                          </h4>
                          {photo.caption && (
                            <p className="text-xs text-ink-muted line-clamp-2">
                              {photo.caption}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onInspectPhoto(photo)}
                            className="btn-3d btn-3d-white inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownloadPhoto(photo)}
                            className="btn-3d btn-3d-mustard inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Save</span>
                          </button>
                          {editable && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditPhotoId(isEditing ? null : photo.id);
                                  setPhotoForm({
                                    title: photo.title,
                                    caption: photo.caption,
                                    category: photo.category,
                                    dateTaken: photo.dateTaken,
                                    location: photo.location,
                                  });
                                }}
                                className="btn-3d btn-3d-mint inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{isEditing ? 'Close' : 'Edit'}</span>
                              </button>
                              {confirmDeleteId === `photo-${photo.id}` ? (
                                <button
                                  type="button"
                                  disabled={busyId === photo.id}
                                  onClick={() =>
                                    void runAction(photo.id, () => onDeletePhoto(photo))
                                  }
                                  className="btn-3d btn-3d-coral inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Confirm</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(`photo-${photo.id}`)}
                                  className="btn-3d btn-3d-white inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-coral text-xs font-bold cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Delete</span>
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {isEditing && (
                        <div className="pt-4 border-t border-ink/15 grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            maxLength={LIMITS.titleMax}
                            value={photoForm.title}
                            onChange={(e) =>
                              setPhotoForm((prev) => ({ ...prev, title: e.target.value }))
                            }
                            placeholder="Title"
                            className="px-3 py-2 text-sm bg-paper border-2 border-ink rounded-xl"
                          />
                          <select
                            value={photoForm.category}
                            onChange={(e) =>
                              setPhotoForm((prev) => ({
                                ...prev,
                                category: e.target.value as PhotoCategory,
                              }))
                            }
                            className="px-3 py-2 text-sm bg-paper border-2 border-ink rounded-xl"
                          >
                            {PHOTO_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            maxLength={LIMITS.dateTakenMax}
                            value={photoForm.dateTaken}
                            onChange={(e) =>
                              setPhotoForm((prev) => ({ ...prev, dateTaken: e.target.value }))
                            }
                            placeholder="Date Stamp"
                            className="px-3 py-2 text-sm font-mono bg-paper border-2 border-ink rounded-xl"
                          />
                          <input
                            type="text"
                            maxLength={LIMITS.locationMax}
                            value={photoForm.location}
                            onChange={(e) =>
                              setPhotoForm((prev) => ({ ...prev, location: e.target.value }))
                            }
                            placeholder="Location"
                            className="px-3 py-2 text-sm bg-paper border-2 border-ink rounded-xl"
                          />
                          <textarea
                            rows={2}
                            maxLength={LIMITS.captionMax}
                            value={photoForm.caption}
                            onChange={(e) =>
                              setPhotoForm((prev) => ({ ...prev, caption: e.target.value }))
                            }
                            placeholder="Caption"
                            className="sm:col-span-2 px-3 py-2 text-sm bg-paper border-2 border-ink rounded-xl"
                          />
                          <div className="sm:col-span-2 flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditPhotoId(null)}
                              className="btn-3d btn-3d-white px-3 py-1.5 text-xs font-bold rounded-xl cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={busyId === photo.id}
                              onClick={() =>
                                void runAction(photo.id, async () => {
                                  await onUpdatePhoto(photo.id, photoForm);
                                  setEditPhotoId(null);
                                })
                              }
                              className="btn-3d btn-3d-teal px-4 py-1.5 text-xs font-bold rounded-xl cursor-pointer disabled:opacity-60"
                            >
                              {busyId === photo.id ? 'Updating...' : 'Save Changes'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* MESSAGES CRUD */}
          {tab === 'messages' && (
            <div className="space-y-4">
              {filteredMessages.length === 0 ? (
                <div className="zine-card-sm rounded-xl bg-white p-8 text-center text-sm text-ink-muted">
                  No cloud message board notes found yet.
                </div>
              ) : (
                filteredMessages.map((msg) => {
                  const editable = canManage(msg.authorId);
                  const isEditing = editMessageId === msg.id;
                  return (
                    <div
                      key={msg.id}
                      className="zine-card-sm rounded-xl bg-white p-4 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <p className="font-mono text-xs text-ink-muted">
                            {msg.mood} · By {msg.authorName} · {formatTimestamp(msg.createdAtMs)}
                          </p>
                          <h4 className="font-display text-lg font-bold text-ink">
                            {msg.title}
                          </h4>
                          <p className="text-sm text-ink-muted whitespace-pre-wrap break-words">
                            {msg.body}
                          </p>
                        </div>
                        {editable && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditMessageId(isEditing ? null : msg.id);
                                setMessageForm({
                                  title: msg.title,
                                  body: msg.body,
                                  mood: msg.mood,
                                  color: msg.color,
                                });
                              }}
                              className="btn-3d btn-3d-mint inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{isEditing ? 'Close' : 'Edit'}</span>
                            </button>
                            {confirmDeleteId === `msg-${msg.id}` ? (
                              <button
                                type="button"
                                disabled={busyId === msg.id}
                                onClick={() =>
                                  void runAction(msg.id, () => onDeleteMessage(msg))
                                }
                                className="btn-3d btn-3d-coral inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Confirm</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(`msg-${msg.id}`)}
                                className="btn-3d btn-3d-white inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-coral text-xs font-bold cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {isEditing && (
                        <div className="pt-3 border-t border-ink/15 space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <input
                              type="text"
                              maxLength={LIMITS.titleMax}
                              value={messageForm.title}
                              onChange={(e) =>
                                setMessageForm((prev) => ({ ...prev, title: e.target.value }))
                              }
                              className="px-3 py-2 text-sm bg-paper border-2 border-ink rounded-xl"
                            />
                            <select
                              value={messageForm.mood}
                              onChange={(e) =>
                                setMessageForm((prev) => ({
                                  ...prev,
                                  mood: e.target.value as MessageMood,
                                }))
                              }
                              className="px-3 py-2 text-sm bg-paper border-2 border-ink rounded-xl"
                            >
                              {MESSAGE_MOODS.map((m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              ))}
                            </select>
                            <select
                              value={messageForm.color}
                              onChange={(e) =>
                                setMessageForm((prev) => ({
                                  ...prev,
                                  color: e.target.value as NoteColor,
                                }))
                              }
                              className="px-3 py-2 text-sm bg-paper border-2 border-ink rounded-xl"
                            >
                              {NOTE_COLORS.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <textarea
                            rows={3}
                            maxLength={LIMITS.messageBodyMax}
                            value={messageForm.body}
                            onChange={(e) =>
                              setMessageForm((prev) => ({ ...prev, body: e.target.value }))
                            }
                            className="w-full px-3 py-2 text-sm bg-paper border-2 border-ink rounded-xl"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditMessageId(null)}
                              className="btn-3d btn-3d-white px-3 py-1.5 text-xs font-bold rounded-xl cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={busyId === msg.id}
                              onClick={() =>
                                void runAction(msg.id, async () => {
                                  await onUpdateMessage(msg.id, messageForm);
                                  setEditMessageId(null);
                                })
                              }
                              className="btn-3d btn-3d-teal px-4 py-1.5 text-xs font-bold rounded-xl cursor-pointer"
                            >
                              Save Note
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ACCESS & SETTINGS */}
          {tab === 'access' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Google account connection for cloud write permissions */}
              <div className="zine-card-sm rounded-xl bg-white p-5 space-y-4">
                <div className="flex items-center gap-2.5">
                  <Shield className="w-5 h-5 text-cobalt" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold text-ink">
                    Cloud Database Access
                  </h3>
                </div>
                <p className="text-sm text-ink-muted">
                  {user
                    ? `Signed in as ${user.email} (${isAdmin ? 'Admin Permissions Active' : 'Standard User'}).`
                    : 'Not connected to Google account.'}
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  {user ? (
                    <button
                      type="button"
                      onClick={() => void signOutUser()}
                      className="btn-3d btn-3d-coral inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sign Out Google</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void signInWithGoogle()}
                      disabled={signingIn}
                      className="btn-3d btn-3d-cobalt inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{signingIn ? 'Connecting...' : 'Connect Google'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleLockPanel()}
                    className="btn-3d btn-3d-mustard inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Lock Panel</span>
                  </button>
                </div>
              </div>

              {/* Backup & Export */}
              <div className="zine-card-sm rounded-xl bg-white p-5 space-y-4">
                <div className="flex items-center gap-2.5">
                  <Download className="w-5 h-5 text-teal" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold text-ink">
                    Backup & Export
                  </h3>
                </div>
                <p className="text-sm text-ink-muted">
                  Download spreadsheet or JSON snapshots of your batch records.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportFriendsCsv}
                    className="btn-3d btn-3d-cobalt inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Export Friends CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJsonBackup}
                    className="btn-3d btn-3d-plum inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl cursor-pointer"
                  >
                    <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Export JSON Backup</span>
                  </button>
                </div>
              </div>

              {/* Change Admin Password */}
              <div className="lg:col-span-2 zine-card-sm rounded-xl bg-white p-5 space-y-4">
                <div className="flex items-center gap-2.5">
                  <KeyRound className="w-5 h-5 text-coral" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold text-ink">
                    Admin Password
                  </h3>
                </div>
                {!apiAvailable ? (
                  <p className="text-sm text-ink-muted">
                    Protected via verified Google Admin sign-in on static hosting.
                  </p>
                ) : authMode === 'env' ? (
                  <p className="text-sm text-ink-muted">
                    Managed via server environment variable (`ADMIN_PASSWORD`).
                  </p>
                ) : (
                  <form
                    onSubmit={(e) => void handleChangePassword(e)}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                  >
                    <div className="space-y-1">
                      <label htmlFor="admin-cur-pwd" className="block text-xs font-bold text-ink">
                        Current Password
                      </label>
                      <input
                        id="admin-cur-pwd"
                        type="password"
                        autoComplete="current-password"
                        value={currentPwd}
                        onChange={(e) => setCurrentPwd(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-paper border-2 border-ink rounded-xl"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="admin-new-pwd" className="block text-xs font-bold text-ink">
                        New Password
                      </label>
                      <input
                        id="admin-new-pwd"
                        type="password"
                        autoComplete="new-password"
                        value={newPwd}
                        onChange={(e) => setNewPwd(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-paper border-2 border-ink rounded-xl"
                        minLength={6}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="admin-cfm-pwd" className="block text-xs font-bold text-ink">
                        Confirm Password
                      </label>
                      <input
                        id="admin-cfm-pwd"
                        type="password"
                        autoComplete="new-password"
                        value={confirmNewPwd}
                        onChange={(e) => setConfirmNewPwd(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-paper border-2 border-ink rounded-xl"
                        minLength={6}
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={pwdBusy}
                      className="btn-3d btn-3d-teal px-4 py-2 text-xs font-bold rounded-xl cursor-pointer disabled:opacity-60 h-[40px]"
                    >
                      {pwdBusy ? 'Updating...' : 'Update Password'}
                    </button>
                    {pwdMessage && (
                      <p
                        className={`sm:col-span-4 text-xs font-bold ${
                          pwdMessage.tone === 'ok' ? 'text-teal' : 'text-coral'
                        }`}
                      >
                        {pwdMessage.text}
                      </p>
                    )}
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
