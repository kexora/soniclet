import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  Filter,
  GitBranch,
  Layers,
  ListMusic,
  LogOut,
  Music2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { MOOD_LABELS } from '../../data/themes';
import { THEMES as BUILTIN_THEMES } from '../../pages/routes';
import type {
  CatalogSongEntry,
  CatalogThemeEntry,
  SongFormInput,
  ThemeFormInput,
} from '../../types/catalog';
import type { MoodTag, ThemeId } from '../../types/radio';
import {
  AdminApiError,
  fetchAdminCatalog,
  formatAdminError,
  mutateAdminCatalog,
  type AdminSessionResponse,
  type AdminStorageMode,
} from '../../utils/adminApi';
import { entryToCompactSong, VALID_MOODS } from '../../utils/catalogEngine';
import { ThemeIcon } from '../ThemeIcon';
import { AdminPlaylistImportModal } from './AdminPlaylistImportModal';
import { AdminSongModal } from './AdminSongModal';
import { AdminThemeModal } from './AdminThemeModal';
import { ModernSelect, type ModernSelectOption } from './ModernSelect';

type AdminTab = 'overview' | 'themes' | 'songs' | 'security';

interface AdminPanelProps {
  session: AdminSessionResponse;
  liveCountsByTheme: Record<string, number>;
  totalLiveListeners: number;
  onSignOut: () => void;
  onSessionExpired: () => void;
  onBackToRadio: (themeId?: ThemeId) => void;
}

