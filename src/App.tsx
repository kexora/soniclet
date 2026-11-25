import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AdminRouteContainer } from './components/admin/AdminRouteContainer';
import { NetworkStatusToast } from './components/NetworkStatusToast';
import { PlayerDock } from './components/PlayerDock';
import { RainAtmosphere } from './components/RainAtmosphere';
import { ThemeArtwork } from './components/ThemeArtwork';
import { TopBar } from './components/TopBar';
import { YouTubePlayerEngine, type YouTubePlayerHandle } from './components/YouTubePlayerEngine';
import { DEFAULT_PREFERENCES } from './data/themes';
import {
  clearLocalCatalogCache,
  fetchPublicCatalogCached,
  readLocalCatalogCache,
} from './firebase/catalogService';
import { useThemePresence } from './hooks/useThemePresence';
import { InfoPageView, getCopyrightYearRange } from './pages/info/InfoPages';
import {
  THEMES,
  THEME_MAP,
  THEME_PAGE_MAP,
  StationPageView,
  getStaticPageRoutePath,
  getThemeRoutePath,
  isAdminRoutePath,
  parseStaticPageFromLocation,
  parseThemeIdFromLocation,
  type StaticPageId,
} from './pages/registry';
import type { FirestoreSongDoc, FirestoreThemeDoc } from './types/firebase';
import type {
  MoodTag,
  ThemeConfig,
  ThemeId,
  ThemePagePlaylistConfig,
  ThemePlaylistSlot,
  UserPreferences,
  UserStationSession,
} from './types/radio';
import { mergePublicCatalog } from './utils/firebaseCatalog';
import {
  getLocalizedMood,
  getLocalizedThemeCopy,
  getUiStrings,
  loadUiLocale,
  localizeLanguageName,
  saveUiLocale,
  type UiLocale,
} from './utils/i18n';
import { getMoodAdjustedPalette, getMoodOverlayTint } from './utils/moodPalette';
import {
  buildPlaylistOverrideMap,
  clearLocalPagePlaylistConfig,
  resolveThemeEffectivePlaylist,
  saveLocalPagePlaylistConfig,
} from './utils/pagePlaylists';
import { getAvailableLanguages } from './utils/playlistParser';
import {
  evaluateNetworkSnapshot,
  subscribeToNetworkMonitor,
  type NetworkConnectionSnapshot,
  type NetworkHealthKind,
} from './utils/networkMonitor';
import {
  LEGACY_ACTIVE_THEME_KEY,
  USER_SESSION_STORAGE_KEY,
  getStoredThemeFilter,
  loadUserStationSession,
  saveUserStationSession,
} from './utils/sessionStorage';
import { playThemeSfx } from './utils/sfx';
import {
  buildShareStationPayload,
  shareStationLink,
  syncDocumentSeo,
} from './utils/seo';
import {
  filterTracksDynamically,
  getAvailableMoodsForTracks,
  recordThemeFeedback,
  shuffleTracksForListener,
} from './utils/themeEngine';

const PREFS_STORAGE_KEY = 'desi-radio-preferences-v1';
const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(
  /\/+$/,
  '',
);

function isJsonResponse(res: Response): boolean {
  return res.ok && (res.headers.get('content-type') ?? '').includes('application/json');
}

function loadStoredPreferences(): UserPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      // Auto-switch is strictly disabled — playback always stays locked to the user's selected theme & language
      autoSwitchEnabled: false,
      shuffleEnabled: true,
      timeSlots: {
        ...DEFAULT_PREFERENCES.timeSlots,
        ...(parsed.timeSlots ?? {}),
      },
      themeAffinities: {
        ...DEFAULT_PREFERENCES.themeAffinities,
        ...(parsed.themeAffinities ?? {}),
      },
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function loadInitialPageConfigs(): Partial<Record<ThemeId, ThemePagePlaylistConfig>> {
  return {};
}

export interface InitialBootState {
  isAdmin: boolean;
  staticPage: StaticPageId | null;
  themeId: ThemeId;
  hasExplicitRoute: boolean;
  hasStoredPreference: boolean;
  isCustomTheme: boolean;
  pendingRoutePath: string | null;
  pendingRouteSearch: string;
  session: UserStationSession;
  language: string | 'all';
  mood: MoodTag | 'all';
  preferences: UserPreferences;
  uiLocale: UiLocale;
}

function hasStoredThemeInLocalStorage(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(
      window.localStorage.getItem(USER_SESSION_STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_ACTIVE_THEME_KEY),
    );
  } catch {
    return false;
  }
}

export function resolveInitialBootState(): InitialBootState {
  const session = loadUserStationSession();
  const hasStoredPreference = hasStoredThemeInLocalStorage();
  const preferences = loadStoredPreferences();
  const uiLocale = loadUiLocale();

  if (typeof window === 'undefined') {
    const filter = getStoredThemeFilter(session, session.lastThemeId);
    return {
      isAdmin: false,
      staticPage: null,
      themeId: session.lastThemeId,
      hasExplicitRoute: false,
      hasStoredPreference: false,
      isCustomTheme: !THEME_MAP[session.lastThemeId],
      pendingRoutePath: null,
      pendingRouteSearch: '',
      session,
      language: filter.language,
      mood: filter.mood,
      preferences,
      uiLocale,
    };
  }

  if (isAdminRoutePath(window.location.pathname)) {
    const savedFilter = getStoredThemeFilter(session, session.lastThemeId);
    return {
      isAdmin: true,
      staticPage: null,
      themeId: session.lastThemeId,
      hasExplicitRoute: false,
      hasStoredPreference,
      isCustomTheme: !THEME_MAP[session.lastThemeId],
      pendingRoutePath: null,
      pendingRouteSearch: '',
      session,
      language: savedFilter.language,
      mood: savedFilter.mood,
      preferences,
      uiLocale,
    };
  }

  const staticPage = parseStaticPageFromLocation(window.location.pathname);
  if (staticPage) {
    const savedFilter = getStoredThemeFilter(session, session.lastThemeId);
    return {
      isAdmin: false,
      staticPage,
      themeId: session.lastThemeId,
      hasExplicitRoute: true,
      hasStoredPreference,
      isCustomTheme: !THEME_MAP[session.lastThemeId],
      pendingRoutePath: null,
      pendingRouteSearch: '',
      session,
      language: savedFilter.language,
      mood: savedFilter.mood,
      preferences,
      uiLocale,
    };
  }

  const rawPathname = window.location.pathname;
  const rawSearch = window.location.search;
  const routeThemeId = parseThemeIdFromLocation(rawPathname, rawSearch);
  const hasUnresolvedCustomPath =
    !routeThemeId && rawPathname.replace(/^\/+|\/+$/g, '').length > 0;
  const hasExplicitRoute = Boolean(routeThemeId || hasUnresolvedCustomPath);
  const initialThemeId = routeThemeId ?? session.lastThemeId;
  const isCustomTheme = !THEME_MAP[initialThemeId] || hasUnresolvedCustomPath;

  if (!hasUnresolvedCustomPath) {
    const canonicalPath = getThemeRoutePath(initialThemeId);
    if (rawPathname !== canonicalPath || rawSearch) {
      window.history.replaceState({ themeId: initialThemeId }, '', canonicalPath);
    }
  }

  const nextSession: UserStationSession = {
    lastThemeId: initialThemeId,
    byTheme: session.byTheme,
  };
  saveUserStationSession(nextSession);

  const savedFilter = getStoredThemeFilter(nextSession, initialThemeId);
  return {
    isAdmin: false,
    staticPage: null,
    themeId: initialThemeId,
    hasExplicitRoute,
    hasStoredPreference,
    isCustomTheme,
    pendingRoutePath: hasUnresolvedCustomPath ? rawPathname : null,
    pendingRouteSearch: hasUnresolvedCustomPath ? rawSearch : '',
    session: nextSession,
    language: savedFilter.language,
    mood: savedFilter.mood,
    preferences,
    uiLocale,
  };
}

