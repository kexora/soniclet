import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Database,
  ExternalLink,
  Layers,
  LogOut,
  Music2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { MOOD_LABELS } from '../../data/themes';
import {
  addAdminInFirestore,
  createSongInFirestore,
  createThemeInFirestore,
  deleteSongFromFirestore,
  deleteThemeFromFirestore,
  removeAdminInFirestore,
  seedBuiltInLibraryToFirestore,
  subscribeAdminSongs,
  subscribeAdminThemes,
  subscribeAdminUsers,
  toggleAdminActive,
  toggleSongBlocked,
  toggleThemeBlocked,
  updateSongInFirestore,
  updateThemeInFirestore,
} from '../../firebase/catalogService';
import { BOOTSTRAPPED_ADMIN_EMAIL, FIREBASE_PROJECT_ID } from '../../firebase/config';
import { THEMES as BUILTIN_THEMES } from '../../pages/routes';
import type {
  FirestoreAdminUser,
  FirestoreSongDoc,
  FirestoreThemeDoc,
  SongFormInput,
  ThemeFormInput,
} from '../../types/firebase';
import type { MoodTag, ThemeId } from '../../types/radio';
import { extractBuiltInSongsForTheme, VALID_MOODS } from '../../utils/firebaseCatalog';
import { ThemeIcon } from '../ThemeIcon';
import { AdminSongModal } from './AdminSongModal';
import { AdminThemeModal } from './AdminThemeModal';

type AdminTab = 'overview' | 'themes' | 'songs' | 'security';

interface AdminPanelProps {
  user: User;
  adminRole: 'superadmin' | 'admin';
  liveCountsByTheme: Record<string, number>;
  totalLiveListeners: number;
  onSignOut: () => void;
  onBackToRadio: (themeId?: ThemeId) => void;
}

