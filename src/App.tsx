import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AdminRouteContainer } from './components/admin/AdminRouteContainer';
import { PlayerDock } from './components/PlayerDock';
import { RainAtmosphere } from './components/RainAtmosphere';
import { ThemeArtwork } from './components/ThemeArtwork';
import { TopBar } from './components/TopBar';
import { YouTubePlayerEngine, type YouTubePlayerHandle } from './components/YouTubePlayerEngine';
import { DEFAULT_PREFERENCES } from './data/themes';
import { subscribePublicSongs, subscribePublicThemes } from './firebase/catalogService';
import { useThemePresence } from './hooks/useThemePresence';
import {
  THEMES,
  THEME_MAP,
  THEME_PAGE_MAP,
  StationPageView,
  getThemeRoutePath,
  isAdminRoutePath,
  parseThemeIdFromLocation,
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
import {
  buildPlaylistOverrideMap,
  clearLocalPagePlaylistConfig,
  resolveThemeEffectivePlaylist,
  saveLocalPagePlaylistConfig,
} from './utils/pagePlaylists';
import { getAvailableLanguages } from './utils/playlistParser';
import {
  getStoredThemeFilter,
  loadUserStationSession,
  saveUserStationSession,
} from './utils/sessionStorage';
import { playThemeSfx } from './utils/sfx';
import {
  filterTracksDynamically,
  getAvailableMoodsForTracks,
  recordThemeFeedback,
  selectNextAutoTheme,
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

function resolveInitialBootState(): {
  isAdmin: boolean;
  themeId: ThemeId;
  hasExplicitRoute: boolean;
  pendingRoutePath: string | null;
  pendingRouteSearch: string;
  session: UserStationSession;
  language: string | 'all';
  mood: MoodTag | 'all';
} {
  const session = loadUserStationSession();
  if (typeof window === 'undefined') {
    const filter = getStoredThemeFilter(session, session.lastThemeId);
    return {
      isAdmin: false,
      themeId: session.lastThemeId,
      hasExplicitRoute: false,
      pendingRoutePath: null as string | null,
      pendingRouteSearch: '',
      session,
      language: filter.language,
      mood: filter.mood,
    };
  }

  if (isAdminRoutePath(window.location.pathname)) {
    const savedFilter = getStoredThemeFilter(session, session.lastThemeId);
    return {
      isAdmin: true,
      themeId: session.lastThemeId,
      hasExplicitRoute: false,
      pendingRoutePath: null as string | null,
      pendingRouteSearch: '',
      session,
      language: savedFilter.language,
      mood: savedFilter.mood,
    };
  }

  const rawPathname = window.location.pathname;
  const rawSearch = window.location.search;
  const routeThemeId = parseThemeIdFromLocation(rawPathname, rawSearch);
  const hasUnresolvedCustomPath =
    !routeThemeId && rawPathname.replace(/^\/+|\/+$/g, '').length > 0;
  const hasExplicitRoute = Boolean(routeThemeId || hasUnresolvedCustomPath);
  const initialThemeId = routeThemeId ?? session.lastThemeId;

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
    themeId: initialThemeId,
    hasExplicitRoute,
    pendingRoutePath: hasUnresolvedCustomPath ? rawPathname : null,
    pendingRouteSearch: hasUnresolvedCustomPath ? rawSearch : '',
    session: nextSession,
    language: savedFilter.language,
    mood: savedFilter.mood,
  };
}

export default function App() {
  const [bootState] = useState(resolveInitialBootState);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(bootState.isAdmin);
  const [activeThemeId, setActiveThemeId] = useState<ThemeId>(bootState.themeId);
  const [userSession, setUserSession] = useState<UserStationSession>(bootState.session);
  const [selectedLanguage, setSelectedLanguage] = useState<string | 'all'>(bootState.language);
  const [selectedMood, setSelectedMood] = useState<MoodTag | 'all'>(bootState.mood);
  const [uiLocale, setUiLocale] = useState<UiLocale>(loadUiLocale);

  // Real-time Firebase Firestore catalog (themes + songs + moods + languages + block status)
  const [firestoreThemes, setFirestoreThemes] = useState<FirestoreThemeDoc[]>([]);
  const [firestoreSongs, setFirestoreSongs] = useState<FirestoreSongDoc[]>([]);
  const [firestoreThemesLoaded, setFirestoreThemesLoaded] = useState(false);
  const [firestoreSongsLoaded, setFirestoreSongsLoaded] = useState(false);
  const pendingCustomRouteResolvedRef = useRef(!bootState.pendingRoutePath);
  const autoPickedAvailableThemeRef = useRef(false);
  const autoStartTriggeredRef = useRef(false);
  const playerEngineRef = useRef<YouTubePlayerHandle | null>(null);

  const [preferences, setPreferences] = useState<UserPreferences>(loadStoredPreferences);
  const [pagePlaylistConfigs, setPagePlaylistConfigs] = useState<
    Partial<Record<ThemeId, ThemePagePlaylistConfig>>
  >(loadInitialPageConfigs);
  const [hasApiKeyOnServer, setHasApiKeyOnServer] = useState(false);

  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [tracksPlayedInTheme, setTracksPlayedInTheme] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [volume, setVolume] = useState(82);
  const [seekTargetSec, setSeekTargetSec] = useState<number | null>(null);
  const [, setYtReady] = useState(false);

  const [autoSwitchBanner, setAutoSwitchBanner] = useState<string | null>(null);
  const [sfxPulse, setSfxPulse] = useState(false);
  const [rainEnabled, setRainEnabled] = useState(false);

  // Subscribe to public active Firestore themes & songs
  useEffect(() => {
    const unsubThemes = subscribePublicThemes((rows) => {
      setFirestoreThemes(rows);
      setFirestoreThemesLoaded(true);
    });
    const unsubSongs = subscribePublicSongs((rows) => {
      setFirestoreSongs(rows);
      setFirestoreSongsLoaded(true);
    });
    return () => {
      unsubThemes();
      unsubSongs();
    };
  }, []);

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
    if (isAdminRoute) return;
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

  const tracks = filteredResult.tracks;
  const effectiveLanguage = filteredResult.effectiveLanguage;
  const effectiveMood = filteredResult.effectiveMood;
  const currentTrack = tracks[currentTrackIndex] ?? tracks[0];

  useEffect(() => {
    if (tracks.length === 0 && isPlaying) {
      setIsPlaying(false);
    }
  }, [tracks.length, isPlaying]);

  // Automatically start playback as soon as songs load for the visitor's available theme
  useEffect(() => {
    if (isAdminRoute || autoStartTriggeredRef.current) return;
    if (!firestoreThemesLoaded || !firestoreSongsLoaded) return;
    if (!currentTrack) return;
    autoStartTriggeredRef.current = true;
    setIsPlaying(true);
  }, [isAdminRoute, firestoreThemesLoaded, firestoreSongsLoaded, currentTrack]);

  // Dynamic Firebase Firestore live listener presence across all themes
  const presence = useThemePresence(activeTheme.id, {
    isPlaying: isPlaying && !isAdminRoute,
    trackSelf: !isAdminRoute,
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
    (targetThemeId?: ThemeId) => {
      const nextId = targetThemeId && catalogThemeMap[targetThemeId] ? targetThemeId : activeTheme.id;
      setIsAdminRoute(false);
      if (nextId !== activeThemeId) {
        const saved = getStoredThemeFilter(userSession, nextId);
        setActiveThemeId(nextId);
        setSelectedLanguage(saved.language);
        setSelectedMood(saved.mood);
        setCurrentTrackIndex(0);
        setCurrentSec(0);
      }
      navigateToThemeUrl(nextId, false);
    },
    [activeTheme.id, activeThemeId, catalogThemeMap, userSession, navigateToThemeUrl],
  );

  useEffect(() => {
    if (isAdminRoute) {
      document.title = 'Admin Console — Soniclet by Kexora';
      return;
    }
    const t = getUiStrings(uiLocale);
    const copy = getLocalizedThemeCopy(activeTheme, uiLocale);
    document.title = `${copy.displayName} — ${t.siteBrand} ${t.poweredByLabel}`;
  }, [activeTheme, uiLocale, isAdminRoute]);

  // Browser Back / Forward navigation across station pages and /admin
  useEffect(() => {
    const handlePopState = () => {
      if (isAdminRoutePath(window.location.pathname)) {
        setIsPlaying(false);
        setIsAdminRoute(true);
        return;
      }
      setIsAdminRoute(false);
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

  // Smart-clock periodic check (every 60s) when Smart Clock mode is enabled
  useEffect(() => {
    if (!preferences.autoSwitchEnabled || preferences.autoSwitchMode !== 'smart-clock') return;
    const checkClock = () => {
      const result = selectNextAutoTheme(
        preferences,
        activeThemeId,
        new Date().getHours(),
        tracksPlayedInTheme,
        effectiveMood,
      );
      if (result) {
        const nextThemeObj = catalogThemeMap[result.nextThemeId];
        if (!nextThemeObj || nextThemeObj.seedTracks.length === 0) return;
        const t = getUiStrings(uiLocale);
        const nextCopy = getLocalizedThemeCopy(nextThemeObj, uiLocale);
        const savedFilter = getStoredThemeFilter(userSession, result.nextThemeId);
        setActiveThemeId(result.nextThemeId);
        setSelectedLanguage(savedFilter.language);
        setSelectedMood(savedFilter.mood);
        setCurrentTrackIndex(0);
        setTracksPlayedInTheme(1);
        setCurrentSec(0);
        navigateToThemeUrl(result.nextThemeId, true);
        persistSessionForTheme(result.nextThemeId, savedFilter.language, savedFilter.mood);
        setAutoSwitchBanner(t.bannerAutoSwitched(nextCopy.displayName, result.reason));
      }
    };
    const interval = window.setInterval(checkClock, 60_000);
    return () => window.clearInterval(interval);
  }, [
    preferences,
    activeThemeId,
    tracksPlayedInTheme,
    effectiveMood,
    uiLocale,
    userSession,
    navigateToThemeUrl,
    persistSessionForTheme,
  ]);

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
      setAutoSwitchBanner(
        lang === 'all'
          ? t.bannerAllLanguages(themeCopy.displayName)
          : t.bannerFilteredLanguage(
              themeCopy.displayName,
              localizeLanguageName(lang, uiLocale),
            ),
      );
    },
    [activeTheme, activeThemeId, selectedMood, uiLocale, persistSessionForTheme],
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
        setAutoSwitchBanner(t.bannerAllMoods(currentCopy.displayName));
        return;
      }

      const moodLabel = getLocalizedMood(mood, uiLocale).label;
      setAutoSwitchBanner(t.bannerTunedMood(currentCopy.displayName, moodLabel));
    },
    [activeTheme, activeThemeId, selectedLanguage, uiLocale, persistSessionForTheme],
  );

  const advanceTrack = useCallback(
    (forceNextTheme = false) => {
      const nextCount = tracksPlayedInTheme + 1;
      const autoResult = selectNextAutoTheme(
        preferences,
        activeThemeId,
        new Date().getHours(),
        forceNextTheme ? Math.max(preferences.tracksPerSwitch, nextCount) : nextCount,
        effectiveMood,
      );

      if (
        autoResult &&
        (forceNextTheme ||
          nextCount > preferences.tracksPerSwitch ||
          preferences.autoSwitchMode === 'smart-clock')
      ) {
        const nextTheme = catalogThemeMap[autoResult.nextThemeId];
        if (nextTheme && nextTheme.seedTracks.length > 0) {
          const t = getUiStrings(uiLocale);
          const nextCopy = getLocalizedThemeCopy(nextTheme, uiLocale);
          const savedFilter = getStoredThemeFilter(userSession, autoResult.nextThemeId);
          setActiveThemeId(autoResult.nextThemeId);
          setSelectedLanguage(savedFilter.language);
          setSelectedMood(savedFilter.mood);
          setCurrentTrackIndex(0);
          setTracksPlayedInTheme(1);
          setCurrentSec(0);
          setDurationSec(0);
          navigateToThemeUrl(autoResult.nextThemeId, true);
          persistSessionForTheme(autoResult.nextThemeId, savedFilter.language, savedFilter.mood);
          setAutoSwitchBanner(t.bannerAutoSwitched(nextCopy.displayName, autoResult.reason));
          return;
        }
      }

      setTracksPlayedInTheme(nextCount);
      setCurrentSec(0);
      setDurationSec(0);
      if (tracks.length <= 1) {
        setCurrentTrackIndex(0);
        return;
      }

      if (preferences.shuffleEnabled) {
        const candidates = tracks
          .map((_, i) => i)
          .filter((i) => i !== currentTrackIndex);
        const pick = candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
        setCurrentTrackIndex(pick);
      } else {
        setCurrentTrackIndex((prev) => (prev + 1) % tracks.length);
      }
    },
    [
      tracksPlayedInTheme,
      preferences,
      activeThemeId,
      effectiveMood,
      uiLocale,
      tracks,
      currentTrackIndex,
      userSession,
      navigateToThemeUrl,
      persistSessionForTheme,
    ],
  );

  const handlePrev = useCallback(() => {
    setCurrentSec(0);
    setDurationSec(0);
    if (tracks.length === 0) return;
    setCurrentTrackIndex((prev) => (prev - 1 + tracks.length) % tracks.length);
  }, [tracks.length]);

  // Global keyboard shortcuts for desktop accessibility (Space = Play/Pause, ArrowRight = Next, ArrowLeft = Previous)
  useEffect(() => {
    if (isAdminRoute) return;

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
  }, [isAdminRoute, tracks.length, handleTogglePlay, advanceTrack, handlePrev]);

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
  const { palette } = activeTheme;
  const playlistSourceLabel =
    resolvedPlaylist.customSlots.length === 0
      ? getLocalizedThemeCopy(activeTheme, uiLocale).playlistSourceDefault
      : resolvedPlaylist.activeLabel;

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
      <YouTubePlayerEngine
        ref={playerEngineRef}
        track={currentTrack}
        themeName={activeTheme.name}
        isPlaying={isPlaying}
        volume={volume}
        seekTargetSec={seekTargetSec}
        onSeekConsumed={handleSeekConsumed}
        onProgress={handleProgress}
        onTrackEnded={() => advanceTrack(false)}
        onPrevTrack={handlePrev}
        onPlaybackReadyChange={setYtReady}
        onPlayingStateSync={setIsPlaying}
      />

      <div
        className="h-[100dvh] max-h-[100dvh] overflow-hidden flex flex-col relative transition-colors duration-700 ease-out"
        style={{
          backgroundColor: palette.bg,
          color: palette.textPrimary,
        }}
        data-station-page={activeTheme.slug}
      >
        {/* Full-bleed Responsive Artwork Backdrop with smooth blur crossfade */}
        <ThemeArtwork
          themeId={activeTheme.id}
          isPlaying={isPlaying}
          accent={palette.accent}
          variant="background"
        />

        {/* Gentle Monsoon Rain + Drifting Clouds + Soft Lightning Ambience */}
        <RainAtmosphere enabled={rainEnabled} />

        {/* Persistent Top Navigation — smoothly transitions accent colors across themes */}
        <div className="relative shrink-0">
          <TopBar
            themes={dropdownThemes}
            activeTheme={activeTheme}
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
                theme={activeTheme}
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
            theme={activeTheme}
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

          {/* Copyright Footer — always kept in English across all UI languages */}
          <footer
            data-testid="brand-footer"
            lang="en"
            className="pt-1 pb-1 px-4 text-center select-none"
          >
            <p
              className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular tracking-[0.14em] uppercase transition-colors duration-500"
              style={{ color: palette.textMuted, opacity: 0.72 }}
            >
              <span>©</span>
              <span className="font-semibold" style={{ color: palette.textPrimary }}>
                SONICLET
              </span>
              <span aria-hidden="true">·</span>
              <span>BY KEXORA</span>
            </p>
          </footer>
        </div>
      </div>
    </>
  );
}