export default function App() {
  // Wait for localStorage theme & session preferences to be fully read before rendering
  // the initial view (useLayoutEffect runs synchronously before first paint — zero flicker).
  const [bootState, setBootState] = useState<InitialBootState | null>(null);

  useLayoutEffect(() => {
    setBootState(resolveInitialBootState());
  }, []);

  if (!bootState) {
    return (
      <div
        data-testid="boot-loading-gate"
        className="h-[100dvh] w-full overflow-hidden"
        style={{ backgroundColor: '#0F0B0A' }}
        aria-busy="true"
      />
    );
  }

  return <SonicletRadioApp bootState={bootState} />;
}

function SonicletRadioApp({ bootState }: { bootState: InitialBootState }) {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(bootState.isAdmin);
  const [activeStaticPage, setActiveStaticPage] = useState<StaticPageId | null>(
    bootState.staticPage,
  );
  const [activeThemeId, setActiveThemeId] = useState<ThemeId>(bootState.themeId);
  const [userSession, setUserSession] = useState<UserStationSession>(bootState.session);
  const [selectedLanguage, setSelectedLanguage] = useState<string | 'all'>(bootState.language);
  const [selectedMood, setSelectedMood] = useState<MoodTag | 'all'>(bootState.mood);
  const [uiLocale, setUiLocale] = useState<UiLocale>(bootState.uiLocale);

  // Ultra-low-read Firebase catalog (0 reads from 30-min browser cache, 1 read via publicCatalog/snapshot)
  const initialCachedCatalog = useMemo(() => readLocalCatalogCache(false), []);
  const [firestoreThemes, setFirestoreThemes] = useState<FirestoreThemeDoc[]>(
    () => initialCachedCatalog?.themes ?? [],
  );
  const [firestoreSongs, setFirestoreSongs] = useState<FirestoreSongDoc[]>(
    () => initialCachedCatalog?.songs ?? [],
  );
  const [firestoreThemesLoaded, setFirestoreThemesLoaded] = useState<boolean>(() =>
    Boolean(initialCachedCatalog),
  );
  const [firestoreSongsLoaded, setFirestoreSongsLoaded] = useState<boolean>(() =>
    Boolean(initialCachedCatalog),
  );
  const [customThemeWaitExpired, setCustomThemeWaitExpired] = useState<boolean>(
    () => !bootState.isCustomTheme,
  );
  const pendingCustomRouteResolvedRef = useRef(!bootState.pendingRoutePath);
  const autoPickedAvailableThemeRef = useRef(false);
  const autoStartTriggeredRef = useRef(false);
  const playerEngineRef = useRef<YouTubePlayerHandle | null>(null);

  const [preferences, setPreferences] = useState<UserPreferences>(bootState.preferences);
  const [pagePlaylistConfigs, setPagePlaylistConfigs] = useState<
    Partial<Record<ThemeId, ThemePagePlaylistConfig>>
  >(loadInitialPageConfigs);
  const [hasApiKeyOnServer, setHasApiKeyOnServer] = useState(false);

  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [tracksPlayedInTheme, setTracksPlayedInTheme] = useState(1);
  const [shuffleEpoch, setShuffleEpoch] = useState(0);
  const avoidFirstTrackIdRef = useRef<string | undefined>(undefined);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPlayerBuffering, setIsPlayerBuffering] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [volume, setVolume] = useState(82);
  const [seekTargetSec, setSeekTargetSec] = useState<number | null>(null);
  const [, setYtReady] = useState(false);

  // Network health monitor (offline / slow connection toast & blur overlay)
  const [networkSnapshot, setNetworkSnapshot] = useState<NetworkConnectionSnapshot>(() =>
    evaluateNetworkSnapshot(),
  );
  const [sustainedSlowBuffering, setSustainedSlowBuffering] = useState(false);
  const [networkDismissed, setNetworkDismissed] = useState(false);
  const [showRecoveredToast, setShowRecoveredToast] = useState(false);
  const prevNetworkKindRef = useRef<NetworkHealthKind>(networkSnapshot.kind);
  const recoveredTimerRef = useRef<number | null>(null);

  const [autoSwitchBanner, setAutoSwitchBanner] = useState<string | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const [sfxPulse, setSfxPulse] = useState(false);
  const [rainEnabled, setRainEnabled] = useState(false);

  // Safety timeout so custom Firestore theme boot hydration never stalls offline
  useEffect(() => {
    if (customThemeWaitExpired || firestoreThemesLoaded) return;
    const timer = window.setTimeout(() => {
      setCustomThemeWaitExpired(true);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [customThemeWaitExpired, firestoreThemesLoaded]);

  // Subscribe to browser online/offline and Network Information API changes
  useEffect(() => {
    return subscribeToNetworkMonitor((snapshot) => {
      setNetworkSnapshot(snapshot);
    });
  }, []);

  // Detect slow network when player stays buffering continuously for > 6.5 seconds
  useEffect(() => {
    if (!isPlayerBuffering || !isPlaying || networkSnapshot.kind === 'offline') {
      setSustainedSlowBuffering(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setSustainedSlowBuffering(true);
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [isPlayerBuffering, isPlaying, networkSnapshot.kind]);

  const effectiveNetworkStatus: NetworkHealthKind =
    networkSnapshot.kind === 'offline'
      ? 'offline'
      : networkSnapshot.kind === 'slow' || sustainedSlowBuffering
        ? 'slow'
        : 'online';

  useEffect(() => {
    const prev = prevNetworkKindRef.current;
    if (prev === effectiveNetworkStatus) return;
    prevNetworkKindRef.current = effectiveNetworkStatus;

    if (recoveredTimerRef.current !== null) {
      window.clearTimeout(recoveredTimerRef.current);
      recoveredTimerRef.current = null;
    }

    if (effectiveNetworkStatus === 'offline' || effectiveNetworkStatus === 'slow') {
      setNetworkDismissed(false);
      setShowRecoveredToast(false);
    } else if (prev === 'offline' || prev === 'slow') {
      setNetworkDismissed(false);
      setShowRecoveredToast(true);
      if (prev === 'offline' && isPlaying) {
        playerEngineRef.current?.playNow();
      }
      recoveredTimerRef.current = window.setTimeout(() => {
        setShowRecoveredToast(false);
        recoveredTimerRef.current = null;
      }, 3200);
    }
  }, [effectiveNetworkStatus, isPlaying]);

  useEffect(() => {
    return () => {
      if (recoveredTimerRef.current !== null) {
        window.clearTimeout(recoveredTimerRef.current);
      }
    };
  }, []);

  const showStatusBanner = useCallback((message: string | null) => {
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }
    setAutoSwitchBanner(message);
    if (message) {
      bannerTimerRef.current = window.setTimeout(() => {
        setAutoSwitchBanner(null);
        bannerTimerRef.current = null;
      }, 3600);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, []);

  // Load public catalog with 30-min local cache -> 1-read publicCatalog/snapshot (zero onSnapshot listeners)
  const refreshPublicCatalog = useCallback(async (forceRefresh = false) => {
    const result = await fetchPublicCatalogCached({ forceRefresh });
    setFirestoreThemes(result.themes);
    setFirestoreSongs(result.songs);
    setFirestoreThemesLoaded(true);
    setFirestoreSongsLoaded(true);
  }, []);

  useEffect(() => {
    if (isAdminRoute) return;
    let active = true;
    void fetchPublicCatalogCached({ forceRefresh: false }).then((result) => {
      if (!active) return;
      setFirestoreThemes(result.themes);
      setFirestoreSongs(result.songs);
      setFirestoreThemesLoaded(true);
      setFirestoreSongsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [isAdminRoute]);

  const catalogResult = useMemo(
    () => mergePublicCatalog(THEMES, firestoreThemes, firestoreSongs),
    [firestoreThemes, firestoreSongs],
  );
  const catalogThemes = catalogResult.themes;
  const catalogThemeMap = useMemo<Record<string, ThemeConfig>>(
    () => Object.fromEntries(catalogThemes.map((t) => [t.id, t])),
    [catalogThemes],
  );

  const activeTheme =
    catalogThemeMap[activeThemeId] ?? catalogThemes[0] ?? THEME_MAP['bus-driver'];

  // Resolve custom Firestore theme URLs (e.g. /90s-dance) once the first snapshot arrives
  useEffect(() => {
    if (!firestoreThemesLoaded || pendingCustomRouteResolvedRef.current) return;
    pendingCustomRouteResolvedRef.current = true;
    const pendingPath = bootState.pendingRoutePath;
    if (!pendingPath) return;

    const matchedCustomId = parseThemeIdFromLocation(
      pendingPath,
      bootState.pendingRouteSearch,
      undefined,
      catalogThemes,
    );
    if (matchedCustomId && catalogThemeMap[matchedCustomId]) {
      const saved = getStoredThemeFilter(userSession, matchedCustomId);
      setActiveThemeId(matchedCustomId);
      setSelectedLanguage(saved.language);
      setSelectedMood(saved.mood);
      const canonical = getThemeRoutePath(matchedCustomId, undefined, catalogThemes);
      if (window.location.pathname !== canonical || window.location.search) {
        window.history.replaceState({ themeId: matchedCustomId }, '', canonical);
      }
    } else {
      const canonical = getThemeRoutePath(activeTheme.id, undefined, catalogThemes);
      if (window.location.pathname !== canonical || window.location.search) {
        window.history.replaceState({ themeId: activeTheme.id }, '', canonical);
      }
    }
  }, [
    firestoreThemesLoaded,
    bootState.pendingRoutePath,
    bootState.pendingRouteSearch,
    catalogThemes,
    catalogThemeMap,
    userSession,
    activeTheme.id,
  ]);

  // If the currently open theme gets blocked by an admin, smoothly switch to the first active theme
  useEffect(() => {
    if (!firestoreThemesLoaded || catalogThemes.length === 0) return;
    if (!catalogThemeMap[activeThemeId]) {
      const firstPlayable = catalogThemes.find((t) => t.seedTracks.length > 0) ?? catalogThemes[0];
      setActiveThemeId(firstPlayable.id);
      setCurrentTrackIndex(0);
      setCurrentSec(0);
    }
  }, [firestoreThemesLoaded, catalogThemes, catalogThemeMap, activeThemeId]);

  // For new visitors (or when landing on a default theme that currently has 0 songs),
  // automatically open the first active theme that actually has songs in Firebase.
  useEffect(() => {
    if (isAdminRoute || activeStaticPage) return;
    if (!firestoreThemesLoaded || !firestoreSongsLoaded) return;
    if (!pendingCustomRouteResolvedRef.current) return;
    if (autoPickedAvailableThemeRef.current) return;
    autoPickedAvailableThemeRef.current = true;

    const currentHasSongs = (catalogThemeMap[activeThemeId]?.seedTracks.length ?? 0) > 0;
    if (currentHasSongs) return;

    const firstAvailableWithSongs = catalogThemes.find((t) => t.seedTracks.length > 0);
    if (!firstAvailableWithSongs || firstAvailableWithSongs.id === activeThemeId) return;

    // Auto-redirect when the user visited the root URL OR when their current station is empty
    const saved = getStoredThemeFilter(userSession, firstAvailableWithSongs.id);
    setActiveThemeId(firstAvailableWithSongs.id);
    setSelectedLanguage(saved.language);
    setSelectedMood(saved.mood);
    setCurrentTrackIndex(0);
    setCurrentSec(0);
    setDurationSec(0);

    const canonical = getThemeRoutePath(firstAvailableWithSongs.id, undefined, catalogThemes);
    if (typeof window !== 'undefined' && window.location.pathname !== canonical) {
      window.history.replaceState({ themeId: firstAvailableWithSongs.id }, '', canonical);
    }
    const nextSession: UserStationSession = {
      lastThemeId: firstAvailableWithSongs.id,
      byTheme: userSession.byTheme,
    };
    setUserSession(nextSession);
    saveUserStationSession(nextSession);
  }, [
    isAdminRoute,
    activeStaticPage,
    firestoreThemesLoaded,
    firestoreSongsLoaded,
    catalogThemes,
    catalogThemeMap,
    activeThemeId,
    userSession,
  ]);

  const activePageConfig: ThemePagePlaylistConfig = pagePlaylistConfigs[activeTheme.id] ?? {
    themeId: activeTheme.id,
    slots: {},
  };

  const playlistOverrides = useMemo(
    () => buildPlaylistOverrideMap(catalogThemes, pagePlaylistConfigs),
    [catalogThemes, pagePlaylistConfigs],
  );

  const resolvedPlaylist = useMemo(
    () => resolveThemeEffectivePlaylist(activeTheme, activePageConfig),
    [activeTheme, activePageConfig],
  );
  const rawTracks = resolvedPlaylist.tracks;

  const availableLanguages = useMemo(() => getAvailableLanguages(rawTracks), [rawTracks]);

  const filteredResult = useMemo(
    () => filterTracksDynamically(rawTracks, activeTheme.moods, selectedLanguage, selectedMood),
    [rawTracks, activeTheme.moods, selectedLanguage, selectedMood],
  );

  // Moods dynamically reflect ONLY the songs present in this active theme (and active language when filtered)
  const availableThemeMoods = useMemo(() => {
    const langScopedTracks =
      filteredResult.effectiveLanguage === 'all'
        ? rawTracks
        : rawTracks.filter(
            (t) =>
              (t.language?.trim() || '').toLowerCase() ===
              filteredResult.effectiveLanguage.toLowerCase(),
          );
    const sourceTracks = langScopedTracks.length > 0 ? langScopedTracks : rawTracks;
    return getAvailableMoodsForTracks(sourceTracks, activeTheme.moods);
  }, [rawTracks, activeTheme.moods, filteredResult.effectiveLanguage]);

  // Keep Theme dropdown focused dynamically on themes with songs (while always showing the currently active theme)
  const dropdownThemes = useMemo(() => {
    const withSongs = catalogThemes.filter(
      (t) => t.seedTracks.length > 0 || t.id === activeTheme.id,
    );
    return withSongs.length > 0 ? withSongs : catalogThemes;
  }, [catalogThemes, activeTheme.id]);

  const effectiveLanguage = filteredResult.effectiveLanguage;
  const effectiveMood = filteredResult.effectiveMood;

  // Give every listener an independent Fisher-Yates randomized track sequence
  // strictly scoped to the selected theme, language, and mood.
  const trackPoolSignature = useMemo(
    () =>
      `${activeTheme.id}::${effectiveLanguage}::${effectiveMood}::${filteredResult.tracks
        .map((tr) => tr.id)
        .sort()
        .join(',')}`,
    [activeTheme.id, effectiveLanguage, effectiveMood, filteredResult.tracks],
  );

  const tracks = useMemo(() => {
    const avoidKey = avoidFirstTrackIdRef.current;
    avoidFirstTrackIdRef.current = undefined;
    return shuffleTracksForListener(filteredResult.tracks, avoidKey);
    // Intentionally re-shuffle only when the filtered song pool or shuffle cycle changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackPoolSignature, shuffleEpoch]);

  const currentTrack = tracks[currentTrackIndex] ?? tracks[0];

  useEffect(() => {
    if (tracks.length === 0 && isPlaying) {
      setIsPlaying(false);
    }
  }, [tracks.length, isPlaying]);

  // Automatically start playback as soon as songs load for the visitor's available theme
  useEffect(() => {
    if (isAdminRoute || activeStaticPage || autoStartTriggeredRef.current) return;
    if (!firestoreThemesLoaded || !firestoreSongsLoaded) return;
    if (!currentTrack) return;
    autoStartTriggeredRef.current = true;
    setIsPlaying(true);
  }, [isAdminRoute, activeStaticPage, firestoreThemesLoaded, firestoreSongsLoaded, currentTrack]);

  // Low-read Firebase live listener presence (getCountFromServer + throttled adaptive heartbeats for 100k+ scale)
  const adminThemeIds = useMemo(
    () => (isAdminRoute ? catalogThemes.map((t) => t.id) : undefined),
    [isAdminRoute, catalogThemes],
  );
  const presence = useThemePresence(activeTheme.id, {
    isPlaying: isPlaying && !isAdminRoute,
    trackSelf: !isAdminRoute,
    adminThemeIds,
  });
  const listenersAboard = presence.activeCount;

  // Persist website UI language (English / Hindi) and sync <html lang>
  const handleChangeUiLocale = useCallback((nextLocale: UiLocale) => {
    setUiLocale(nextLocale);
    saveUiLocale(nextLocale);
  }, []);

  useEffect(() => {
    document.documentElement.lang = uiLocale;
  }, [uiLocale]);

  // Prevent pinch-zoom & gesture zoom on mobile touchscreens while preserving single-finger dropdown scroll
  useEffect(() => {
    const preventGesture = (e: Event) => {
      e.preventDefault();
    };
    const preventMultiTouchZoom = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };
    document.addEventListener('gesturestart', preventGesture, { passive: false });
    document.addEventListener('gesturechange', preventGesture, { passive: false });
    document.addEventListener('touchmove', preventMultiTouchZoom, { passive: false });
    return () => {
      document.removeEventListener('gesturestart', preventGesture);
      document.removeEventListener('gesturechange', preventGesture);
      document.removeEventListener('touchmove', preventMultiTouchZoom);
    };
  }, []);

  // Persist user preferences
  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // ignore
    }
  }, [preferences]);

  // Persist user's last theme + mood + language per theme
  const persistSessionForTheme = useCallback(
    (themeId: ThemeId, language: string | 'all', mood: MoodTag | 'all') => {
      setUserSession((prev) => {
        const next: UserStationSession = {
          lastThemeId: themeId,
          byTheme: {
            ...prev.byTheme,
            [themeId]: { language, mood },
          },
        };
        saveUserStationSession(next);
        return next;
      });
    },
    [],
  );

  // Sync browser URL + document title whenever activeThemeId, uiLocale, or admin route changes
  const navigateToThemeUrl = useCallback(
    (themeId: ThemeId, replace = false) => {
      if (typeof window === 'undefined') return;
      const nextPath = getThemeRoutePath(themeId, undefined, catalogThemes);
      if (window.location.pathname !== nextPath) {
        if (replace) {
          window.history.replaceState({ themeId }, '', nextPath);
        } else {
          window.history.pushState({ themeId }, '', nextPath);
        }
      }
    },
    [catalogThemes],
  );

  const closeAdminRoute = useCallback(
    (targetThemeId?: ThemeId, options?: { replace?: boolean }) => {
      const nextId = targetThemeId && catalogThemeMap[targetThemeId] ? targetThemeId : activeTheme.id;
      setIsAdminRoute(false);
      setActiveStaticPage(null);
      clearLocalCatalogCache();
      void refreshPublicCatalog(true);
      if (nextId !== activeThemeId) {
        const saved = getStoredThemeFilter(userSession, nextId);
        setActiveThemeId(nextId);
        setSelectedLanguage(saved.language);
        setSelectedMood(saved.mood);
        setCurrentTrackIndex(0);
        setCurrentSec(0);
      }
      navigateToThemeUrl(nextId, Boolean(options?.replace));
    },
    [
      activeTheme.id,
      activeThemeId,
      catalogThemeMap,
      userSession,
      navigateToThemeUrl,
      refreshPublicCatalog,
    ],
  );

  const navigateToStaticPage = useCallback((page: StaticPageId) => {
    // Keep background radio playing uninterrupted while exploring About, Contact, or Privacy Policy
    setIsAdminRoute(false);
    setActiveStaticPage(page);
    if (typeof window !== 'undefined') {
      const targetPath = getStaticPageRoutePath(page);
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ staticPage: page }, '', targetPath);
      }
    }
  }, []);

  const closeStaticPage = useCallback(
    (targetThemeId?: ThemeId) => {
      const nextId = targetThemeId && catalogThemeMap[targetThemeId] ? targetThemeId : activeTheme.id;
      setActiveStaticPage(null);
      if (nextId !== activeThemeId) {
        const saved = getStoredThemeFilter(userSession, nextId);
        setActiveThemeId(nextId);
        setSelectedLanguage(saved.language);
        setSelectedMood(saved.mood);
        setCurrentTrackIndex(0);
        setCurrentSec(0);
        setDurationSec(0);
        persistSessionForTheme(nextId, saved.language, saved.mood);
        const targetTracks = catalogThemeMap[nextId]?.seedTracks ?? [];
        if (targetTracks.length > 0) {
          setIsPlaying(true);
          playerEngineRef.current?.playNow();
        }
      }
      navigateToThemeUrl(nextId, false);
    },
    [
      activeTheme.id,
      activeThemeId,
      catalogThemeMap,
      userSession,
      persistSessionForTheme,
      navigateToThemeUrl,
    ],
  );

  useEffect(() => {
    syncDocumentSeo({
      isAdminRoute,
      staticPage: activeStaticPage,
      theme: activeTheme,
      uiLocale,
      currentTrack,
      selectedLanguage: effectiveLanguage,
      selectedMood: effectiveMood,
    });
  }, [
    isAdminRoute,
    activeStaticPage,
    activeTheme,
    uiLocale,
    currentTrack,
    effectiveLanguage,
    effectiveMood,
  ]);

  // Browser Back / Forward navigation across station pages, /about, /contact, /privacy-policy, and /admin
  useEffect(() => {
    const handlePopState = () => {
      if (isAdminRoutePath(window.location.pathname)) {
        setIsPlaying(false);
        setActiveStaticPage(null);
        setIsAdminRoute(true);
        return;
      }
      const nextStatic = parseStaticPageFromLocation(window.location.pathname);
      if (nextStatic) {
        // Keep background radio playing smoothly during browser Back/Forward across info pages
        setIsAdminRoute(false);
        setActiveStaticPage(nextStatic);
        return;
      }
      setIsAdminRoute(false);
      setActiveStaticPage(null);
      const routeThemeId = parseThemeIdFromLocation(
        window.location.pathname,
        window.location.search,
        undefined,
        catalogThemes,
      );
      if (!routeThemeId) return;
      const saved = getStoredThemeFilter(userSession, routeThemeId);
      setActiveThemeId(routeThemeId);
      setSelectedLanguage(saved.language);
      setSelectedMood(saved.mood);
      setCurrentTrackIndex(0);
      setTracksPlayedInTheme(1);
      setCurrentSec(0);
      setDurationSec(0);
      setAutoSwitchBanner(null);
      persistSessionForTheme(routeThemeId, saved.language, saved.mood);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [userSession, persistSessionForTheme, catalogThemes]);

  // Check backend API availability for playlist metadata fetching (songs strictly come from Firestore)
  const hasLiveBackendRef = useRef(false);
  useEffect(() => {
    let active = true;
    async function loadServerHealth() {
      try {
        const healthRes = await fetch(`${API_BASE}/api/health`, {
          headers: { Accept: 'application/json' },
        });
        if (!active || !isJsonResponse(healthRes)) return;
        hasLiveBackendRef.current = true;
        const h = (await healthRes.json()) as { hasYouTubeApiKey?: boolean };
        setHasApiKeyOnServer(Boolean(h.hasYouTubeApiKey));
      } catch {
        // Static host or offline — Firestore catalog continues working directly
      }
    }
    void loadServerHealth();
    return () => {
      active = false;
    };
  }, []);

  const handleShareStation = useCallback(async () => {
    const t = getUiStrings(uiLocale);
    const copy = getLocalizedThemeCopy(activeTheme, uiLocale);
    const payload = buildShareStationPayload({
      theme: activeTheme,
      uiLocale,
      currentTrack,
      selectedLanguage: effectiveLanguage,
      selectedMood: effectiveMood,
    });
    const outcome = await shareStationLink(payload);
    if (outcome === 'copied') {
      showStatusBanner(t.shareCopiedBanner(copy.displayName));
    } else if (outcome === 'shared') {
      showStatusBanner(t.shareSharedBanner(copy.displayName));
    }
  }, [activeTheme, uiLocale, currentTrack, effectiveLanguage, effectiveMood, showStatusBanner]);

  const handleTogglePlay = useCallback(() => {
    if (!currentTrack) return;
    const next = !isPlaying;
    if (next) {
      playerEngineRef.current?.playNow();
    } else {
      playerEngineRef.current?.pauseNow();
    }
    setIsPlaying(next);
  }, [currentTrack, isPlaying]);

  const switchThemeManually = useCallback(
    (nextId: ThemeId) => {
      const saved = getStoredThemeFilter(userSession, nextId);
      setActiveThemeId(nextId);
      setSelectedLanguage(saved.language);
      setSelectedMood(saved.mood);
      setCurrentTrackIndex(0);
      setTracksPlayedInTheme(1);
      setCurrentSec(0);
      setDurationSec(0);
      setAutoSwitchBanner(null);
      navigateToThemeUrl(nextId, false);
      persistSessionForTheme(nextId, saved.language, saved.mood);
      const targetTracks = catalogThemeMap[nextId]?.seedTracks ?? [];
      if (targetTracks.length > 0) {
        setIsPlaying(true);
        playerEngineRef.current?.playNow();
      }
    },
    [userSession, navigateToThemeUrl, persistSessionForTheme, catalogThemeMap],
  );

  const handleSelectLanguage = useCallback(
    (lang: string | 'all') => {
      const t = getUiStrings(uiLocale);
      const themeCopy = getLocalizedThemeCopy(activeTheme, uiLocale);
      setSelectedLanguage(lang);
      setCurrentTrackIndex(0);
      setCurrentSec(0);
      setDurationSec(0);
      persistSessionForTheme(activeThemeId, lang, selectedMood);
      showStatusBanner(
        lang === 'all'
          ? t.bannerAllLanguages(themeCopy.displayName)
          : t.bannerFilteredLanguage(
              themeCopy.displayName,
              localizeLanguageName(lang, uiLocale),
            ),
      );
    },
    [activeTheme, activeThemeId, selectedMood, uiLocale, persistSessionForTheme, showStatusBanner],
  );

  const handleSelectMood = useCallback(
    (mood: MoodTag | 'all') => {
      const t = getUiStrings(uiLocale);
      const currentCopy = getLocalizedThemeCopy(activeTheme, uiLocale);

      setSelectedMood(mood);
      setCurrentTrackIndex(0);
      setCurrentSec(0);
      setDurationSec(0);
      persistSessionForTheme(activeThemeId, selectedLanguage, mood);

      if (mood === 'all') {
        showStatusBanner(t.bannerAllMoods(currentCopy.displayName));
        return;
      }

      const moodLabel = getLocalizedMood(mood, uiLocale).label;
      showStatusBanner(t.bannerTunedMood(currentCopy.displayName, moodLabel));
    },
    [activeTheme, activeThemeId, selectedLanguage, uiLocale, persistSessionForTheme, showStatusBanner],
  );

  // Strictly stay inside the selected theme, language, and mood (zero auto-switching).
  // Walks through this listener's personal shuffled queue and freshly re-shuffles on cycle end.
  const advanceTrack = useCallback(
    (_forceNextTheme = false) => {
      setTracksPlayedInTheme((prev) => prev + 1);
      setCurrentSec(0);
      setDurationSec(0);
      if (tracks.length <= 1) {
        setCurrentTrackIndex(0);
        return;
      }

      if (currentTrackIndex + 1 >= tracks.length) {
        avoidFirstTrackIdRef.current = currentTrack?.id ?? currentTrack?.videoId;
        setCurrentTrackIndex(0);
        setShuffleEpoch((epoch) => epoch + 1);
      } else {
        setCurrentTrackIndex((prev) => prev + 1);
      }
    },
    [tracks.length, currentTrackIndex, currentTrack],
  );

  const handlePrev = useCallback(() => {
    setCurrentSec(0);
    setDurationSec(0);
    if (tracks.length === 0) return;
    setCurrentTrackIndex((prev) => (prev - 1 + tracks.length) % tracks.length);
  }, [tracks.length]);

  // Global keyboard shortcuts for desktop accessibility (Space = Play/Pause, ArrowRight = Next, ArrowLeft = Previous)
  useEffect(() => {
    if (isAdminRoute || activeStaticPage) return;

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName ?? '';
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.code === 'Space' || e.key === ' ') {
        if (tag === 'BUTTON' || tag === 'A') return;
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowRight') {
        if (tracks.length === 0) return;
        e.preventDefault();
        advanceTrack(false);
      } else if (e.key === 'ArrowLeft') {
        if (tracks.length === 0) return;
        e.preventDefault();
        handlePrev();
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isAdminRoute, activeStaticPage, tracks.length, handleTogglePlay, advanceTrack, handlePrev]);

  const handleFeedback = useCallback(
    (action: 'like' | 'skip') => {
      setPreferences((prev) => recordThemeFeedback(prev, activeThemeId, action));
      if (action === 'skip') {
        advanceTrack(false);
      } else {
        const t = getUiStrings(uiLocale);
        const copy = getLocalizedThemeCopy(activeTheme, uiLocale);
        setAutoSwitchBanner(t.bannerBoostedTheme(copy.displayName));
      }
    },
    [activeThemeId, activeTheme, uiLocale, advanceTrack],
  );

  const handleSavePageSlot = useCallback(
    async (slot: ThemePlaylistSlot) => {
      const nextCfg: ThemePagePlaylistConfig = {
        themeId: activeTheme.id,
        slots: {
          ...activePageConfig.slots,
          [slot.slotKey]: slot,
        },
        updatedAt: slot.lastSyncedAt ?? new Date().toISOString(),
      };

      setPagePlaylistConfigs((prev) => ({
        ...prev,
        [activeTheme.id]: nextCfg,
      }));
      saveLocalPagePlaylistConfig(nextCfg);

      if (slot.language !== 'all') {
        setSelectedLanguage(slot.language);
      }
      if (slot.mood !== 'all') {
        setSelectedMood(slot.mood);
      }
      setCurrentTrackIndex(0);
      setCurrentSec(0);

      if (!hasLiveBackendRef.current) return;
      try {
        await fetch(`${API_BASE}/api/pages/${encodeURIComponent(activeTheme.id)}/playlists`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(slot),
        });
      } catch {
        // Already persisted in localStorage
      }
    },
    [activeTheme.id, activePageConfig.slots],
  );

  const handleDeletePageSlot = useCallback(
    async (slotKey: string) => {
      const nextSlots = { ...activePageConfig.slots };
      delete nextSlots[slotKey];
      const nextCfg: ThemePagePlaylistConfig = {
        themeId: activeTheme.id,
        slots: nextSlots,
        updatedAt: new Date().toISOString(),
      };
      setPagePlaylistConfigs((prev) => ({
        ...prev,
        [activeTheme.id]: nextCfg,
      }));
      saveLocalPagePlaylistConfig(nextCfg);
      setCurrentTrackIndex(0);

      if (!hasLiveBackendRef.current) return;
      try {
        await fetch(
          `${API_BASE}/api/pages/${encodeURIComponent(activeTheme.id)}/playlists?slotKey=${encodeURIComponent(slotKey)}`,
          { method: 'DELETE' },
        );
      } catch {
        // Already deleted locally
      }
    },
    [activeTheme.id, activePageConfig.slots],
  );

  const handleResetPagePlaylists = useCallback(async () => {
    const emptyCfg: ThemePagePlaylistConfig = { themeId: activeTheme.id, slots: {} };
    setPagePlaylistConfigs((prev) => ({
      ...prev,
      [activeTheme.id]: emptyCfg,
    }));
    clearLocalPagePlaylistConfig(activeTheme.id);
    setCurrentTrackIndex(0);

    if (!hasLiveBackendRef.current) return;
    try {
      await fetch(`${API_BASE}/api/pages/${encodeURIComponent(activeTheme.id)}/playlists`, {
        method: 'DELETE',
      });
    } catch {
      // Ignore
    }
  }, [activeTheme.id]);

  // Dwell tracking: reward active theme after 25s of playback
  const dwellRewardedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isPlaying || !currentTrack) return;
    const key = `${activeThemeId}:${currentTrack.id}`;
    if (dwellRewardedRef.current === key) return;
    if (currentSec >= 25) {
      dwellRewardedRef.current = key;
      setPreferences((prev) => recordThemeFeedback(prev, activeThemeId, 'dwell'));
    }
  }, [isPlaying, currentTrack, currentSec, activeThemeId]);

  const handleProgress = useCallback((sec: number, dur: number) => {
    setCurrentSec(sec);
    if (dur > 0) setDurationSec(dur);
  }, []);

  const handleSeekConsumed = useCallback(() => {
    setSeekTargetSec(null);
  }, []);

  const handleSfxClick = useCallback(() => {
    setSfxPulse(true);
    playThemeSfx(activeTheme.sfxKind);
    window.setTimeout(() => setSfxPulse(false), 260);
  }, [activeTheme.sfxKind]);

  const ActivePageComponent = THEME_PAGE_MAP[activeTheme.id]?.Component ?? StationPageView;
  const effectivePalette = useMemo(
    () => getMoodAdjustedPalette(activeTheme.palette, effectiveMood),
    [activeTheme.palette, effectiveMood],
  );
  const moodOverlayTint = useMemo(() => getMoodOverlayTint(effectiveMood), [effectiveMood]);
  const effectiveTheme = useMemo<ThemeConfig>(
    () => ({
      ...activeTheme,
      palette: effectivePalette,
    }),
    [activeTheme, effectivePalette],
  );
  const palette = effectivePalette;
  const copyrightYearRange = getCopyrightYearRange();
  const playlistSourceLabel =
    resolvedPlaylist.customSlots.length === 0
      ? getLocalizedThemeCopy(activeTheme, uiLocale).playlistSourceDefault
      : resolvedPlaylist.activeLabel;

  const handleRetryNetwork = useCallback(() => {
    const fresh = evaluateNetworkSnapshot();
    setNetworkSnapshot(fresh);
    setSustainedSlowBuffering(false);
    if (fresh.kind !== 'offline') {
      void refreshPublicCatalog(true);
      if (isPlaying) {
        playerEngineRef.current?.playNow();
      }
    }
  }, [refreshPublicCatalog, isPlaying]);

  const awaitingCustomThemeCatalog =
    !isAdminRoute &&
    !activeStaticPage &&
    bootState.isCustomTheme &&
    !catalogThemeMap[activeThemeId] &&
    !firestoreThemesLoaded &&
    !customThemeWaitExpired;

  if (awaitingCustomThemeCatalog) {
    return (
      <div
        data-testid="boot-loading-gate"
        className="h-[100dvh] w-full overflow-hidden"
        style={{ backgroundColor: '#0F0B0A' }}
        aria-busy="true"
      />
    );
  }

  if (isAdminRoute) {
    return (
      <AdminRouteContainer
        liveCountsByTheme={presence.countsByTheme}
        totalLiveListeners={presence.totalListeners}
        onBackToRadio={closeAdminRoute}
      />
    );
  }

  return (
    <>
      {/* Persistent Audio Engine stays mounted across Live Radio, About, Contact & Privacy Policy */}
      <YouTubePlayerEngine
        ref={playerEngineRef}
        track={currentTrack}
        themeName={activeTheme.name}
        accentColor={palette.accent}
        bufferingLabel={getUiStrings(uiLocale).bufferingLabel}
        isPlaying={isPlaying}
        volume={volume}
        seekTargetSec={seekTargetSec}
        onSeekConsumed={handleSeekConsumed}
        onProgress={handleProgress}
        onTrackEnded={() => advanceTrack(false)}
        onPrevTrack={handlePrev}
        onPlaybackReadyChange={setYtReady}
        onPlayingStateSync={setIsPlaying}
        onBufferingChange={setIsPlayerBuffering}
      />

      {/* Network Status Toast & Offline Blur Overlay */}
      <NetworkStatusToast
        status={effectiveNetworkStatus}
        showRecoveredToast={showRecoveredToast}
        dismissed={networkDismissed}
        accentColor={palette.accent}
        uiLocale={uiLocale}
        onRetry={handleRetryNetwork}
        onDismiss={() => setNetworkDismissed(true)}
      />

      {activeStaticPage ? (
        <InfoPageView
          page={activeStaticPage}
          themes={catalogThemes}
          activeTheme={effectiveTheme}
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          onTogglePlay={handleTogglePlay}
          onNextTrack={() => advanceTrack(false)}
          onNavigateStatic={navigateToStaticPage}
          onBackToRadio={closeStaticPage}
        />
      ) : (
      <div
        className="h-[100dvh] max-h-[100dvh] overflow-hidden flex flex-col relative transition-colors duration-700 ease-out"
        style={{
          backgroundColor: palette.bg,
          color: palette.textPrimary,
        }}
        data-station-page={activeTheme.slug}
        data-active-mood={effectiveMood}
      >
        {/* Full-bleed Responsive Artwork Backdrop (SVG library / custom image / video / built-in) */}
        <ThemeArtwork
          themeId={effectiveTheme.id}
          isPlaying={isPlaying}
          accent={palette.accent}
          variant="background"
          artworkMode={effectiveTheme.artworkMode}
          artworkPresetId={effectiveTheme.artworkPresetId}
          artworkUrl={effectiveTheme.artworkUrl}
          moodTint={moodOverlayTint}
        />

        {/* Gentle Monsoon Rain + Drifting Clouds + Soft Lightning Ambience */}
        <RainAtmosphere enabled={rainEnabled} />

        {/* Persistent Top Navigation — smoothly transitions accent colors across themes & moods */}
        <div className="relative shrink-0">
          <TopBar
            themes={dropdownThemes}
            activeTheme={effectiveTheme}
            listenersAboard={listenersAboard}
            uiLocale={uiLocale}
            overrides={playlistOverrides}
            preferences={preferences}
            availableLanguages={availableLanguages}
            availableThemeMoods={availableThemeMoods}
            selectedLanguage={effectiveLanguage}
            selectedMood={effectiveMood}
            totalTrackCount={rawTracks.length}
            onSelectTheme={switchThemeManually}
            onSelectLanguage={handleSelectLanguage}
            onSelectMood={handleSelectMood}
            onChangeUiLocale={handleChangeUiLocale}
            onShareStation={() => {
              void handleShareStation();
            }}
          />
        </div>

        {/* Main Centered Hero Stage with cinematic blur-morph transition between themes */}
        <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center px-3 sm:px-4 pt-2 pb-1 sm:py-4">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${activeTheme.id}-${uiLocale}`}
              initial={{ opacity: 0, y: 14, scale: 0.96, filter: 'blur(18px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, scale: 1.03, filter: 'blur(16px)' }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="w-full flex-1 min-h-0 flex flex-col will-change-[opacity,transform,filter]"
            >
              <ActivePageComponent
                theme={effectiveTheme}
                allThemes={catalogThemes}
                listenersAboard={listenersAboard}
                uiLocale={uiLocale}
                pageConfig={activePageConfig}
                allOverrides={playlistOverrides}
                preferences={preferences}
                rawTrackCount={rawTracks.length}
                tracks={tracks}
                currentTrackIndex={currentTrackIndex}
                availableLanguages={availableLanguages}
                availableThemeMoods={availableThemeMoods}
                effectiveLanguage={effectiveLanguage}
                effectiveMood={effectiveMood}
                playlistSourceLabel={playlistSourceLabel}
                isPlaying={isPlaying}
                currentSec={currentSec}
                durationSec={durationSec}
                volume={volume}
                tracksPlayedInTheme={tracksPlayedInTheme}
                autoSwitchBanner={autoSwitchBanner}
                sfxPulse={sfxPulse}
                rainEnabled={rainEnabled}
                hasApiKeyOnServer={hasApiKeyOnServer}
                onSelectTheme={switchThemeManually}
                onSelectLanguage={handleSelectLanguage}
                onSelectMood={handleSelectMood}
                onChangeUiLocale={handleChangeUiLocale}
                onSfxClick={handleSfxClick}
                onToggleRain={() => setRainEnabled((prev) => !prev)}
                onTogglePlay={handleTogglePlay}
                onPrev={handlePrev}
                onNext={advanceTrack}
                onSelectTrack={(idx) => {
                  setCurrentTrackIndex(idx);
                  setCurrentSec(0);
                  setIsPlaying(true);
                  playerEngineRef.current?.playNow();
                }}
                onSeek={(sec) => {
                  setCurrentSec(sec);
                  setSeekTargetSec(sec);
                  playerEngineRef.current?.seekNow(sec);
                }}
                onVolumeChange={setVolume}
                onToggleShuffle={() =>
                  setPreferences((p) => ({ ...p, shuffleEnabled: !p.shuffleEnabled }))
                }
                onFeedback={handleFeedback}
                onChangePreferences={setPreferences}
                onSavePageSlot={handleSavePageSlot}
                onDeletePageSlot={handleDeletePageSlot}
                onResetPagePlaylists={handleResetPagePlaylists}
              />
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Bottom Floating Pill Dock + Brand Attribution with safe spacing */}
        <div
          className="relative z-10 w-full shrink-0 pt-1 sm:pt-2"
          style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
        >
          <PlayerDock
            theme={effectiveTheme}
            tracks={tracks}
            currentIndex={currentTrackIndex}
            isPlaying={isPlaying}
            currentSec={currentSec}
            durationSec={durationSec}
            volume={volume}
            shuffleEnabled={preferences.shuffleEnabled}
            playlistSourceLabel={playlistSourceLabel}
            autoSwitchBanner={autoSwitchBanner}
            uiLocale={uiLocale}
            onTogglePlay={handleTogglePlay}
            onPrev={handlePrev}
            onNext={() => advanceTrack(false)}
            onSelectTrack={(idx) => {
              setCurrentTrackIndex(idx);
              setCurrentSec(0);
              setIsPlaying(true);
              playerEngineRef.current?.playNow();
            }}
            onSeek={(sec) => {
              setCurrentSec(sec);
              setSeekTargetSec(sec);
              playerEngineRef.current?.seekNow(sec);
            }}
            onVolumeChange={setVolume}
            onToggleShuffle={() =>
              setPreferences((p) => ({ ...p, shuffleEnabled: !p.shuffleEnabled }))
            }
            onFeedback={handleFeedback}
          />

          {/* Copyright Footer & Info Navigation — always kept in English across all UI languages */}
          <footer
            data-testid="brand-footer"
            lang="en"
            className="pt-1 pb-1 px-4 text-center select-none"
          >
            <div
              className="inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[10px] sm:text-[11px] font-mono-tabular tracking-[0.12em] uppercase transition-colors duration-500"
              style={{ color: palette.textMuted, opacity: 0.78 }}
            >
              <span className="inline-flex items-center gap-1.5">
                <span>© {copyrightYearRange}</span>
                <span className="font-semibold" style={{ color: palette.textPrimary }}>
                  SONICLET
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  BY{' '}
                  <a
                    href="https://kexora.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold underline-offset-2 hover:underline transition-opacity hover:opacity-100"
                    style={{ color: palette.textPrimary }}
                  >
                    KEXORA
                  </a>
                </span>
              </span>

              <span aria-hidden="true" className="opacity-45">
                |
              </span>

              <nav aria-label="Site information" className="inline-flex items-center gap-2.5">
                <a
                  href="/about"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToStaticPage('about');
                  }}
                  className="hover:underline underline-offset-2 transition-opacity hover:opacity-100"
                  style={{ color: palette.textMuted }}
                >
                  About
                </a>
                <a
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToStaticPage('contact');
                  }}
                  className="hover:underline underline-offset-2 transition-opacity hover:opacity-100"
                  style={{ color: palette.textMuted }}
                >
                  Contact
                </a>
                <a
                  href="/privacy-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToStaticPage('privacy-policy');
                  }}
                  className="hover:underline underline-offset-2 transition-opacity hover:opacity-100"
                  style={{ color: palette.textMuted }}
                >
                  Privacy
                </a>
              </nav>
            </div>
          </footer>
        </div>
      </div>
      )}
    </>
  );
}