export function AdminPanel({
  session,
  liveCountsByTheme,
  totalLiveListeners,
  onSignOut,
  onSessionExpired,
  onBackToRadio,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [themes, setThemes] = useState<CatalogThemeEntry[]>([]);
  const [songs, setSongs] = useState<CatalogSongEntry[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [refreshingCatalog, setRefreshingCatalog] = useState(false);

  const [githubConfigured, setGithubConfigured] = useState(session.githubConfigured);
  const [repoName, setRepoName] = useState<string | null>(session.repo);
  const [branchName, setBranchName] = useState(session.branch);
  const [storageMode, setStorageMode] = useState<AdminStorageMode>(session.storageMode);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0 });
  }, [activeTab]);

  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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
  const [editingTheme, setEditingTheme] = useState<CatalogThemeEntry | null>(null);
  const [songModalOpen, setSongModalOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<CatalogSongEntry | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importDefaultThemeId, setImportDefaultThemeId] = useState<string>('');
  const [confirmDeleteThemeId, setConfirmDeleteThemeId] = useState<string | null>(null);
  const [confirmDeleteSongId, setConfirmDeleteSongId] = useState<string | null>(null);
  const [confirmBulkClearSongs, setConfirmBulkClearSongs] = useState(false);
  const [bulkClearingSongs, setBulkClearingSongs] = useState(false);

  const showToast = useCallback((kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const loadCatalog = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingCatalog(true);
      else setRefreshingCatalog(true);
      try {
        const res = await fetchAdminCatalog();
        setThemes(res.themes);
        setSongs(res.songs);
        setGithubConfigured(res.githubConfigured);
        setRepoName(res.repo);
        setBranchName(res.branch);
        setStorageMode(res.storageMode);
      } catch (err) {
        if (err instanceof AdminApiError && err.status === 401) {
          onSessionExpired();
          return;
        }
        showToast('err', formatAdminError(err, 'Failed to load catalog.'));
      } finally {
        setLoadingCatalog(false);
        setRefreshingCatalog(false);
      }
    },
    [onSessionExpired, showToast],
  );

  useEffect(() => {
    void loadCatalog(false);
  }, [loadCatalog]);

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

  const runMutation = async (
    payload: Parameters<typeof mutateAdminCatalog>[0],
    options?: { silentSuccessToast?: boolean },
  ) => {
    try {
      const res = await mutateAdminCatalog(payload);
      setThemes(res.themes);
      setSongs(res.songs);
      setGithubConfigured(res.githubConfigured);
      setRepoName(res.repo);
      setBranchName(res.branch);
      setStorageMode(res.storageMode);
      if (!options?.silentSuccessToast && res.message) {
        showToast('ok', res.message);
      }
      return res;
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        onSessionExpired();
      }
      throw err;
    }
  };

  const handleSeedBuiltInThemes = async () => {
    setSeeding(true);
    try {
      await runMutation({ action: 'sync-defaults' });
    } catch (err) {
      showToast('err', formatAdminError(err, 'Failed to sync default themes.'));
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
    const res = await runMutation({
      action: 'bulk-import-songs',
      themeId,
      songs: inputs,
      skipDuplicates,
    });
    return {
      addedCount: res.addedCount ?? 0,
      skippedCount: res.skippedCount ?? 0,
    };
  };

  const handleSaveTheme = async (input: ThemeFormInput, isEdit: boolean) => {
    await runMutation({ action: 'save-theme', theme: input, isEdit });
  };

  const handleToggleThemeBlock = async (theme: CatalogThemeEntry) => {
    try {
      await runMutation({
        action: 'toggle-theme-block',
        themeId: theme.id,
        isBlocked: !theme.isBlocked,
      });
    } catch (err) {
      showToast('err', formatAdminError(err, 'Failed to update theme status.'));
    }
  };

  const handleDeleteTheme = async (themeId: string) => {
    try {
      await runMutation({ action: 'delete-theme', themeId });
      setConfirmDeleteThemeId(null);
    } catch (err) {
      showToast('err', formatAdminError(err, 'Failed to delete theme.'));
    }
  };

  const handleSaveSong = async (
    input: SongFormInput,
    isEdit: boolean,
    previousThemeId?: string,
  ) => {
    await runMutation({
      action: 'save-song',
      song: input,
      isEdit,
      previousThemeId,
    });
  };

  const handleToggleSongBlock = async (song: CatalogSongEntry) => {
    try {
      await runMutation({
        action: 'toggle-song-block',
        themeId: song.themeId,
        videoId: song.videoId,
        isBlocked: !song.isBlocked,
      });
    } catch (err) {
      showToast('err', formatAdminError(err, 'Failed to update song status.'));
    }
  };

  const handleDeleteSong = async (song: CatalogSongEntry) => {
    try {
      await runMutation({
        action: 'delete-song',
        themeId: song.themeId,
        videoId: song.videoId,
      });
      setConfirmDeleteSongId(null);
    } catch (err) {
      showToast('err', formatAdminError(err, 'Failed to delete song.'));
    }
  };

  const handleBulkClearFilteredSongs = async () => {
    if (filteredSongs.length === 0) return;
    setBulkClearingSongs(true);
    try {
      await runMutation({
        action: 'bulk-delete-songs',
        targets: filteredSongs.map((s) => ({ themeId: s.themeId, videoId: s.videoId })),
      });
      setConfirmBulkClearSongs(false);
    } catch (err) {
      showToast('err', formatAdminError(err, 'Failed to clear songs.'));
    } finally {
      setBulkClearingSongs(false);
    }
  };

  const handleCopyCategoryJson = async (themeId: string) => {
    const targetTheme = themes.find((t) => t.id === themeId);
    const list = songs.filter((s) => s.themeId === themeId).map(entryToCompactSong);
    const jsonText = JSON.stringify(list, null, 2);
    try {
      await navigator.clipboard.writeText(jsonText);
      setCopiedKey(themeId);
      showToast(
        'ok',
        `Copied compact JSON for ${targetTheme?.name ?? themeId} (${list.length} songs).`,
      );
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === themeId ? null : prev));
      }, 2000);
    } catch {
      showToast('err', 'Clipboard access denied by browser.');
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
    { id: 'security', label: 'GitHub & Sync', mobileLabel: 'GitHub', icon: GitBranch },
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

  const storageLabel =
    storageMode === 'github'
      ? `GitHub · ${repoName ?? 'connected'}`
      : storageMode === 'local-and-github'
        ? `Local + GitHub (${repoName})`
        : storageMode === 'local-disk'
          ? 'Local public/catalog/ disk'
          : 'Static Read-Only Preview';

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
              <div className="text-[11px] text-stone-400 truncate">JSON + GitHub Sync</div>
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
              {session.adminId}
            </div>
            <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-amber-400 truncate">
              {storageLabel}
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
            <div className="min-w-0 flex items-center gap-2">
              <h1 className="text-xs sm:text-base font-display font-bold text-white truncate">
                {activeTab === 'overview' && (
                  <>
                    <span className="sm:hidden">Overview</span>
                    <span className="hidden sm:inline">Live Overview</span>
                  </>
                )}
                {activeTab === 'themes' && (
                  <>
                    <span className="sm:hidden">Themes</span>
                    <span className="hidden sm:inline">Station Themes</span>
                  </>
                )}
                {activeTab === 'songs' && (
                  <>
                    <span className="sm:hidden">Songs</span>
                    <span className="hidden sm:inline">Songs Catalog</span>
                  </>
                )}
                {activeTab === 'security' && (
                  <>
                    <span className="sm:hidden">GitHub</span>
                    <span className="hidden sm:inline">GitHub &amp; Security</span>
                  </>
                )}
              </h1>
              <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-white/10 bg-white/[0.03] text-[10px] font-mono-tabular text-stone-300 shrink-0">
                <GitBranch className="w-3 h-3 text-amber-400" aria-hidden="true" />
                <span>{storageLabel}</span>
              </span>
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

          <main className="px-3 py-3 sm:p-5 pb-24 lg:pb-12 max-w-[1240px] w-full mx-auto space-y-3.5 sm:space-y-5">
            {storageMode === 'static-readonly' && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.08] p-3 text-xs text-amber-200 flex items-center justify-between gap-2">
                <span>
                  Read-only mode: configure <span className="font-mono-tabular">GITHUB_TOKEN</span> and{' '}
                  <span className="font-mono-tabular">GITHUB_REPO</span> in Cloudflare Pages to commit edits directly to GitHub.
                </span>
              </div>
            )}

            {!loadingCatalog && (themes.length === 0 || missingBuiltInThemeCount > 0) && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.08] p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs sm:text-sm font-semibold text-white flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>Sync {BUILTIN_THEMES.length} Default Themes to Catalog</span>
                  </div>
                  <p className="text-[11px] text-stone-300 leading-relaxed">
                    Register missing default station categories in{' '}
                    <span className="font-mono-tabular">public/catalog/themes.json</span>.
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

            {/* TAB 1: LIVE OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-3.5 sm:space-y-5">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
                  <div className="rounded-xl border border-white/10 bg-[#14110f] px-3 py-2.5 sm:p-3.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] text-stone-400 truncate">Live Listeners</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                    </div>
                    <div className="mt-0.5 text-xl sm:text-2xl font-mono-tabular font-bold text-emerald-400 leading-tight">
                      {totalLiveListeners}
                    </div>
                    <div className="text-[10px] text-stone-500 truncate">Active room count</div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#14110f] px-3 py-2.5 sm:p-3.5">
                    <div className="text-[11px] text-stone-400 truncate">Active Themes</div>
                    <div className="mt-0.5 text-xl sm:text-2xl font-mono-tabular font-bold text-white leading-tight">
                      {activeThemesCount}
                    </div>
                    <div className="text-[10px] text-stone-500 truncate">
                      {blockedThemesCount} blocked · {themes.length} JSON files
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

                <section className="rounded-xl border border-white/10 bg-[#14110f] overflow-hidden">
                  <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 border-b border-white/10 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-xs sm:text-sm font-semibold text-white truncate">
                        Stations &amp; Per-Category JSON Catalog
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
                          <div className="flex items-center gap-2.5 min-w-0 flex-1 sm:max-w-[360px]">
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
                                <span className="mx-1" aria-hidden="true">·</span>
                                <span className="font-mono-tabular text-stone-300">
                                  {songStats.active} songs
                                </span>
                                <span className="hidden sm:inline font-mono-tabular text-stone-500">
                                  {' '}· songs/{t.slug}.json
                                </span>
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
                    Loading themes from catalog...
                  </div>
                ) : filteredThemes.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-[#14110f] p-6 text-center space-y-2">
                    <p className="text-xs font-medium text-stone-300">
                      No themes found matching your filter.
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Sync default themes or click &ldquo;Add Theme&rdquo; to create a new category.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Mobile Cards (< md) */}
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
                                    <span className="mx-1" aria-hidden="true">·</span>
                                    <span className="font-mono-tabular text-stone-500">
                                      songs/{t.slug}.json
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="text-right font-mono-tabular shrink-0 bg-white/[0.03] border border-white/[0.07] rounded-lg px-2 py-1">
                                <div className="text-[11px] font-semibold text-stone-200 leading-tight">
                                  {sCount.active} <span className="text-stone-400 font-normal">songs</span>
                                </div>
                                <div className="text-[10px] text-emerald-400 leading-tight">
                                  {liveCount} live
                                </div>
                              </div>
                            </div>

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
                                  onClick={() => openPlaylistImporter(t.id)}
                                  className="flex-1 h-8 px-2 rounded-lg border border-amber-500/35 bg-amber-500/10 text-amber-300 text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <ListMusic className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  <span>Import</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleThemeBlock(t)}
                                  className={`h-8 px-2.5 rounded-lg border text-[11px] font-medium cursor-pointer shrink-0 ${
                                    t.isBlocked
                                      ? 'border-emerald-500/40 text-emerald-300'
                                      : 'border-amber-500/35 text-amber-300'
                                  }`}
                                >
                                  {t.isBlocked ? 'Unblock' : 'Block'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleCopyCategoryJson(t.id)}
                                  aria-label={`Copy ${t.slug}.json`}
                                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-white/10 text-stone-300 hover:text-white cursor-pointer shrink-0"
                                >
                                  {copiedKey === t.id ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingTheme(t);
                                    setThemeModalOpen(true);
                                  }}
                                  aria-label={`Edit ${t.name}`}
                                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-white/10 text-stone-300 hover:text-white cursor-pointer shrink-0"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteThemeId(t.id)}
                                  aria-label={`Delete ${t.name}`}
                                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-white/10 text-stone-400 hover:text-rose-400 cursor-pointer shrink-0"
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
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-stone-400">
                            <th className="py-3 px-4 font-semibold">Theme</th>
                            <th className="py-3 px-4 font-semibold">JSON File</th>
                            <th className="py-3 px-4 font-semibold">Moods</th>
                            <th className="py-3 px-4 font-semibold">Songs</th>
                            <th className="py-3 px-4 font-semibold">Live</th>
                            <th className="py-3 px-4 font-semibold">Status</th>
                            <th className="py-3 px-4 font-semibold text-right">Actions</th>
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
                                <td className="py-3 px-4">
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
                                    <div className="min-w-0">
                                      <div className="font-semibold text-white">{t.name}</div>
                                      <div className="text-[11px] text-stone-400 font-hindi">
                                        {t.hindiTitle}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3 px-4 font-mono-tabular text-[11px] text-stone-400">
                                  songs/{t.slug}.json
                                </td>
                                <td className="py-3 px-4 text-stone-300 max-w-[200px] truncate">
                                  {t.moods.map((m) => MOOD_LABELS[m]?.label ?? m).join(', ')}
                                </td>
                                <td className="py-3 px-4 font-mono-tabular text-stone-200">
                                  {sCount.active}{' '}
                                  <span className="text-stone-500">({sCount.blocked} blk)</span>
                                </td>
                                <td className="py-3 px-4 font-mono-tabular text-emerald-400">
                                  {liveCount}
                                </td>
                                <td className="py-3 px-4">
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
                                <td className="py-3 px-4 text-right whitespace-nowrap">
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
                                        className="px-2.5 py-1 rounded-lg border border-amber-500/35 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 cursor-pointer inline-flex items-center gap-1"
                                      >
                                        <ListMusic className="w-3 h-3" aria-hidden="true" />
                                        <span>Import</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => void handleCopyCategoryJson(t.id)}
                                        title={`Copy compact ${t.slug}.json`}
                                        aria-label={`Copy ${t.slug}.json`}
                                        className="p-1.5 rounded-lg border border-white/10 text-stone-300 hover:text-white hover:bg-white/5 cursor-pointer"
                                      >
                                        {copiedKey === t.id ? (
                                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                                        ) : (
                                          <Copy className="w-3.5 h-3.5" />
                                        )}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onBackToRadio(t.id)}
                                        title={`Open /${t.slug}`}
                                        aria-label={`Open /${t.slug}`}
                                        className="p-1.5 rounded-lg border border-white/10 text-stone-300 hover:text-amber-300 hover:bg-white/5 cursor-pointer"
                                      >
                                        <ExternalLink className="w-3.5 h-3.5" />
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
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[180px] sm:max-w-xs">
                    <Search
                      className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={songSearch}
                      onChange={(e) => setSongSearch(e.target.value)}
                      placeholder="Search title, artist, videoId..."
                      className="w-full h-9 pl-8 pr-3 rounded-xl bg-[#14110f] border border-white/12 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="w-40 shrink-0">
                    <ModernSelect
                      value={songThemeFilter}
                      options={songThemeOptions}
                      onChange={(v) => {
                        setSongThemeFilter(v);
                        setSongMoodFilter('all');
                      }}
                      ariaLabel="Filter by theme"
                      sheetTitle="Select Theme"
                      compact
                      testId="songs-theme-filter"
                    />
                  </div>

                  <div className="w-36 shrink-0">
                    <ModernSelect
                      value={songLanguageFilter}
                      options={songLanguageOptions}
                      onChange={setSongLanguageFilter}
                      ariaLabel="Filter by language"
                      sheetTitle="Select Language"
                      compact
                      testId="songs-language-filter"
                    />
                  </div>

                  <div className="w-32 shrink-0">
                    <ModernSelect
                      value={songMoodFilter}
                      options={songMoodOptions}
                      onChange={setSongMoodFilter}
                      ariaLabel="Filter by mood"
                      sheetTitle="Select Mood"
                      compact
                      testId="songs-mood-filter"
                    />
                  </div>

                  <div className="w-32 shrink-0">
                    <ModernSelect
                      value={songStatusFilter}
                      options={songStatusOptions}
                      onChange={setSongStatusFilter}
                      ariaLabel="Filter by status"
                      sheetTitle="Select Status"
                      compact
                      align="right"
                      testId="songs-status-filter"
                    />
                  </div>

                  {songThemeFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => void handleCopyCategoryJson(songThemeFilter)}
                      className="h-9 px-3 rounded-xl border border-white/12 bg-white/[0.03] text-xs font-medium text-stone-200 hover:bg-white/[0.08] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {copiedKey === songThemeFilter ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>Copy JSON</span>
                    </button>
                  )}

                  {filteredSongs.length > 0 && (
                    confirmBulkClearSongs ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={bulkClearingSongs}
                          onClick={handleBulkClearFilteredSongs}
                          className="h-9 px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {bulkClearingSongs
                            ? 'Clearing...'
                            : `Confirm Clear (${filteredSongs.length})`}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmBulkClearSongs(false)}
                          className="h-9 px-2.5 rounded-xl border border-white/15 text-stone-300 text-xs cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmBulkClearSongs(true)}
                        className="h-9 px-3 rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-300 text-xs font-medium hover:bg-rose-500/20 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          Clear {hasActiveSongFilters ? `(${filteredSongs.length})` : 'All'}
                        </span>
                      </button>
                    )
                  )}
                </div>

                {loadingCatalog ? (
                  <div className="rounded-xl border border-white/10 bg-[#14110f] p-6 text-center text-xs text-stone-400">
                    Loading songs catalog...
                  </div>
                ) : filteredSongs.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-[#14110f] p-6 text-center space-y-2">
                    <p className="text-xs font-medium text-stone-300">
                      No songs found matching your filters.
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Import a YouTube playlist or add a single track to create compact JSON entries.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Mobile Song Cards (< md) */}
                    <div className="md:hidden space-y-2" data-testid="songs-mobile-list">
                      {filteredSongs.map((s) => {
                        const confirmingDelete = confirmDeleteSongId === s.id;
                        return (
                          <div
                            key={s.id}
                            className="rounded-xl border border-white/10 bg-[#14110f] p-3 space-y-2"
                          >
                            <div className="flex items-center gap-2.5">
                              <img
                                src={s.thumbnail}
                                alt={s.title}
                                referrerPolicy="no-referrer"
                                className="w-12 h-9 rounded-lg object-cover bg-stone-900 border border-white/10 shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-white truncate">
                                    {s.title}
                                  </span>
                                  <span className="text-[10px] font-mono-tabular text-stone-400 shrink-0">
                                    {s.durationLabel}
                                  </span>
                                </div>
                                <div className="text-[11px] text-stone-400 truncate">
                                  {s.artist} · {themeNameById[s.themeId] ?? s.themeId}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <div className="text-[10px] text-stone-400 truncate">
                                <span className="text-stone-200 font-medium">{s.language}</span>
                                {' · '}
                                {s.moods.map((m) => MOOD_LABELS[m]?.label ?? m).join(', ')}
                              </div>

                              {confirmingDelete ? (
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSong(s)}
                                    className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteSongId(null)}
                                    className="px-2 py-1 rounded-lg border border-white/15 text-stone-300 text-[11px] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSong(s);
                                      setSongModalOpen(true);
                                    }}
                                    aria-label={`Edit ${s.title}`}
                                    className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-white/10 text-stone-300 hover:text-white cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleSongBlock(s)}
                                    className={`h-7 px-2 rounded-lg border text-[11px] cursor-pointer ${
                                      s.isBlocked
                                        ? 'border-emerald-500/40 text-emerald-300'
                                        : 'border-amber-500/35 text-amber-300'
                                    }`}
                                  >
                                    {s.isBlocked ? 'Unblock' : 'Block'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteSongId(s.id)}
                                    aria-label={`Delete ${s.title}`}
                                    className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-white/10 text-stone-400 hover:text-rose-400 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop Song Table (>= md) */}
                    <div className="hidden md:block rounded-xl border border-white/10 bg-[#14110f] overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-stone-400">
                            <th className="py-3 px-4 font-semibold">Song</th>
                            <th className="py-3 px-4 font-semibold">Theme</th>
                            <th className="py-3 px-4 font-semibold">Language &amp; Moods</th>
                            <th className="py-3 px-4 font-semibold">Duration</th>
                            <th className="py-3 px-4 font-semibold">Status</th>
                            <th className="py-3 px-4 font-semibold text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06] text-xs">
                          {filteredSongs.map((s) => {
                            const confirmingDelete = confirmDeleteSongId === s.id;
                            return (
                              <tr key={s.id} className="hover:bg-white/[0.02]">
                                <td className="py-2.5 px-4">
                                  <div className="flex items-center gap-2.5 max-w-[260px]">
                                    <img
                                      src={s.thumbnail}
                                      alt={s.title}
                                      referrerPolicy="no-referrer"
                                      className="w-11 h-8 rounded-md object-cover bg-stone-900 border border-white/10 shrink-0"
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
                                  <span className="mx-1.5 text-stone-500" aria-hidden="true">·</span>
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
                                        onClick={() => handleDeleteSong(s)}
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

            {/* TAB 4: GITHUB & SECURITY */}
            {activeTab === 'security' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-5">
                <section className="rounded-xl border border-white/10 bg-[#14110f] p-3.5 sm:p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <GitBranch className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                      <h2 className="text-xs sm:text-sm font-semibold text-white">
                        GitHub Repository Sync
                      </h2>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono-tabular font-semibold ${
                        githubConfigured
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-500/12 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {githubConfigured ? 'CONNECTED' : storageMode.toUpperCase()}
                    </span>
                  </div>

                  <dl className="grid grid-cols-2 gap-2.5 text-xs border-y border-white/[0.07] py-3">
                    <div>
                      <dt className="text-[11px] text-stone-400">Repository</dt>
                      <dd className="font-mono-tabular text-white truncate">
                        {repoName || 'Not set (local mode)'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-stone-400">Branch</dt>
                      <dd className="font-mono-tabular text-white">{branchName}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-stone-400">Signed In Admin</dt>
                      <dd className="font-mono-tabular text-amber-300">{session.adminId}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-stone-400">Catalog Layout</dt>
                      <dd className="font-mono-tabular text-stone-200">
                        1 file per category
                      </dd>
                    </div>
                  </dl>

                  <p className="text-[11px] sm:text-xs text-stone-300 leading-relaxed">
                    Every theme or song edit commits directly to{' '}
                    <span className="font-mono-tabular text-white">public/catalog/themes.json</span>{' '}
                    and{' '}
                    <span className="font-mono-tabular text-white">
                      public/catalog/songs/&lt;slug&gt;.json
                    </span>{' '}
                    using the GitHub Contents API, automatically triggering a Cloudflare Pages rebuild.
                  </p>

                  <div className="pt-1 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void loadCatalog(true)}
                      disabled={refreshingCatalog}
                      className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-amber-500/35 bg-amber-500/12 text-amber-300 text-xs font-semibold hover:bg-amber-500/20 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${refreshingCatalog ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{refreshingCatalog ? 'Reloading...' : 'Reload From Origin / GitHub'}</span>
                    </button>
                  </div>
                </section>

                <section className="rounded-xl border border-white/10 bg-[#14110f] p-3.5 sm:p-5 space-y-3.5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                    <h2 className="text-xs sm:text-sm font-semibold text-white">
                      Cloudflare Pages Security Model
                    </h2>
                  </div>
                  <ul className="space-y-2 text-[11px] sm:text-xs text-stone-300 leading-relaxed">
                    <li>
                      <strong className="text-white">Zero Client Secrets:</strong> No passwords,
                      GitHub tokens, or API keys are ever bundled into the frontend JavaScript.
                    </li>
                    <li>
                      <strong className="text-white">Constant-Time Auth + HMAC Cookies:</strong>{' '}
                      <span className="font-mono-tabular">/api/admin/login</span> verifies{' '}
                      <span className="font-mono-tabular">ADMIN_ID</span> &amp;{' '}
                      <span className="font-mono-tabular">ADMIN_PASSWORD</span> via Web Crypto HMAC
                      and issues signed <span className="font-mono-tabular">HttpOnly</span> cookies.
                    </li>
                    <li>
                      <strong className="text-white">Strict Path Allowlist:</strong> Server functions
                      only ever read or write{' '}
                      <span className="font-mono-tabular">public/catalog/themes.json</span> and{' '}
                      <span className="font-mono-tabular">public/catalog/songs/*.json</span>.
                    </li>
                    <li>
                      <strong className="text-white">Zero Database Billing:</strong> Public listeners
                      fetch static CDN JSON files directly with zero database quotas or credit cards.
                    </li>
                  </ul>
                </section>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Compact Mobile Bottom Nav (< lg) */}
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
