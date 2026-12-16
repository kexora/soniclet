import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AdminRouteContainer } from './components/admin/AdminRouteContainer';
import { FloatingInstallButton } from './components/FloatingInstallButton';
import { NetworkStatusToast } from './components/NetworkStatusToast';
import { PlayerDock } from './components/PlayerDock';
import { RainAtmosphere } from './components/RainAtmosphere';
import { StationSeoSection } from './components/StationSeoSection';
import { ThemeArtwork } from './components/ThemeArtwork';
import { TopBar } from './components/TopBar';
import { YouTubePlayerEngine, type YouTubePlayerHandle } from './components/YouTubePlayerEngine';
import { DEFAULT_PREFERENCES } from './data/themes';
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
import { fetchAllPublicCatalog } from './songs';
import type {
  MoodTag,
  ThemeConfig,
  ThemeId,
  ThemePagePlaylistConfig,
  ThemePlaylistSlot,
  UserPreferences,
  UserStationSession,
} from './types/radio';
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
const BUILTIN_THEME_MAP: Record<string, ThemeConfig> = Object.fromEntries(
  THEMES.map((t) => [t.id, t]),
);
const SONICLET_WATERMARK_SVG = `${(
  (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/'
).replace(/\/+$/, '/')}src/assets/soniclet.svg`;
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
      isCustomTheme: !BUILTIN_THEME_MAP[session.lastThemeId],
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
      isCustomTheme: !BUILTIN_THEME_MAP[session.lastThemeId],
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
      isCustomTheme: !BUILTIN_THEME_MAP[session.lastThemeId],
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
  const routeThemeId = parseThemeIdFromLocation(
    rawPathname,
    rawSearch,
    undefined,
    THEMES,
  );
  const pathSeg = rawPathname.replace(/^\/+|\/+$/g, '').split('/')[0]?.toLowerCase() ?? '';
  const queryTheme = rawSearch ? new URLSearchParams(rawSearch).get('theme') : null;
  const isCustomSlugCandidate =
    !routeThemeId &&
    ((pathSeg.length >= 2 && /^[a-z0-9-]+$/.test(pathSeg)) || Boolean(queryTheme));

  if (isCustomSlugCandidate) {
    const candidateId = (queryTheme || pathSeg).trim().toLowerCase();
    const savedFilter = getStoredThemeFilter(session, candidateId);
    return {
      isAdmin: false,
      staticPage: null,
      themeId: candidateId,
      hasExplicitRoute: true,
      hasStoredPreference,
      isCustomTheme: true,
      pendingRoutePath: rawPathname,
      pendingRouteSearch: rawSearch,
      session,
      language: savedFilter.language,
      mood: savedFilter.mood,
      preferences,
      uiLocale,
    };
  }

  const hasExplicitRoute = Boolean(routeThemeId);
  let initialThemeId: ThemeId = routeThemeId ?? session.lastThemeId;

  if (!hasExplicitRoute && !BUILTIN_THEME_MAP[initialThemeId]) {
    // Could be a custom catalog theme saved in sessionStorage (e.g. 90s-dance) — keep until catalog resolves
    const savedFilter = getStoredThemeFilter(session, initialThemeId);
    return {
      isAdmin: false,
      staticPage: null,
      themeId: initialThemeId,
      hasExplicitRoute: false,
      hasStoredPreference,
      isCustomTheme: true,
      pendingRoutePath: rawPathname === '/' ? null : rawPathname,
      pendingRouteSearch: rawSearch,
      session,
      language: savedFilter.language,
      mood: savedFilter.mood,
      preferences,
      uiLocale,
    };
  }

  if (!BUILTIN_THEME_MAP[initialThemeId]) {
    initialThemeId = THEMES[0]?.id ?? 'deluxe-salon';
  }

  const canonicalPath = getThemeRoutePath(initialThemeId, undefined, THEMES);
  if (rawPathname !== canonicalPath || rawSearch) {
    window.history.replaceState({ themeId: initialThemeId }, '', canonicalPath);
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
    isCustomTheme: false,
    pendingRoutePath: null,
    pendingRouteSearch: '',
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

  // Dynamic public catalog (`public/catalog/themes.json` + `public/catalog/songs/<slug>.json`)
  const autoStartTriggeredRef = useRef(false);
  const playerEngineRef = useRef<YouTubePlayerHandle | null>(null);
  const [catalogThemes, setCatalogThemes] = useState<ThemeConfig[]>(THEMES);
  const [catalogLoaded, setCatalogLoaded] = useState(false);

  const [preferences, setPreferences] = useState<UserPreferences>(bootState.preferences);
  const [pagePlaylistConfigs, setPagePlaylistConfigs] = useState<
    Partial<Record<ThemeId, ThemePagePlaylistConfig>>
  >(loadInitialPageConfigs);
  const [hasApiKeyOnServer, setHasApiKeyOnServer] = useState(false);
  const [hasPresenceWs, setHasPresenceWs] = useState(false);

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
      if (isPlaying) {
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

  const catalogThemeMap = useMemo<Record<string, ThemeConfig>>(
    () => Object.fromEntries(catalogThemes.map((t) => [t.id, t])),
    [catalogThemes],
  );

  const activeTheme =
    catalogThemeMap[activeThemeId] ?? catalogThemes[0] ?? THEME_MAP['deluxe-salon'];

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
    if (!currentTrack) return;
    autoStartTriggeredRef.current = true;
    setIsPlaying(true);
  }, [isAdminRoute, activeStaticPage, currentTrack]);

  // Live listener presence (WebSocket + polling when backend supports /ws/presence)
  const adminThemeIds = useMemo(
    () => (isAdminRoute ? catalogThemes.map((t) => t.id) : undefined),
    [isAdminRoute, catalogThemes],
  );
  const presence = useThemePresence(activeTheme.id, {
    isPlaying: isPlaying && !isAdminRoute,
    trackSelf: !isAdminRoute,
    adminThemeIds,
    hasPresenceWs,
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

  const refreshCatalog = useCallback(async () => {
    try {
      const { themes } = await fetchAllPublicCatalog(THEMES);
      setCatalogThemes(themes);
      setCatalogLoaded(true);
      return themes;
    } catch {
      setCatalogLoaded(true);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchAllPublicCatalog(THEMES)
      .then(({ themes }) => {
        if (!active) return;
        setCatalogThemes(themes);
        setCatalogLoaded(true);

        const themeMap = Object.fromEntries(themes.map((t) => [t.id, t]));
        if (bootState.pendingRoutePath) {
          const resolved = parseThemeIdFromLocation(
            bootState.pendingRoutePath,
            bootState.pendingRouteSearch,
            undefined,
            themes,
          );
          const fallbackId =
            resolved ??
            themes.find((t) => t.seedTracks.length > 0)?.id ??
            themes[0]?.id ??
            'deluxe-salon';
          setActiveThemeId(fallbackId);
          const saved = getStoredThemeFilter(bootState.session, fallbackId);
          setSelectedLanguage(saved.language);
          setSelectedMood(saved.mood);
          const canonical = getThemeRoutePath(fallbackId, undefined, themes);
          if (typeof window !== 'undefined' && !bootState.isAdmin && !bootState.staticPage) {
            if (window.location.pathname !== canonical || window.location.search) {
              window.history.replaceState({ themeId: fallbackId }, '', canonical);
            }
          }
          saveUserStationSession({
            lastThemeId: fallbackId,
            byTheme: bootState.session.byTheme,
          });
        } else if (!bootState.hasExplicitRoute && !bootState.isAdmin && !bootState.staticPage) {
          const currentEntry = themeMap[bootState.themeId];
          if (!currentEntry || currentEntry.seedTracks.length === 0) {
            const firstWithSongs =
              themes.find((t) => t.seedTracks.length > 0) ?? themes[0];
            if (firstWithSongs && firstWithSongs.id !== bootState.themeId) {
              setActiveThemeId(firstWithSongs.id);
              const canonical = getThemeRoutePath(firstWithSongs.id, undefined, themes);
              if (typeof window !== 'undefined') {
                window.history.replaceState({ themeId: firstWithSongs.id }, '', canonical);
              }
              saveUserStationSession({
                lastThemeId: firstWithSongs.id,
                byTheme: bootState.session.byTheme,
              });
            }
          }
        }
      })
      .catch(() => {
        if (active) setCatalogLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [bootState]);

  const closeAdminRoute = useCallback(
    (targetThemeId?: ThemeId, options?: { replace?: boolean }) => {
      void refreshCatalog().then((latestThemes) => {
        const list = latestThemes ?? catalogThemes;
        const map = Object.fromEntries(list.map((t) => [t.id, t]));
        const nextId = targetThemeId && map[targetThemeId] ? targetThemeId : activeTheme.id;
        setIsAdminRoute(false);
        setActiveStaticPage(null);
        if (nextId !== activeThemeId) {
          const saved = getStoredThemeFilter(userSession, nextId);
          setActiveThemeId(nextId);
          setSelectedLanguage(saved.language);
          setSelectedMood(saved.mood);
          setCurrentTrackIndex(0);
          setCurrentSec(0);
        }
        const nextPath = getThemeRoutePath(nextId, undefined, list);
        if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
          if (options?.replace) {
            window.history.replaceState({ themeId: nextId }, '', nextPath);
          } else {
            window.history.pushState({ themeId: nextId }, '', nextPath);
          }
        }
      });
    },
    [refreshCatalog, catalogThemes, activeTheme.id, activeThemeId, userSession],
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

  // Check backend API availability (YouTube proxy + WebSocket presence capability)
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
        const h = (await healthRes.json()) as {
          hasYouTubeApiKey?: boolean;
          hasPresenceWs?: boolean;
        };
        setHasApiKeyOnServer(Boolean(h.hasYouTubeApiKey));
        setHasPresenceWs(Boolean(h.hasPresenceWs));
      } catch {
        // Static catalog continues working smoothly offline or on edge CDN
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
    if (fresh.kind !== 'offline' && isPlaying) {
      playerEngineRef.current?.playNow();
    }
  }, [isPlaying]);

  if (!catalogLoaded && bootState.isCustomTheme && !bootState.staticPage && !isAdminRoute) {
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
        className="h-[100dvh] max-h-[100dvh] overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y no-scrollbar flex flex-col relative transition-colors duration-700 ease-out"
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

        {/* Subtle Transparent SVG Brand Watermark (wide desktop corner, clear of mobile controls) */}
        <div
          aria-hidden="true"
          data-testid="soniclet-svg-watermark"
          className="hidden xl:block pointer-events-none select-none fixed right-6 bottom-6 z-[5] opacity-25 transition-opacity duration-500"
        >
          <img
            src={SONICLET_WATERMARK_SVG}
            alt=""
            draggable={false}
            className="w-12 h-12 object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.45)]"
          />
        </div>

        {/* First Screen (100dvh): TopBar at top, Hero + 2 compact buttons in middle, Music Pill Bar at the very bottom */}
        <div className="relative z-10 min-h-[100dvh] h-[100dvh] w-full shrink-0 flex flex-col justify-between">
          {/* Persistent Top Navigation — stays cleanly anchored at top and smoothly transitions accent colors across themes & moods */}
          <div className="sticky top-0 z-30 shrink-0">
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

          {/* Smart Floating Install CTA: cleanly centered below TopBar on mobile/tablet (zero overlap), bottom-left corner on wide desktops */}
          <FloatingInstallButton activeTheme={effectiveTheme} uiLocale={uiLocale} />

          {/* Main Centered Hero Stage with cinematic blur-morph transition between themes + 2 compact buttons above music bar */}
          <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center px-3 sm:px-4 pt-1 pb-0.5 sm:py-3">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeTheme.id}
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

          {/* Bottom Floating Music Pill Dock — anchored at the very bottom of the first screen */}
          <div
            className="relative z-10 w-full shrink-0 pt-0.5 sm:pt-1.5"
            style={{ paddingBottom: 'max(0.6rem, env(safe-area-inset-bottom))' }}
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
              autoSwitchBanner={isPlayerBuffering && isPlaying ? null : autoSwitchBanner}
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
          </div>
        </div>

        {/* Below-the-Fold Multi-Screen Station SEO Guide (English, Hindi, Hinglish & Phonetic/Typo Variants — visible only on scroll) */}
        <StationSeoSection
          theme={effectiveTheme}
          allThemes={catalogThemes}
          uiLocale={uiLocale}
          totalTrackCount={rawTracks.length}
          availableLanguages={availableLanguages.map((l) => l.language)}
          availableMoods={availableThemeMoods.map((m) => m.mood)}
          onSelectTheme={switchThemeManually}
          onNavigateStatic={navigateToStaticPage}
        />

        {/* Below-the-Fold Copyright & Info Navigation — pure unboxed text organically immersed in the background artwork */}
        <footer
          data-testid="brand-footer"
          lang="en"
          className="relative z-10 w-full shrink-0 pt-2 pb-4 px-4 text-center select-none"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          <div
            className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[9.5px] sm:text-[10.5px] font-mono-tabular tracking-[0.14em] uppercase opacity-75 hover:opacity-95 transition-opacity duration-300"
            style={{
              color: palette.textMuted,
              textShadow: '0 1px 10px rgba(0, 0, 0, 0.78)',
            }}
          >
            <span className="inline-flex items-center gap-1.5">
              <img
                src={SONICLET_WATERMARK_SVG}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="w-3 h-3 sm:w-3.5 sm:h-3.5 object-contain shrink-0 opacity-85"
              />
              <span>© {copyrightYearRange}</span>
              <span className="font-semibold" style={{ color: palette.textPrimary }}>
                SONICLET
              </span>
              <span aria-hidden="true" className="opacity-50">
                ·
              </span>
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
              ·
            </span>

            <nav aria-label="Site information" className="inline-flex items-center gap-2 sm:gap-2.5">
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToStaticPage('about');
                }}
                className="hover:underline underline-offset-2 transition-opacity opacity-85 hover:opacity-100"
                style={{ color: palette.textPrimary }}
              >
                About
              </a>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToStaticPage('contact');
                }}
                className="hover:underline underline-offset-2 transition-opacity opacity-85 hover:opacity-100"
                style={{ color: palette.textPrimary }}
              >
                Contact
              </a>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <a
                href="/privacy-policy"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToStaticPage('privacy-policy');
                }}
                className="hover:underline underline-offset-2 transition-opacity opacity-85 hover:opacity-100"
                style={{ color: palette.textPrimary }}
              >
                Privacy
              </a>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToStaticPage('terms');
                }}
                className="hover:underline underline-offset-2 transition-opacity opacity-85 hover:opacity-100"
                style={{ color: palette.textPrimary }}
              >
                Terms
              </a>
            </nav>
          </div>
        </footer>
      </div>
      )}
    </>
  );
}
