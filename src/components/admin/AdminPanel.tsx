import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Database,
  ExternalLink,
  Filter,
  Globe2,
  Layers,
  ListMusic,
  LogOut,
  Music2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { MOOD_LABELS } from '../../data/themes';
import {
  addAdminInFirestore,
  bulkImportSongsToFirestore,
  createSongInFirestore,
  createThemeInFirestore,
  deleteSongFromFirestore,
  deleteSongsBatchFromFirestore,
  deleteThemeFromFirestore,
  formatFirestoreActionError,
  publishPublicCatalogSnapshot,
  removeAdminInFirestore,
  seedBuiltInThemesToFirestore,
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
import { VALID_MOODS } from '../../utils/firebaseCatalog';
import { ThemeIcon } from '../ThemeIcon';
import { AdminPlaylistImportModal } from './AdminPlaylistImportModal';
import { AdminSongModal } from './AdminSongModal';
import { AdminThemeModal } from './AdminThemeModal';
import { ModernSelect, type ModernSelectOption } from './ModernSelect';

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
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [themes, setThemes] = useState<FirestoreThemeDoc[]>([]);
  const [songs, setSongs] = useState<FirestoreSongDoc[]>([]);
  const [admins, setAdmins] = useState<FirestoreAdminUser[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0 });
  }, [activeTab]);

  const [seeding, setSeeding] = useState(false);
  const [publishingSnapshot, setPublishingSnapshot] = useState(false);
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
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importDefaultThemeId, setImportDefaultThemeId] = useState<string>('');
  const [confirmDeleteThemeId, setConfirmDeleteThemeId] = useState<string | null>(null);
  const [confirmDeleteSongId, setConfirmDeleteSongId] = useState<string | null>(null);
  const [confirmBulkClearSongs, setConfirmBulkClearSongs] = useState(false);
  const [bulkClearingSongs, setBulkClearingSongs] = useState(false);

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

  const syncPublicSnapshotQuietly = () => {
    void publishPublicCatalogSnapshot(user.uid).catch(() => {
      // Non-blocking background cache refresh
    });
  };

  const handlePublishSnapshotManually = async () => {
    setPublishingSnapshot(true);
    try {
      const res = await publishPublicCatalogSnapshot(user.uid);
      showToast(
        'ok',
        `Published 1-read edge snapshot (${res.themeCount} active themes · ${res.songCount} songs).`,
      );
    } catch (err) {
      showToast('err', formatFirestoreActionError(err, 'Failed to publish snapshot.'));
    } finally {
      setPublishingSnapshot(false);
    }
  };

  const handleSeedBuiltInThemes = async () => {
    setSeeding(true);
    try {
      const res = await seedBuiltInThemesToFirestore(user.uid);
      syncPublicSnapshotQuietly();
      if (res.themesAdded === 0) {
        showToast('ok', 'All default station themes are already synced in Firebase.');
      } else {
        showToast(
          'ok',
          `Synced ${res.themesAdded} default station themes into Firebase.`,
        );
      }
    } catch (err) {
      showToast('err', formatFirestoreActionError(err, 'Failed to sync default themes.'));
    } finally {
      setSeeding(false);
    }
  };

  const openPlaylistImporter = (preferredThemeId?: string) => {
    setImportDefaultThemeId(
      preferredThemeId ||
        (songThemeFilter !== 'all' ? songThemeFilter : '') ||
        themes[0]?.id ||
        '',
    );
    setImportModalOpen(true);
  };

  const handleBulkImportSongs = async (
    themeId: string,
    inputs: SongFormInput[],
    skipDuplicates: boolean,
  ) => {
    const res = await bulkImportSongsToFirestore(user.uid, themeId, inputs, {
      skipExistingDuplicates: skipDuplicates,
    });
    syncPublicSnapshotQuietly();
    const themeLabel = themeNameById[themeId] ?? themeId;
    if (res.addedCount === 0 && res.skippedCount > 0) {
      showToast('ok', `All ${res.skippedCount} songs were already in "${themeLabel}".`);
    } else {
      const skippedText = res.skippedCount > 0 ? ` (${res.skippedCount} duplicates skipped)` : '';
      showToast(
        'ok',
        `Imported ${res.addedCount} ${res.addedCount === 1 ? 'song' : 'songs'} into "${themeLabel}"${skippedText}.`,
      );
    }
    return res;
  };

  const handleSaveTheme = async (input: ThemeFormInput, isEdit: boolean) => {
    if (isEdit && input.id) {
      await updateThemeInFirestore(input.id, user.uid, input);
      syncPublicSnapshotQuietly();
      showToast('ok', `Updated theme "${input.name}".`);
    } else {
      await createThemeInFirestore(user.uid, input);
      syncPublicSnapshotQuietly();
      showToast('ok', `Created theme "${input.name}".`);
    }
  };

  const handleToggleThemeBlock = async (theme: FirestoreThemeDoc) => {
    try {
      await toggleThemeBlocked(theme.id, !theme.isBlocked, theme);
      syncPublicSnapshotQuietly();
      showToast(
        'ok',
        !theme.isBlocked
          ? `Blocked "${theme.name}" — hidden from public listeners.`
          : `Unblocked "${theme.name}" — now live on radio.`,
      );
    } catch (err) {
      showToast('err', formatFirestoreActionError(err, 'Failed to update theme status.'));
    }
  };

  const handleDeleteTheme = async (themeId: string) => {
    try {
      await deleteThemeFromFirestore(themeId);
      syncPublicSnapshotQuietly();
      setConfirmDeleteThemeId(null);
      showToast('ok', `Deleted theme "${themeId}" and its songs.`);
    } catch (err) {
      showToast('err', formatFirestoreActionError(err, 'Failed to delete theme.'));
    }
  };

  const handleSaveSong = async (input: SongFormInput, isEdit: boolean) => {
    if (isEdit && input.id) {
      await updateSongInFirestore(input.id, user.uid, input);
      syncPublicSnapshotQuietly();
      showToast('ok', `Updated song "${input.title}".`);
    } else {
      await createSongInFirestore(user.uid, input);
      syncPublicSnapshotQuietly();
      showToast('ok', `Added song "${input.title}" to Firebase.`);
    }
  };

  const handleToggleSongBlock = async (song: FirestoreSongDoc) => {
    try {
      await toggleSongBlocked(song.id, !song.isBlocked, song);
      syncPublicSnapshotQuietly();
      showToast(
        'ok',
        !song.isBlocked
          ? `Blocked "${song.title}" from public playback.`
          : `Unblocked "${song.title}".`,
      );
    } catch (err) {
      showToast('err', formatFirestoreActionError(err, 'Failed to update song status.'));
    }
  };

  const handleDeleteSong = async (songId: string) => {
    try {
      await deleteSongFromFirestore(songId);
      syncPublicSnapshotQuietly();
      setConfirmDeleteSongId(null);
      showToast('ok', 'Song deleted from Firebase.');
    } catch (err) {
      showToast('err', formatFirestoreActionError(err, 'Failed to delete song.'));
    }
  };

  const handleBulkClearFilteredSongs = async () => {
    if (filteredSongs.length === 0) return;
    setBulkClearingSongs(true);
    try {
      const count = await deleteSongsBatchFromFirestore(filteredSongs.map((s) => s.id));
      syncPublicSnapshotQuietly();
      setConfirmBulkClearSongs(false);
      showToast(
        'ok',
        `Cleared ${count} ${count === 1 ? 'song' : 'songs'} from Firebase Firestore.`,
      );
    } catch (err) {
      showToast('err', formatFirestoreActionError(err, 'Failed to clear songs.'));
    } finally {
      setBulkClearingSongs(false);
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
      showToast('err', formatFirestoreActionError(err, 'Could not add admin.'));
    } finally {
      setAddingAdmin(false);
    }
  };

  const navItems: Array<{
    id: AdminTab;
    label: string;
    mobileLabel: string;
    icon: typeof Activity;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Live Overview', mobileLabel: 'Live', icon: Activity },
    { id: 'themes', label: 'Themes', mobileLabel: 'Themes', icon: Layers, badge: themes.length },
    { id: 'songs', label: 'Songs Catalog', mobileLabel: 'Songs', icon: Music2, badge: songs.length },
    { id: 'security', label: 'Admin & Rules', mobileLabel: 'Rules', icon: ShieldCheck },
  ];

  const themeStatusOptions: Array<ModernSelectOption<'all' | 'active' | 'blocked'>> = useMemo(
    () => [
      { value: 'all', label: 'All Status', badge: String(themes.length) },
      { value: 'active', label: 'Active Only', badge: String(activeThemesCount) },
      { value: 'blocked', label: 'Blocked Only', badge: String(blockedThemesCount) },
    ],
    [themes.length, activeThemesCount, blockedThemesCount],
  );

  const songThemeOptions: Array<ModernSelectOption<string>> = useMemo(
    () => [
      { value: 'all', label: 'All Themes', badge: String(themes.length) },
      ...themes.map((t) => ({
        value: t.id,
        label: t.name,
        sublabel: t.hindiTitle,
        accentColor: t.accentColor,
        badge: String(songsCountByTheme[t.id]?.total ?? 0),
      })),
    ],
    [themes, songsCountByTheme],
  );

  const songLanguageOptions: Array<ModernSelectOption<string>> = useMemo(
    () => [
      { value: 'all', label: 'All Languages', badge: String(allLanguages.length) },
      ...allLanguages.map((lang) => ({ value: lang, label: lang })),
    ],
    [allLanguages],
  );

  const songMoodOptions: Array<ModernSelectOption<MoodTag | 'all'>> = useMemo(() => {
    const selectedThemeObj =
      songThemeFilter !== 'all' ? themes.find((t) => t.id === songThemeFilter) : undefined;
    const allowedMoods =
      selectedThemeObj && selectedThemeObj.moods.length > 0
        ? selectedThemeObj.moods
        : VALID_MOODS;
    return [
      { value: 'all', label: 'All Moods' },
      ...allowedMoods.map((m) => ({ value: m, label: MOOD_LABELS[m]?.label ?? m })),
    ];
  }, [songThemeFilter, themes]);

  const songStatusOptions: Array<ModernSelectOption<'all' | 'active' | 'blocked'>> = useMemo(
    () => [
      { value: 'all', label: 'All Status', badge: String(songs.length) },
      { value: 'active', label: 'Active Only', badge: String(activeSongsCount) },
      { value: 'blocked', label: 'Blocked Only', badge: String(blockedSongsCount) },
    ],
    [songs.length, activeSongsCount, blockedSongsCount],
  );

  const hasActiveSongFilters =
    songSearch.trim().length > 0 ||
    songThemeFilter !== 'all' ||
    songLanguageFilter !== 'all' ||
    songMoodFilter !== 'all' ||
    songStatusFilter !== 'all';

  const monitorThemes = useMemo(() => {
    if (themes.length > 0) return themes;
    return BUILTIN_THEMES.map((t, idx) => ({
      id: t.id,
      slug: t.slug,
      name: t.name,
      hindiTitle: t.hindiTitle,
      accentColor: t.palette.accent,
      iconId: t.iconId,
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
      className="h-[100dvh] w-full bg-[#0c0a09] text-[#fffbf5] flex flex-col lg:flex-row overflow-hidden"
      data-testid="admin-panel"
    >
      {/* Left Sidebar (Desktop >= lg) */}
      <aside className="hidden lg:flex lg:w-60 lg:shrink-0 h-full overflow-y-auto no-scrollbar flex-col border-r border-white/10 bg-[#110e0c] px-3.5 py-4 justify-between">
        <div className="space-y-5">
          <div className="px-2 flex items-center gap-2.5">
            <img
              src="/src/assets/soniclet.png"
              alt="Soniclet"
              className="w-7 h-7 rounded-lg object-cover border border-white/15 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-display font-bold tracking-tight text-white truncate">
                Soniclet Admin
              </div>
              <div className="text-[11px] text-stone-400 truncate">Kexora Broadcast</div>
            </div>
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
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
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
                    <span className="text-[11px] font-mono-tabular px-1.5 py-0.5 rounded-md bg-white/[0.05] text-stone-300">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5 pt-3.5 border-t border-white/10">
          <div className="px-2 space-y-0.5">
            <div className="text-xs font-medium text-white truncate">
              {user.displayName || 'Admin'}
            </div>
            <div className="text-[11px] text-stone-400 truncate">{user.email}</div>
            <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-amber-400">
              {adminRole}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => onBackToRadio()}
              className="w-full inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/10 text-xs font-medium text-stone-300 hover:text-white hover:bg-white/[0.04] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open Live Radio</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="w-full inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-stone-400 hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
        {/* Compact Sticky Top Header */}
        <header className="shrink-0 z-20 border-b border-white/10 bg-[#0c0a09]/94 backdrop-blur-xl px-3 sm:px-5 h-12 sm:h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => onBackToRadio()}
              className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-stone-300 hover:text-white cursor-pointer shrink-0"
              aria-label="Back to Radio"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <img
              src="/src/assets/soniclet.png"
              alt="Soniclet"
              className="lg:hidden w-6 h-6 rounded-md object-cover border border-white/15 shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-xs sm:text-base font-display font-bold text-white truncate">
                {activeTab === 'overview' && 'Live Overview'}
                {activeTab === 'themes' && 'Station Themes'}
                {activeTab === 'songs' && 'Songs Catalog'}
                {activeTab === 'security' && 'Admin & Rules'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {missingBuiltInThemeCount > 0 && (
              <button
                type="button"
                onClick={handleSeedBuiltInThemes}
                disabled={seeding}
                className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-white/12 bg-white/[0.04] text-xs font-medium text-stone-200 hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${seeding ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{seeding ? 'Syncing...' : 'Sync Defaults'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => openPlaylistImporter()}
              disabled={themes.length === 0}
              data-testid="open-playlist-import-button"
              title={
                themes.length === 0
                  ? 'Sync or create a theme first'
                  : 'Import full YouTube playlist'
              }
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-amber-500/35 bg-amber-500/10 text-amber-300 text-xs font-semibold hover:bg-amber-500/20 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45"
            >
              <ListMusic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Import Playlist</span>
              <span className="sm:hidden">Import</span>
            </button>

            {activeTab === 'themes' ? (
              <button
                type="button"
                onClick={() => {
                  setEditingTheme(null);
                  setThemeModalOpen(true);
                }}
                className="h-8 inline-flex items-center gap-1 px-2.5 sm:px-3 rounded-lg bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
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
                className="h-8 inline-flex items-center gap-1 px-2.5 sm:px-3 rounded-lg bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Add Song</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign Out"
              className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-stone-400 hover:text-rose-300 cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Area */}
        <div
          ref={scrollContainerRef}
          data-testid="admin-scroll-container"
          className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y"
        >
          {/* Compact Toast Feedback */}
          {toast && (
            <div className="px-3 sm:px-5 pt-2.5">
              <div
                role="status"
                className={`rounded-xl border px-3 py-2 text-xs font-medium flex items-center justify-between gap-2.5 ${
                  toast.kind === 'ok'
                    ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-200'
                    : 'border-rose-500/35 bg-rose-500/12 text-rose-200'
                }`}
              >
                <span className="leading-snug break-words min-w-0 flex-1">{toast.text}</span>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  className="text-[11px] text-current opacity-75 hover:opacity-100 cursor-pointer shrink-0 underline"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Workspace Viewport */}
          <main className="px-3 py-3 sm:p-5 pb-24 lg:pb-12 max-w-[1240px] w-full mx-auto space-y-3.5 sm:space-y-5">
            {/* Compact seed prompt if Firestore is missing built-in themes */}
            {!loadingCatalog && (themes.length === 0 || missingBuiltInThemeCount > 0) && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.08] p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs sm:text-sm font-semibold text-white flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>Sync {BUILTIN_THEMES.length} Default Themes to Firebase</span>
                  </div>
                  <p className="text-[11px] text-stone-300 leading-relaxed">
                    Register default station themes in Firestore so you can import playlists or add
                    songs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSeedBuiltInThemes}
                  disabled={seeding}
                  className="h-8 px-3 rounded-lg bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {seeding ? 'Syncing...' : 'Sync Default Themes'}
                </button>
              </div>
            )}

            {/* Compact banner when themes exist but catalog has 0 songs */}
            {!loadingCatalog && themes.length > 0 && songs.length === 0 && (
              <div className="rounded-xl border border-white/12 bg-[#14110f] p-3 sm:p-4 flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-semibold text-white flex items-center gap-1.5">
                    <ListMusic className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                    <span className="truncate">Catalog Ready for Playlists</span>
                  </div>
                  <p className="text-[11px] text-stone-400 truncate">
                    Import any YouTube / YT Music playlist in one click.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openPlaylistImporter()}
                  className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ListMusic className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Import</span>
                </button>
              </div>
            )}

            {/* TAB 1: LIVE OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-3.5 sm:space-y-5">
                {/* Compact 2x2 / 4-column KPI strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
                  <div className="rounded-xl border border-white/10 bg-[#14110f] px-3 py-2.5 sm:p-3.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] text-stone-400 truncate">Live Listeners</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                    </div>
                    <div className="mt-0.5 text-xl sm:text-2xl font-mono-tabular font-bold text-emerald-400 leading-tight">
                      {totalLiveListeners}
                    </div>
                    <div className="text-[10px] text-stone-500 truncate">
                      Real-time Firestore
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#14110f] px-3 py-2.5 sm:p-3.5">
                    <div className="text-[11px] text-stone-400 truncate">Active Themes</div>
                    <div className="mt-0.5 text-xl sm:text-2xl font-mono-tabular font-bold text-white leading-tight">
                      {activeThemesCount}
                    </div>
                    <div className="text-[10px] text-stone-500 truncate">
                      {blockedThemesCount} blocked · {themes.length} total
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#14110f] px-3 py-2.5 sm:p-3.5">
                    <div className="text-[11px] text-stone-400 truncate">Playable Songs</div>
                    <div className="mt-0.5 text-xl sm:text-2xl font-mono-tabular font-bold text-white leading-tight">
                      {activeSongsCount}
                    </div>
                    <div className="text-[10px] text-stone-500 truncate">
                      {allLanguages.length} languages active
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#14110f] px-3 py-2.5 sm:p-3.5">
                    <div className="text-[11px] text-stone-400 truncate">Blocked Items</div>
                    <div className="mt-0.5 text-xl sm:text-2xl font-mono-tabular font-bold text-rose-400 leading-tight">
                      {blockedSongsCount + blockedThemesCount}
                    </div>
                    <div className="text-[10px] text-stone-500 truncate">
                      {blockedThemesCount} themes · {blockedSongsCount} songs
                    </div>
                  </div>
                </div>

                {/* Compact Single-Row Live Listeners per Theme */}
                <section className="rounded-xl border border-white/10 bg-[#14110f] overflow-hidden">
                  <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 border-b border-white/10 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-xs sm:text-sm font-semibold text-white truncate">
                        Live Listeners by Station
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-[11px] font-mono-tabular text-emerald-300 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      {totalLiveListeners} online
                    </span>
                  </div>

                  <div className="divide-y divide-white/[0.06]">
                    {monitorThemes.map((t) => {
                      const count = liveCountsByTheme[t.id] ?? 0;
                      const pct = Math.round((count / maxThemeListeners) * 100);
                      const songStats = songsCountByTheme[t.id] ?? {
                        total: 0,
                        active: 0,
                        blocked: 0,
                      };
                      return (
                        <div
                          key={t.id}
                          className="px-3 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2.5 hover:bg-white/[0.02] transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1 sm:max-w-[260px]">
                            <span
                              className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: `${t.accentColor}1E`,
                                borderColor: `${t.accentColor}44`,
                                color: t.accentColor,
                              }}
                            >
                              <ThemeIcon themeId={t.id} iconId={t.iconId} className="w-4 h-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs sm:text-sm font-semibold text-white truncate flex items-center gap-1.5">
                                <span className="truncate">{t.name}</span>
                                {t.isBlocked && (
                                  <span className="px-1.5 py-0.2 rounded text-[10px] font-medium bg-rose-500/15 text-rose-400 shrink-0">
                                    Blocked
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-400 truncate">
                                <span className="font-hindi">{t.hindiTitle}</span>
                                <span className="mx-1" aria-hidden="true">
                                  ·
                                </span>
                                <span className="font-mono-tabular">{songStats.active} songs</span>
                              </div>
                            </div>
                          </div>

                          <div className="hidden sm:flex flex-1 items-center gap-3 max-w-xs">
                            <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{
                                  width: `${count > 0 ? Math.max(8, pct) : 0}%`,
                                  backgroundColor: t.accentColor,
                                }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded-md font-mono-tabular text-[11px] font-semibold ${
                                count > 0
                                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-white/[0.04] text-stone-400 border border-white/[0.06]'
                              }`}
                            >
                              {count} <span className="hidden xs:inline">live</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => onBackToRadio(t.id)}
                              title={`Open ${t.name}`}
                              aria-label={`Open ${t.name}`}
                              className="h-7 px-2 rounded-lg border border-white/10 bg-white/[0.03] inline-flex items-center gap-1 text-[11px] font-medium text-stone-300 hover:text-amber-300 hover:border-amber-500/35 transition-colors cursor-pointer shrink-0"
                            >
                              <span className="hidden sm:inline">Open</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {/* TAB 2: THEMES MANAGER */}
            {activeTab === 'themes' && (
              <div className="space-y-3">
                {/* Single-row Search + Status Filter on Mobile & Desktop */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0 sm:max-w-sm">
                    <Search
                      className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={themeSearch}
                      onChange={(e) => setThemeSearch(e.target.value)}
                      placeholder="Search themes..."
                      className="w-full h-9 pl-8 pr-3 rounded-xl bg-[#14110f] border border-white/12 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="w-36 sm:w-44 shrink-0">
                    <ModernSelect
                      value={themeStatusFilter}
                      options={themeStatusOptions}
                      onChange={setThemeStatusFilter}
                      ariaLabel="Filter themes by status"
                      sheetTitle="Filter Themes by Status"
                      icon={<Filter className="w-3.5 h-3.5" />}
                      compact
                      align="right"
                      testId="themes-status-filter"
                    />
                  </div>
                </div>

                {loadingCatalog ? (
                  <div className="rounded-xl border border-white/10 bg-[#14110f] p-6 text-center text-xs text-stone-400">
                    Loading themes from Firestore...
                  </div>
                ) : filteredThemes.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-[#14110f] p-6 text-center space-y-2">
                    <p className="text-xs font-medium text-stone-300">
                      No themes found matching your filter.
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Sync the default themes or click &ldquo;Add Theme&rdquo; to create one.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Compact Mobile Theme Cards (< md) — All 5 actions on 1 row */}
                    <div className="md:hidden space-y-2.5" data-testid="themes-mobile-list">
                      {filteredThemes.map((t) => {
                        const liveCount = liveCountsByTheme[t.id] ?? 0;
                        const sCount = songsCountByTheme[t.id] ?? {
                          total: 0,
                          active: 0,
                          blocked: 0,
                        };
                        const confirmingDelete = confirmDeleteThemeId === t.id;
                        return (
                          <div
                            key={t.id}
                            className="rounded-xl border border-white/10 bg-[#14110f] p-3 space-y-2.5"
                          >
                            {/* Top info row with inline live & song counts */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <span
                                  className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                                  style={{
                                    backgroundColor: `${t.accentColor}1E`,
                                    borderColor: `${t.accentColor}44`,
                                    color: t.accentColor,
                                  }}
                                >
                                  <ThemeIcon
                                    themeId={t.id}
                                    iconId={t.iconId}
                                    className="w-4 h-4"
                                  />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-semibold text-white truncate">
                                      {t.name}
                                    </span>
                                    {t.isBlocked ? (
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-rose-500/12 border border-rose-500/25 text-[10px] font-medium text-rose-400 shrink-0">
                                        <Ban className="w-2.5 h-2.5" aria-hidden="true" />
                                        Blocked
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-500/12 border border-emerald-500/25 text-[10px] font-medium text-emerald-400 shrink-0">
                                        <CheckCircle2 className="w-2.5 h-2.5" aria-hidden="true" />
                                        Active
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-stone-400 truncate mt-0.5">
                                    <span className="font-hindi">{t.hindiTitle}</span>
                                    <span className="mx-1" aria-hidden="true">
                                      ·
                                    </span>
                                    <span className="font-mono-tabular text-stone-500">
                                      /{t.slug}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Compact right stats pill */}
                              <div className="text-right font-mono-tabular shrink-0 bg-white/[0.03] border border-white/[0.07] rounded-lg px-2 py-1">
                                <div className="text-[11px] font-semibold text-stone-200 leading-tight">
                                  {sCount.active} <span className="text-stone-400 font-normal">songs</span>
                                </div>
                                <div className="text-[10px] text-emerald-400 leading-tight">
                                  {liveCount} live
                                </div>
                              </div>
                            </div>

                            {/* Single-row action bar */}
                            {confirmingDelete ? (
                              <div className="flex items-center gap-1.5 pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTheme(t.id)}
                                  className="flex-1 h-8 px-2.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteThemeId(null)}
                                  className="flex-1 h-8 px-2.5 rounded-lg border border-white/15 text-stone-300 text-xs cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSongThemeFilter(t.id);
                                    setActiveTab('songs');
                                  }}
                                  className="flex-1 h-8 px-2 rounded-lg border border-white/12 bg-white/[0.03] text-[11px] font-medium text-stone-200 hover:bg-white/[0.06] cursor-pointer whitespace-nowrap truncate"
                                >
                                  Songs ({sCount.total})
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openPlaylistImporter(t.id)}
                                  className="h-8 px-2.5 rounded-lg border border-amber-500/35 bg-amber-500/10 text-[11px] font-medium text-amber-300 hover:bg-amber-500/18 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                                >
                                  <ListMusic className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  <span>Import</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleThemeBlock(t)}
                                  className={`h-8 px-2.5 rounded-lg border text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                                    t.isBlocked
                                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                      : 'border-amber-500/35 bg-white/[0.02] text-amber-300'
                                  }`}
                                >
                                  {t.isBlocked ? 'Unblock' : 'Block'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingTheme(t);
                                    setThemeModalOpen(true);
                                  }}
                                  aria-label={`Edit ${t.name}`}
                                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-white/12 bg-white/[0.03] text-stone-300 hover:text-white cursor-pointer shrink-0"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteThemeId(t.id)}
                                  aria-label={`Delete ${t.name}`}
                                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-white/12 bg-white/[0.03] text-stone-400 hover:text-rose-400 cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop Table (>= md) */}
                    <div className="hidden md:block rounded-xl border border-white/10 bg-[#14110f] overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[740px]">
                        <thead>
                          <tr className="border-b border-white/10 text-[11px] font-medium text-stone-400">
                            <th className="py-2.5 px-4">Station Theme</th>
                            <th className="py-2.5 px-4">Live</th>
                            <th className="py-2.5 px-4">Songs</th>
                            <th className="py-2.5 px-4">Moods</th>
                            <th className="py-2.5 px-4">Status</th>
                            <th className="py-2.5 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06] text-xs">
                          {filteredThemes.map((t) => {
                            const liveCount = liveCountsByTheme[t.id] ?? 0;
                            const sCount = songsCountByTheme[t.id] ?? {
                              total: 0,
                              active: 0,
                              blocked: 0,
                            };
                            const confirmingDelete = confirmDeleteThemeId === t.id;
                            return (
                              <tr key={t.id} className="hover:bg-white/[0.02]">
                                <td className="py-2.5 px-4">
                                  <div className="flex items-center gap-2.5">
                                    <span
                                      className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0"
                                      style={{
                                        backgroundColor: `${t.accentColor}1E`,
                                        borderColor: `${t.accentColor}44`,
                                        color: t.accentColor,
                                      }}
                                    >
                                      <ThemeIcon
                                        themeId={t.id}
                                        iconId={t.iconId}
                                        className="w-4 h-4"
                                      />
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
                                <td className="py-2.5 px-4 font-mono-tabular text-emerald-400 font-semibold">
                                  {liveCount}
                                </td>
                                <td className="py-2.5 px-4 font-mono-tabular text-stone-300">
                                  {sCount.active} active
                                  {sCount.blocked > 0 && (
                                    <span className="text-rose-400">
                                      {' '}
                                      · {sCount.blocked} blocked
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-4 text-stone-400 max-w-[200px] truncate">
                                  {t.moods.map((m) => MOOD_LABELS[m]?.label ?? m).join(' · ')}
                                </td>
                                <td className="py-2.5 px-4">
                                  {t.isBlocked ? (
                                    <span className="inline-flex items-center gap-1 text-rose-400 font-medium">
                                      <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                                      Blocked
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                      Active
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                  {confirmingDelete ? (
                                    <div className="inline-flex items-center gap-1.5">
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
                                        onClick={() => openPlaylistImporter(t.id)}
                                        className="px-2.5 py-1 rounded-lg border border-amber-500/35 text-amber-300 hover:bg-amber-500/10 cursor-pointer"
                                      >
                                        Import
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSongThemeFilter(t.id);
                                          setActiveTab('songs');
                                        }}
                                        className="px-2.5 py-1 rounded-lg border border-white/10 text-stone-300 hover:text-white hover:bg-white/5 cursor-pointer"
                                      >
                                        Songs ({sCount.total})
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
                                        className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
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
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 3: SONGS CATALOG */}
            {activeTab === 'songs' && (
              <div className="space-y-3">
                {/* Compact Search + 2x2 / 4-col Custom Dropdown Filters */}
                <div className="space-y-2">
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={songSearch}
                      onChange={(e) => setSongSearch(e.target.value)}
                      placeholder="Search title, artist, or YouTube ID..."
                      className="w-full h-9 pl-8 pr-3 rounded-xl bg-[#14110f] border border-white/12 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 sm:gap-2">
                    <ModernSelect
                      value={songThemeFilter}
                      options={songThemeOptions}
                      onChange={setSongThemeFilter}
                      ariaLabel="Filter songs by theme"
                      sheetTitle="Filter by Station Theme"
                      icon={<Layers className="w-3.5 h-3.5" />}
                      compact
                      testId="songs-theme-filter"
                    />

                    <ModernSelect
                      value={songLanguageFilter}
                      options={songLanguageOptions}
                      onChange={setSongLanguageFilter}
                      ariaLabel="Filter songs by language"
                      sheetTitle="Filter by Language"
                      icon={<Globe2 className="w-3.5 h-3.5" />}
                      compact
                      align="right"
                      testId="songs-language-filter"
                    />

                    <ModernSelect
                      value={songMoodFilter}
                      options={songMoodOptions}
                      onChange={setSongMoodFilter}
                      ariaLabel="Filter songs by mood"
                      sheetTitle="Filter by Mood"
                      icon={<Sparkles className="w-3.5 h-3.5" />}
                      compact
                      testId="songs-mood-filter"
                    />

                    <ModernSelect
                      value={songStatusFilter}
                      options={songStatusOptions}
                      onChange={setSongStatusFilter}
                      ariaLabel="Filter songs by status"
                      sheetTitle="Filter by Status"
                      icon={<Filter className="w-3.5 h-3.5" />}
                      compact
                      align="right"
                      testId="songs-status-filter"
                    />
                  </div>

                  {(hasActiveSongFilters || filteredSongs.length > 0) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-400 pt-0.5">
                      <span className="font-mono-tabular">
                        Showing {filteredSongs.length} of {songs.length} songs
                      </span>
                      <div className="flex flex-wrap items-center gap-3">
                        {hasActiveSongFilters && (
                          <button
                            type="button"
                            onClick={() => {
                              setSongSearch('');
                              setSongThemeFilter('all');
                              setSongLanguageFilter('all');
                              setSongMoodFilter('all');
                              setSongStatusFilter('all');
                              setConfirmBulkClearSongs(false);
                            }}
                            className="text-amber-400 hover:text-amber-300 font-medium cursor-pointer"
                          >
                            Clear filters
                          </button>
                        )}

                        {filteredSongs.length > 0 &&
                          (confirmBulkClearSongs ? (
                            <div className="inline-flex items-center gap-1.5">
                              <span className="text-rose-300">
                                Delete {filteredSongs.length}{' '}
                                {hasActiveSongFilters ? 'filtered' : 'total'}?
                              </span>
                              <button
                                type="button"
                                onClick={handleBulkClearFilteredSongs}
                                disabled={bulkClearingSongs}
                                className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                              >
                                {bulkClearingSongs ? 'Clearing...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmBulkClearSongs(false)}
                                className="px-2 py-0.5 rounded-md border border-white/15 text-stone-300 text-[11px] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmBulkClearSongs(true)}
                              className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300 font-medium cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                              <span>
                                {hasActiveSongFilters
                                  ? `Clear Filtered (${filteredSongs.length})`
                                  : `Clear All (${filteredSongs.length})`}
                              </span>
                            </button>
                          ))}
                      </div>
                    </div>
                  )}
                </div>

                {loadingCatalog ? (
                  <div className="rounded-xl border border-white/10 bg-[#14110f] p-6 text-center text-xs text-stone-400">
                    Loading songs from Firestore...
                  </div>
                ) : filteredSongs.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-[#14110f] p-6 text-center space-y-3">
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-stone-200">
                        {songs.length === 0
                          ? 'No songs in Firebase yet.'
                          : 'No songs match your selected filters.'}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        Import a YouTube playlist or add songs individually.
                      </p>
                    </div>
                    {themes.length > 0 && (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => openPlaylistImporter()}
                          className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 cursor-pointer"
                        >
                          <ListMusic className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Import Playlist</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSong(null);
                            setSongModalOpen(true);
                          }}
                          className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-white/15 text-stone-200 text-xs font-medium hover:bg-white/5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Add Song</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Compact Mobile Song Cards (< md) */}
                    <div className="md:hidden space-y-2" data-testid="songs-mobile-list">
                      {filteredSongs.map((s) => {
                        const confirmingDelete = confirmDeleteSongId === s.id;
                        return (
                          <div
                            key={s.id}
                            className="rounded-xl border border-white/10 bg-[#14110f] p-2.5 space-y-2"
                          >
                            <div className="flex items-center gap-2.5">
                              <img
                                src={
                                  s.thumbnail ||
                                  `https://i.ytimg.com/vi/${s.videoId}/hqdefault.jpg`
                                }
                                alt={s.title}
                                referrerPolicy="no-referrer"
                                className="w-12 h-9 rounded-lg object-cover bg-stone-900 shrink-0 border border-white/10"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold text-white truncate">
                                  {s.title}
                                </div>
                                <div className="text-[11px] text-stone-400 truncate">
                                  {s.artist} ·{' '}
                                  <span className="font-mono-tabular">{s.durationLabel}</span>
                                </div>
                              </div>
                              {s.isBlocked ? (
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/12 border border-rose-500/25 text-[10px] font-medium text-rose-400 shrink-0">
                                  Blocked
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/12 border border-emerald-500/25 text-[10px] font-medium text-emerald-400 shrink-0">
                                  Active
                                </span>
                              )}
                            </div>

                            {confirmingDelete ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSong(s.id)}
                                  className="flex-1 h-7 px-2.5 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSongId(null)}
                                  className="flex-1 h-7 px-2.5 rounded-lg border border-white/15 text-stone-300 text-[11px] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-white/[0.06]">
                                <div className="flex items-center gap-1.5 min-w-0 text-[11px] text-stone-400 truncate">
                                  <span className="text-stone-200 font-medium truncate">
                                    {themeNameById[s.themeId] ?? s.themeId}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-amber-300 font-medium shrink-0">
                                    {s.language}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleSongBlock(s)}
                                    className={`h-7 px-2 rounded-lg border text-[11px] font-medium cursor-pointer ${
                                      s.isBlocked
                                        ? 'border-emerald-500/40 text-emerald-300'
                                        : 'border-amber-500/35 text-amber-300'
                                    }`}
                                  >
                                    {s.isBlocked ? 'Unblock' : 'Block'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSong(s);
                                      setSongModalOpen(true);
                                    }}
                                    aria-label={`Edit ${s.title}`}
                                    className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-white/12 bg-white/[0.03] text-stone-300 hover:text-white cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteSongId(s.id)}
                                    aria-label={`Delete ${s.title}`}
                                    className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-white/12 bg-white/[0.03] text-stone-400 hover:text-rose-400 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop Songs Table (>= md) */}
                    <div className="hidden md:block rounded-xl border border-white/10 bg-[#14110f] overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[860px]">
                        <thead>
                          <tr className="border-b border-white/10 text-[11px] font-medium text-stone-400">
                            <th className="py-2.5 px-4">Track</th>
                            <th className="py-2.5 px-4">Theme</th>
                            <th className="py-2.5 px-4">Language · Moods</th>
                            <th className="py-2.5 px-4">Duration</th>
                            <th className="py-2.5 px-4">Status</th>
                            <th className="py-2.5 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06] text-xs">
                          {filteredSongs.map((s) => {
                            const confirmingDelete = confirmDeleteSongId === s.id;
                            return (
                              <tr key={s.id} className="hover:bg-white/[0.02]">
                                <td className="py-2.5 px-4">
                                  <div className="flex items-center gap-2.5 max-w-[290px]">
                                    <img
                                      src={
                                        s.thumbnail ||
                                        `https://i.ytimg.com/vi/${s.videoId}/hqdefault.jpg`
                                      }
                                      alt={s.title}
                                      referrerPolicy="no-referrer"
                                      className="w-11 h-8 rounded-md object-cover bg-stone-900 shrink-0 border border-white/10"
                                    />
                                    <div className="min-w-0">
                                      <div className="font-semibold text-white truncate">
                                        {s.title}
                                      </div>
                                      <div className="text-[11px] text-stone-400 truncate">
                                        {s.artist} ·{' '}
                                        <span className="font-mono-tabular">{s.videoId}</span>
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-2.5 px-4 text-stone-200 whitespace-nowrap">
                                  {themeNameById[s.themeId] ?? s.themeId}
                                </td>
                                <td className="py-2.5 px-4 text-stone-300">
                                  <span className="font-medium text-white">{s.language}</span>
                                  <span className="mx-1.5 text-stone-500" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="text-stone-400">
                                    {s.moods.map((m) => MOOD_LABELS[m]?.label ?? m).join(', ')}
                                  </span>
                                </td>
                                <td className="py-2.5 px-4 font-mono-tabular text-stone-400">
                                  {s.durationLabel}
                                </td>
                                <td className="py-2.5 px-4">
                                  {s.isBlocked ? (
                                    <span className="inline-flex items-center gap-1 text-rose-400 font-medium">
                                      <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                                      Blocked
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                      Active
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                  {confirmingDelete ? (
                                    <div className="inline-flex items-center gap-1.5">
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
                                        className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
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
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 4: ADMIN ACCESS & SECURITY */}
            {activeTab === 'security' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-5">
                <section className="rounded-xl border border-white/10 bg-[#14110f] p-3.5 sm:p-5 space-y-3.5">
                  <div>
                    <h2 className="text-xs sm:text-sm font-semibold text-white">
                      Authorized Administrators
                    </h2>
                    <p className="text-[11px] text-stone-400 mt-0.5">
                      Firebase Project:{' '}
                      <span className="font-mono-tabular text-stone-200">{FIREBASE_PROJECT_ID}</span>
                    </p>
                  </div>

                  <div className="divide-y divide-white/[0.06] border-t border-b border-white/[0.06]">
                    {admins.length === 0 ? (
                      <div className="py-3 text-xs text-stone-400">
                        Owner account ({BOOTSTRAPPED_ADMIN_EMAIL}) is active via bootstrapped RBAC
                        rule.
                      </div>
                    ) : (
                      admins.map((a) => (
                        <div
                          key={a.uid}
                          className="py-2.5 flex items-center justify-between gap-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate">
                              {a.displayName}{' '}
                              <span className="text-stone-400 font-normal">· {a.role}</span>
                            </div>
                            <div className="text-[11px] text-stone-400 truncate">{a.email}</div>
                            <div className="text-[10px] font-mono-tabular text-stone-500 truncate">
                              UID: {a.uid}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {a.uid !== user.uid && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void toggleAdminActive(a.uid, !a.isActive)}
                                  className="px-2 py-1 rounded-lg border border-white/12 text-[11px] text-stone-300 hover:text-white cursor-pointer"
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

                  <form onSubmit={handleAddAdmin} className="space-y-2.5 pt-0.5">
                    <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <UserPlus className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                      <span>Authorize Additional Admin</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={newAdminUid}
                        onChange={(e) => setNewAdminUid(e.target.value)}
                        placeholder="Firebase User UID"
                        className="h-9 px-3 rounded-lg bg-white/[0.04] border border-white/12 text-xs font-mono-tabular text-white focus:outline-none focus:border-amber-500"
                      />
                      <input
                        type="email"
                        required
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        placeholder="Verified Google Email"
                        className="h-9 px-3 rounded-lg bg-white/[0.04] border border-white/12 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newAdminName}
                        onChange={(e) => setNewAdminName(e.target.value)}
                        placeholder="Display Name (optional)"
                        className="flex-1 h-9 px-3 rounded-lg bg-white/[0.04] border border-white/12 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="submit"
                        disabled={addingAdmin}
                        className="h-9 px-3.5 rounded-lg bg-amber-500 text-stone-950 text-xs font-semibold hover:bg-amber-400 cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        {addingAdmin ? 'Adding...' : 'Add Admin'}
                      </button>
                    </div>
                  </form>
                </section>

                <section className="rounded-xl border border-white/10 bg-[#14110f] p-3.5 sm:p-5 space-y-3.5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                    <h2 className="text-xs sm:text-sm font-semibold text-white">
                      Active Firestore Security Rules
                    </h2>
                  </div>
                  <ul className="space-y-2 text-[11px] sm:text-xs text-stone-300 leading-relaxed">
                    <li>
                      <strong className="text-white">Default-Deny Catch-All:</strong> Unknown paths
                      are strictly denied at the root rule level.
                    </li>
                    <li>
                      <strong className="text-white">Verified Admin RBAC:</strong> Only
                      Google-verified administrators can create, update, block, or delete themes,
                      songs, or snapshots.
                    </li>
                    <li>
                      <strong className="text-white">Blocked Content Isolation:</strong> Blocked
                      themes and songs are filtered out on both{' '}
                      <span className="font-mono-tabular">get</span> and{' '}
                      <span className="font-mono-tabular">list</span> for public listeners.
                    </li>
                    <li>
                      <strong className="text-white">Self-Healing Schema Integrity:</strong> Admin
                      updates normalize legacy fields while preserving immutable ownership metadata.
                    </li>
                    <li>
                      <strong className="text-white">1-Read Edge Snapshot:</strong> Public listeners
                      fetch <span className="font-mono-tabular">publicCatalog/snapshot</span> with a
                      30-minute local cache.
                    </li>
                  </ul>
                  <div className="pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={handlePublishSnapshotManually}
                      disabled={publishingSnapshot}
                      className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-amber-500/35 bg-amber-500/12 text-amber-300 text-xs font-semibold hover:bg-amber-500/20 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${publishingSnapshot ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>
                        {publishingSnapshot
                          ? 'Publishing Snapshot...'
                          : 'Publish 1-Read Cache Snapshot'}
                      </span>
                    </button>
                  </div>
                </section>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Sleek Compact Mobile Bottom Navigation Bar (< lg) — Zero Overlapping Badges */}
      <nav
        aria-label="Mobile admin navigation"
        data-testid="admin-mobile-bottom-nav"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-white/10 bg-[#110e0c]/96 backdrop-blur-xl px-2 pt-1"
        style={{ paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom))' }}
      >
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-11 flex flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500/16 text-amber-300 border border-amber-500/25'
                    : 'text-stone-400 hover:text-white border border-transparent'
                }`}
              >
                <div className="inline-flex items-center gap-1">
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`text-[9px] font-mono-tabular font-semibold px-1 py-0.2 rounded ${
                        active
                          ? 'bg-amber-500/25 text-amber-200'
                          : 'bg-white/[0.07] text-stone-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium leading-none">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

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

      <AdminPlaylistImportModal
        open={importModalOpen}
        themes={themes}
        existingSongs={songs}
        defaultThemeId={importDefaultThemeId || (themes[0]?.id ?? '')}
        onClose={() => setImportModalOpen(false)}
        onImport={handleBulkImportSongs}
      />
    </div>
  );
}