export function AdminPanel({
  user,
  adminRole,
  liveCountsByTheme,
  totalLiveListeners,
  onSignOut,
  onBackToRadio,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [themes, setThemes] = useState<FirestoreThemeDoc[]>([]);
  const [songs, setSongs] = useState<FirestoreSongDoc[]>([]);
  const [admins, setAdmins] = useState<FirestoreAdminUser[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Filters
  const [themeSearch, setThemeSearch] = useState('');
  const [themeStatusFilter, setThemeStatusFilter] = useState<'all' | 'active' | 'blocked'>('all');

  const [songSearch, setSongSearch] = useState('');
  const [songThemeFilter, setSongThemeFilter] = useState<string>('all');
  const [songLanguageFilter, setSongLanguageFilter] = useState<string>('all');
  const [songMoodFilter, setSongMoodFilter] = useState<MoodTag | 'all'>('all');
  const [songStatusFilter, setSongStatusFilter] = useState<'all' | 'active' | 'blocked'>('all');

  // Modals & delete confirmations
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [editingTheme, setEditingTheme] = useState<FirestoreThemeDoc | null>(null);
  const [songModalOpen, setSongModalOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<FirestoreSongDoc | null>(null);
  const [confirmDeleteThemeId, setConfirmDeleteThemeId] = useState<string | null>(null);
  const [confirmDeleteSongId, setConfirmDeleteSongId] = useState<string | null>(null);

  // Add Admin form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [addingAdmin, setAddingAdmin] = useState(false);

  const showToast = (kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  useEffect(() => {
    let themesReady = false;
    let songsReady = false;
    const markReady = () => {
      if (themesReady && songsReady) setLoadingCatalog(false);
    };

    const unsubThemes = subscribeAdminThemes(
      (rows) => {
        setThemes(rows);
        themesReady = true;
        markReady();
      },
      () => {
        themesReady = true;
        markReady();
      },
    );
    const unsubSongs = subscribeAdminSongs(
      (rows) => {
        setSongs(rows);
        songsReady = true;
        markReady();
      },
      () => {
        songsReady = true;
        markReady();
      },
    );
    const unsubAdmins = subscribeAdminUsers((rows) => {
      setAdmins(rows);
    });

    return () => {
      unsubThemes();
      unsubSongs();
      unsubAdmins();
    };
  }, []);

  const builtInTotalSongs = useMemo(
    () => BUILTIN_THEMES.reduce((acc, t) => acc + extractBuiltInSongsForTheme(t, user.uid).length, 0),
    [user.uid],
  );

  const missingBuiltInThemeCount = useMemo(() => {
    const existingIds = new Set(themes.map((t) => t.id));
    return BUILTIN_THEMES.filter((t) => !existingIds.has(t.id)).length;
  }, [themes]);

  const songsCountByTheme = useMemo(() => {
    const map: Record<string, { total: number; active: number; blocked: number }> = {};
    for (const s of songs) {
      const entry = map[s.themeId] ?? { total: 0, active: 0, blocked: 0 };
      entry.total += 1;
      if (s.isBlocked) entry.blocked += 1;
      else entry.active += 1;
      map[s.themeId] = entry;
    }
    return map;
  }, [songs]);

  const themeNameById = useMemo(
    () => Object.fromEntries(themes.map((t) => [t.id, t.name])),
    [themes],
  );

  const allLanguages = useMemo(() => {
    const set = new Set<string>();
    for (const s of songs) {
      if (s.language) set.add(s.language);
    }
    return Array.from(set).sort();
  }, [songs]);

  const filteredThemes = useMemo(() => {
    const q = themeSearch.trim().toLowerCase();
    return themes.filter((t) => {
      if (themeStatusFilter === 'active' && t.isBlocked) return false;
      if (themeStatusFilter === 'blocked' && !t.isBlocked) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.hindiTitle.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
      );
    });
  }, [themes, themeSearch, themeStatusFilter]);

  const filteredSongs = useMemo(() => {
    const q = songSearch.trim().toLowerCase();
    return songs.filter((s) => {
      if (songThemeFilter !== 'all' && s.themeId !== songThemeFilter) return false;
      if (songLanguageFilter !== 'all' && s.language !== songLanguageFilter) return false;
      if (songMoodFilter !== 'all' && !s.moods.includes(songMoodFilter)) return false;
      if (songStatusFilter === 'active' && s.isBlocked) return false;
      if (songStatusFilter === 'blocked' && !s.isBlocked) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q) ||
        s.videoId.toLowerCase().includes(q) ||
        s.language.toLowerCase().includes(q)
      );
    });
  }, [songs, songSearch, songThemeFilter, songLanguageFilter, songMoodFilter, songStatusFilter]);

  const activeThemesCount = themes.filter((t) => !t.isBlocked).length;
  const blockedThemesCount = themes.filter((t) => t.isBlocked).length;
  const activeSongsCount = songs.filter((s) => !s.isBlocked).length;
  const blockedSongsCount = songs.filter((s) => s.isBlocked).length;

  const handleSeedBuiltInLibrary = async () => {
    setSeeding(true);
    try {
      const res = await seedBuiltInLibraryToFirestore(user.uid);
      if (res.themesAdded === 0 && res.songsAdded === 0) {
        showToast('ok', 'All existing built-in themes and songs are already synced in Firebase.');
      } else {
        showToast(
          'ok',
          `Synced ${res.themesAdded} themes and ${res.songsAdded} songs into Firebase Firestore.`,
        );
      }
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to sync built-in library.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveTheme = async (input: ThemeFormInput, isEdit: boolean) => {
    if (isEdit && input.id) {
      await updateThemeInFirestore(input.id, user.uid, input);
      showToast('ok', `Updated theme "${input.name}".`);
    } else {
      await createThemeInFirestore(user.uid, input);
      showToast('ok', `Created theme "${input.name}".`);
    }
  };

  const handleToggleThemeBlock = async (theme: FirestoreThemeDoc) => {
    try {
      await toggleThemeBlocked(theme.id, !theme.isBlocked);
      showToast(
        'ok',
        !theme.isBlocked
          ? `Blocked "${theme.name}" — hidden from public listeners.`
          : `Unblocked "${theme.name}" — now live on radio.`,
      );
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to update theme status.');
    }
  };

  const handleDeleteTheme = async (themeId: string) => {
    try {
      await deleteThemeFromFirestore(themeId);
      setConfirmDeleteThemeId(null);
      showToast('ok', `Deleted theme "${themeId}" and its songs.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to delete theme.');
    }
  };

  const handleSaveSong = async (input: SongFormInput, isEdit: boolean) => {
    if (isEdit && input.id) {
      await updateSongInFirestore(input.id, user.uid, input);
      showToast('ok', `Updated song "${input.title}".`);
    } else {
      await createSongInFirestore(user.uid, input);
      showToast('ok', `Added song "${input.title}" to Firebase.`);
    }
  };

  const handleToggleSongBlock = async (song: FirestoreSongDoc) => {
    try {
      await toggleSongBlocked(song.id, !song.isBlocked);
      showToast(
        'ok',
        !song.isBlocked
          ? `Blocked "${song.title}" from public playback.`
          : `Unblocked "${song.title}".`,
      );
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to update song status.');
    }
  };

  const handleDeleteSong = async (songId: string) => {
    try {
      await deleteSongFromFirestore(songId);
      setConfirmDeleteSongId(null);
      showToast('ok', 'Song deleted from Firebase.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to delete song.');
    }
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setAddingAdmin(true);
    try {
      await addAdminInFirestore(newAdminUid, newAdminEmail, newAdminName, 'admin');
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      showToast('ok', 'Added authorized admin account.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Could not add admin.');
    } finally {
      setAddingAdmin(false);
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof Activity; badge?: number }> = [
    { id: 'overview', label: 'Live Overview', icon: Activity },
    { id: 'themes', label: 'Themes', icon: Layers, badge: themes.length },
    { id: 'songs', label: 'Songs Catalog', icon: Music2, badge: songs.length },
    { id: 'security', label: 'Admin & Rules', icon: ShieldCheck },
  ];

  // Combine Firestore themes + built-in fallback list for the Live Listener Monitor
  const monitorThemes = useMemo(() => {
    if (themes.length > 0) return themes;
    return BUILTIN_THEMES.map((t, idx) => ({
      id: t.id,
      slug: t.slug,
      name: t.name,
      hindiTitle: t.hindiTitle,
      accentColor: t.palette.accent,
      isBlocked: false,
      sortOrder: idx,
    }));
  }, [themes]);

  const maxThemeListeners = Math.max(
    1,
    ...monitorThemes.map((t) => liveCountsByTheme[t.id] ?? 0),
  );

  return (
    <div
      className="min-h-[100dvh] w-full bg-[#0c0a09] text-[#fffbf5] flex flex-col lg:flex-row"
      data-testid="admin-panel"
    >
      {/* Left Sidebar (Desktop) */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 flex-col border-r border-white/10 bg-[#110e0c] px-4 py-5 justify-between">
        <div className="space-y-6">
          <div className="px-2 space-y-1">
            <div className="text-base font-display font-bold tracking-tight text-white">
              Soniclet Admin
            </div>
            <div className="text-xs text-stone-400">Kexora Broadcast Control</div>
          </div>

          <nav className="space-y-1" aria-label="Admin navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      : 'text-stone-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && (
                    <span className="text-xs font-mono-tabular text-stone-400">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-white/10">
          <div className="px-2 space-y-0.5">
            <div className="text-xs font-medium text-white truncate">{user.displayName || 'Admin'}</div>
            <div className="text-[11px] text-stone-400 truncate">{user.email}</div>
            <div className="text-[11px] text-amber-400 capitalize">{adminRole}</div>
          </div>

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => onBackToRadio()}
              className="w-full inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-white/10 text-xs font-medium text-stone-300 hover:text-white hover:bg-white/[0.04] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open Live Radio</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="w-full inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-stone-400 hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0c0a09]/92 backdrop-blur-xl px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onBackToRadio()}
              className="lg:hidden p-2 rounded-lg border border-white/10 text-stone-300 hover:text-white cursor-pointer"
              aria-label="Back to Radio"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="text-xs text-stone-400 flex items-center gap-1.5">
                <span>Soniclet</span>
                <span aria-hidden="true">/</span>
                <span className="text-stone-200">
                  {navItems.find((n) => n.id === activeTab)?.label}
                </span>
              </div>
              <h1 className="text-base sm:text-lg font-display font-bold text-white truncate">
                {activeTab === 'overview' && 'Live Broadcast Overview'}
                {activeTab === 'themes' && 'Station Themes Manager'}
                {activeTab === 'songs' && 'Songs, Languages & Moods Catalog'}
                {activeTab === 'security' && 'Admin Access & Security Rules'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleSeedBuiltInLibrary}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-xl border border-white/12 bg-white/[0.03] text-xs font-medium text-stone-200 hover:bg-white/[0.07] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${seeding ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">
                {seeding ? 'Syncing...' : 'Sync Built-in Library'}
              </span>
              <span className="sm:hidden">{seeding ? '...' : 'Sync'}</span>
            </button>

            {activeTab === 'themes' ? (
              <button
                type="button"
                onClick={() => {
                  setEditingTheme(null);
                  setThemeModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Theme</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditingSong(null);
                  setSongModalOpen(true);
                }}
                disabled={themes.length === 0}
                title={themes.length === 0 ? 'Sync or create a theme first' : 'Add new song'}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Song</span>
              </button>
            )}
          </div>
        </header>

        {/* Mobile Tab Strip */}
        <div className="lg:hidden flex items-center gap-1 px-3 py-2 border-b border-white/10 bg-[#110e0c] overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'bg-amber-500 text-stone-950 font-semibold' : 'text-stone-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onSignOut}
            className="ml-auto px-2.5 py-1.5 rounded-lg text-xs text-rose-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign Out
          </button>
        </div>

        {/* Toast feedback */}
        {toast && (
          <div className="px-4 sm:px-6 pt-4">
            <div
              role="status"
              className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 ${
                toast.kind === 'ok'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-current opacity-70 hover:opacity-100 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1280px] w-full mx-auto space-y-6">
          {/* Prompt to seed built-in library if Firestore is empty or missing built-ins */}
          {!loadingCatalog && (themes.length === 0 || missingBuiltInThemeCount > 0) && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.07] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-white flex items-center gap-2">
                  <Database className="w-4 h-4 text-amber-400" aria-hidden="true" />
                  <span>Import All Existing Soniclet Themes &amp; Songs into Firebase</span>
                </div>
                <p className="text-xs text-stone-300 leading-relaxed">
                  Push all {BUILTIN_THEMES.length} existing stations and {builtInTotalSongs} songs
                  (with language &amp; mood tags) into Firestore so you can edit, block, or delete any
                  existing track live. Existing edits are never overwritten.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSeedBuiltInLibrary}
                disabled={seeding}
                className="px-4 py-2.5 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {seeding ? 'Syncing Library...' : 'Sync Existing Library Now'}
              </button>
            </div>
          )}

          {/* TAB 1: LIVE OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 4-column KPI strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="rounded-xl border border-white/10 bg-[#14110f] p-4 space-y-1">
                  <div className="text-xs text-stone-400">Live Listeners Now</div>
                  <div className="text-2xl sm:text-3xl font-mono-tabular font-bold text-emerald-400">
                    {totalLiveListeners}
                  </div>
                  <div className="text-[11px] text-stone-500">Dynamic Firestore presence</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#14110f] p-4 space-y-1">
                  <div className="text-xs text-stone-400">Active Themes</div>
                  <div className="text-2xl sm:text-3xl font-mono-tabular font-bold text-white">
                    {activeThemesCount}
                  </div>
                  <div className="text-[11px] text-stone-500">
                    {blockedThemesCount} blocked · {themes.length} synced
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#14110f] p-4 space-y-1">
                  <div className="text-xs text-stone-400">Playable Songs</div>
                  <div className="text-2xl sm:text-3xl font-mono-tabular font-bold text-white">
                    {activeSongsCount}
                  </div>
                  <div className="text-[11px] text-stone-500">
                    {allLanguages.length} languages in catalog
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#14110f] p-4 space-y-1">
                  <div className="text-xs text-stone-400">Blocked Items</div>
                  <div className="text-2xl sm:text-3xl font-mono-tabular font-bold text-rose-400">
                    {blockedSongsCount + blockedThemesCount}
                  </div>
                  <div className="text-[11px] text-stone-500">
                    {blockedThemesCount} themes · {blockedSongsCount} songs
                  </div>
                </div>
              </div>

              {/* Live Listeners per Theme Breakdown */}
              <section className="rounded-2xl border border-white/10 bg-[#14110f] overflow-hidden">
                <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Live Listeners by Theme (Real-Time)
                    </h2>
                    <p className="text-xs text-stone-400">
                      Accurate per-station listener telemetry synced live from Firestore.
                    </p>
                  </div>
                  <span className="text-xs font-mono-tabular text-emerald-400">
                    {totalLiveListeners} total online
                  </span>
                </div>

                <div className="divide-y divide-white/[0.06]">
                  {monitorThemes.map((t) => {
                    const count = liveCountsByTheme[t.id] ?? 0;
                    const pct = Math.round((count / maxThemeListeners) * 100);
                    const songStats = songsCountByTheme[t.id] ?? { total: 0, active: 0, blocked: 0 };
                    return (
                      <div
                        key={t.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0 sm:w-64">
                          <span
                            className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: `${t.accentColor}1E`,
                              borderColor: `${t.accentColor}44`,
                              color: t.accentColor,
                            }}
                          >
                            <ThemeIcon themeId={t.id} className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-white truncate flex items-center gap-2">
                              <span>{t.name}</span>
                              {t.isBlocked && (
                                <span className="text-[11px] font-medium text-rose-400">Blocked</span>
                              )}
                            </div>
                            <div className="text-xs text-stone-400 truncate">
                              <span className="font-hindi">{t.hindiTitle}</span>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span className="font-mono-tabular">{songStats.active} active songs</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex-1 flex items-center gap-3">
                          <div className="flex-1 h-2 rounded-full bg-white/[0.06] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${count > 0 ? Math.max(6, pct) : 0}%`,
                                backgroundColor: t.accentColor,
                              }}
                            />
                          </div>
                          <span className="w-24 text-right font-mono-tabular text-xs font-semibold text-stone-200">
                            {count} {count === 1 ? 'listener' : 'listeners'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onBackToRadio(t.id)}
                          className="inline-flex items-center gap-1.5 text-xs text-stone-400 hover:text-amber-300 transition-colors cursor-pointer shrink-0"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: THEMES MANAGER */}
          {activeTab === 'themes' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search
                    className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={themeSearch}
                    onChange={(e) => setThemeSearch(e.target.value)}
                    placeholder="Search themes..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#14110f] border border-white/12 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="inline-flex items-center p-1 rounded-xl bg-[#14110f] border border-white/10 text-xs">
                  {(['all', 'active', 'blocked'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setThemeStatusFilter(status)}
                      className={`px-3 py-1.5 rounded-lg capitalize cursor-pointer transition-colors ${
                        themeStatusFilter === status
                          ? 'bg-amber-500 text-stone-950 font-semibold'
                          : 'text-stone-400 hover:text-white'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#14110f] overflow-x-auto">
                {loadingCatalog ? (
                  <div className="p-8 text-center text-sm text-stone-400">
                    Loading themes from Firestore...
                  </div>
                ) : filteredThemes.length === 0 ? (
                  <div className="p-10 text-center space-y-3">
                    <p className="text-sm text-stone-300">No themes found in Firebase matching your filter.</p>
                    <p className="text-xs text-stone-500">
                      Click &ldquo;Sync Built-in Library&rdquo; to import all 7 existing stations or create a new theme.
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse min-w-[760px]">
                    <thead>
                      <tr className="border-b border-white/10 text-[11px] font-medium text-stone-400">
                        <th className="py-3 px-4">Station Theme</th>
                        <th className="py-3 px-4">Live</th>
                        <th className="py-3 px-4">Songs</th>
                        <th className="py-3 px-4">Moods</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] text-xs">
                      {filteredThemes.map((t) => {
                        const liveCount = liveCountsByTheme[t.id] ?? 0;
                        const sCount = songsCountByTheme[t.id] ?? { total: 0, active: 0, blocked: 0 };
                        const confirmingDelete = confirmDeleteThemeId === t.id;
                        return (
                          <tr key={t.id} className="hover:bg-white/[0.02]">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <span
                                  className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0"
                                  style={{
                                    backgroundColor: `${t.accentColor}1E`,
                                    borderColor: `${t.accentColor}44`,
                                    color: t.accentColor,
                                  }}
                                >
                                  <ThemeIcon themeId={t.id} className="w-4 h-4" />
                                </span>
                                <div>
                                  <div className="font-semibold text-white">
                                    {t.name}{' '}
                                    <span className="font-hindi font-normal text-stone-400">
                                      · {t.hindiTitle}
                                    </span>
                                  </div>
                                  <div className="text-[11px] font-mono-tabular text-stone-500">
                                    /{t.slug} · {t.isBuiltIn ? 'Built-in' : 'Custom'}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono-tabular text-emerald-400 font-semibold">
                              {liveCount}
                            </td>
                            <td className="py-3 px-4 font-mono-tabular text-stone-300">
                              {sCount.active} active
                              {sCount.blocked > 0 && (
                                <span className="text-rose-400"> · {sCount.blocked} blocked</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-stone-400 max-w-[200px] truncate">
                              {t.moods.map((m) => MOOD_LABELS[m]?.label ?? m).join(' · ')}
                            </td>
                            <td className="py-3 px-4">
                              {t.isBlocked ? (
                                <span className="inline-flex items-center gap-1.5 text-rose-400 font-medium">
                                  <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                                  Blocked
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  Active
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              {confirmingDelete ? (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteTheme(t.id)}
                                    className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    Confirm Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteThemeId(null)}
                                    className="px-2.5 py-1 rounded-lg border border-white/15 text-stone-300 text-[11px] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSongThemeFilter(t.id);
                                      setActiveTab('songs');
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg border border-white/10 text-stone-300 hover:text-white hover:bg-white/5 cursor-pointer"
                                  >
                                    Songs
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingTheme(t);
                                      setThemeModalOpen(true);
                                    }}
                                    aria-label={`Edit ${t.name}`}
                                    className="p-1.5 rounded-lg border border-white/10 text-stone-300 hover:text-white hover:bg-white/5 cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleThemeBlock(t)}
                                    className={`px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                                      t.isBlocked
                                        ? 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10'
                                        : 'border-amber-500/35 text-amber-300 hover:bg-amber-500/10'
                                    }`}
                                  >
                                    {t.isBlocked ? 'Unblock' : 'Block'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteThemeId(t.id)}
                                    aria-label={`Delete ${t.name}`}
                                    className="p-1.5 rounded-lg border border-white/10 text-stone-400 hover:text-rose-400 hover:border-rose-500/30 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: SONGS CATALOG */}
          {activeTab === 'songs' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search
                    className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={songSearch}
                    onChange={(e) => setSongSearch(e.target.value)}
                    placeholder="Search title, artist, or YouTube ID..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#14110f] border border-white/12 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <select
                  aria-label="Filter songs by theme"
                  value={songThemeFilter}
                  onChange={(e) => setSongThemeFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#14110f] border border-white/12 text-xs text-stone-200 focus:outline-none focus:border-amber-500"
                >
                  <option value="all">All Themes ({themes.length})</option>
                  {themes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter songs by language"
                  value={songLanguageFilter}
                  onChange={(e) => setSongLanguageFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#14110f] border border-white/12 text-xs text-stone-200 focus:outline-none focus:border-amber-500"
                >
                  <option value="all">All Languages</option>
                  {allLanguages.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter songs by mood"
                  value={songMoodFilter}
                  onChange={(e) => setSongMoodFilter(e.target.value as MoodTag | 'all')}
                  className="px-3 py-2 rounded-xl bg-[#14110f] border border-white/12 text-xs text-stone-200 focus:outline-none focus:border-amber-500"
                >
                  <option value="all">All Moods</option>
                  {VALID_MOODS.map((m) => (
                    <option key={m} value={m}>
                      {MOOD_LABELS[m].label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter songs by status"
                  value={songStatusFilter}
                  onChange={(e) =>
                    setSongStatusFilter(e.target.value as 'all' | 'active' | 'blocked')
                  }
                  className="px-3 py-2 rounded-xl bg-[#14110f] border border-white/12 text-xs text-stone-200 focus:outline-none focus:border-amber-500"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active Only</option>
                  <option value="blocked">Blocked Only</option>
                </select>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#14110f] overflow-x-auto">
                {loadingCatalog ? (
                  <div className="p-8 text-center text-sm text-stone-400">
                    Loading songs from Firestore...
                  </div>
                ) : filteredSongs.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <p className="text-sm text-stone-300">No songs match your filters.</p>
                    <p className="text-xs text-stone-500">
                      Sync the built-in library or click &ldquo;Add Song&rdquo; to publish a new track.
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse min-w-[880px]">
                    <thead>
                      <tr className="border-b border-white/10 text-[11px] font-medium text-stone-400">
                        <th className="py-3 px-4">Track</th>
                        <th className="py-3 px-4">Theme</th>
                        <th className="py-3 px-4">Language · Moods</th>
                        <th className="py-3 px-4">Duration</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] text-xs">
                      {filteredSongs.map((s) => {
                        const confirmingDelete = confirmDeleteSongId === s.id;
                        return (
                          <tr key={s.id} className="hover:bg-white/[0.02]">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3 max-w-[290px]">
                                <img
                                  src={s.thumbnail || `https://i.ytimg.com/vi/${s.videoId}/hqdefault.jpg`}
                                  alt={s.title}
                                  referrerPolicy="no-referrer"
                                  className="w-11 h-8 rounded-md object-cover bg-stone-900 shrink-0 border border-white/10"
                                />
                                <div className="min-w-0">
                                  <div className="font-semibold text-white truncate">{s.title}</div>
                                  <div className="text-[11px] text-stone-400 truncate">
                                    {s.artist} · <span className="font-mono-tabular">{s.videoId}</span>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-stone-200 whitespace-nowrap">
                              {themeNameById[s.themeId] ?? s.themeId}
                            </td>
                            <td className="py-3 px-4 text-stone-300">
                              <span className="font-medium text-white">{s.language}</span>
                              <span className="mx-1.5 text-stone-500" aria-hidden="true">·</span>
                              <span className="text-stone-400">
                                {s.moods.map((m) => MOOD_LABELS[m]?.label ?? m).join(', ')}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono-tabular text-stone-400">
                              {s.durationLabel}
                            </td>
                            <td className="py-3 px-4">
                              {s.isBlocked ? (
                                <span className="inline-flex items-center gap-1.5 text-rose-400 font-medium">
                                  <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                                  Blocked
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  Active
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              {confirmingDelete ? (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSong(s.id)}
                                    className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteSongId(null)}
                                    className="px-2.5 py-1 rounded-lg border border-white/15 text-stone-300 text-[11px] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSong(s);
                                      setSongModalOpen(true);
                                    }}
                                    aria-label={`Edit ${s.title}`}
                                    className="p-1.5 rounded-lg border border-white/10 text-stone-300 hover:text-white hover:bg-white/5 cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleSongBlock(s)}
                                    className={`px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                                      s.isBlocked
                                        ? 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10'
                                        : 'border-amber-500/35 text-amber-300 hover:bg-amber-500/10'
                                    }`}
                                  >
                                    {s.isBlocked ? 'Unblock' : 'Block'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteSongId(s.id)}
                                    aria-label={`Delete ${s.title}`}
                                    className="p-1.5 rounded-lg border border-white/10 text-stone-400 hover:text-rose-400 hover:border-rose-500/30 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: ADMIN ACCESS & SECURITY */}
          {activeTab === 'security' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="rounded-2xl border border-white/10 bg-[#14110f] p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-white">Authorized Administrators</h2>
                  <p className="text-xs text-stone-400 mt-0.5">
                    Firebase Project: <span className="font-mono-tabular text-stone-200">{FIREBASE_PROJECT_ID}</span>
                  </p>
                </div>

                <div className="divide-y divide-white/[0.06] border-t border-b border-white/[0.06]">
                  {admins.length === 0 ? (
                    <div className="py-4 text-xs text-stone-400">
                      Owner account ({BOOTSTRAPPED_ADMIN_EMAIL}) is active via bootstrapped RBAC rule.
                    </div>
                  ) : (
                    admins.map((a) => (
                      <div key={a.uid} className="py-3 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">
                            {a.displayName}{' '}
                            <span className="text-stone-400 font-normal">· {a.role}</span>
                          </div>
                          <div className="text-stone-400 truncate">{a.email}</div>
                          <div className="text-[11px] font-mono-tabular text-stone-500 truncate">
                            UID: {a.uid}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {a.uid !== user.uid && (
                            <>
                              <button
                                type="button"
                                onClick={() => void toggleAdminActive(a.uid, !a.isActive)}
                                className="px-2.5 py-1 rounded-lg border border-white/12 text-stone-300 hover:text-white cursor-pointer"
                              >
                                {a.isActive ? 'Disable' : 'Enable'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void removeAdminInFirestore(a.uid)}
                                aria-label={`Remove admin ${a.email}`}
                                className="p-1.5 rounded-lg border border-white/12 text-stone-400 hover:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleAddAdmin} className="space-y-3 pt-1">
                  <div className="text-xs font-semibold text-white flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-amber-400" aria-hidden="true" />
                    <span>Authorize Additional Admin</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      value={newAdminUid}
                      onChange={(e) => setNewAdminUid(e.target.value)}
                      placeholder="Firebase User UID"
                      className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/12 text-xs font-mono-tabular text-white focus:outline-none focus:border-amber-500"
                    />
                    <input
                      type="email"
                      required
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      placeholder="Verified Google Email"
                      className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/12 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="text"
                      value={newAdminName}
                      onChange={(e) => setNewAdminName(e.target.value)}
                      placeholder="Display Name (optional)"
                      className="flex-1 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/12 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="submit"
                      disabled={addingAdmin}
                      className="px-4 py-2 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 cursor-pointer disabled:opacity-50"
                    >
                      {addingAdmin ? 'Adding...' : 'Add Admin'}
                    </button>
                  </div>
                </form>
              </section>

              <section className="rounded-2xl border border-white/10 bg-[#14110f] p-5 space-y-4">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-white">Active Firestore Security Rules</h2>
                </div>
                <ul className="space-y-2.5 text-xs text-stone-300 leading-relaxed">
                  <li>
                    <strong className="text-white">Default-Deny Catch-All:</strong> Every unknown path
                    is denied at the root rule level.
                  </li>
                  <li>
                    <strong className="text-white">Strict Admin RBAC + Verified Email:</strong> Only
                    Google-verified administrators can create, edit, block, or delete themes, songs,
                    or admin records. Public users cannot modify catalog data even if they inspect
                    network requests.
                  </li>
                  <li>
                    <strong className="text-white">Blocked Content Isolation:</strong> Blocked themes
                    and songs are denied on both <span className="font-mono-tabular">get</span> and{' '}
                    <span className="font-mono-tabular">list</span> for non-admin clients.
                  </li>
                  <li>
                    <strong className="text-white">Anti-Shadow-Field &amp; Relational Integrity:</strong>{' '}
                    Every write validates exact key sets, string/array bounds, server timestamps, and
                    verifies the parent theme exists before adding a song.
                  </li>
                </ul>
              </section>
            </div>
          )}
        </main>
      </div>

      <AdminThemeModal
        open={themeModalOpen}
        editingTheme={editingTheme}
        defaultSortOrder={themes.length}
        onClose={() => setThemeModalOpen(false)}
        onSubmit={handleSaveTheme}
      />

      <AdminSongModal
        open={songModalOpen}
        editingSong={editingSong}
        themes={themes}
        defaultThemeId={songThemeFilter !== 'all' ? songThemeFilter : (themes[0]?.id ?? '')}
        defaultSortOrder={songs.length}
        onClose={() => setSongModalOpen(false)}
        onSubmit={handleSaveSong}
      />
    </div>
  );
}
