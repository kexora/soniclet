import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { YouTubePlayerEngine } from './components/YouTubePlayerEngine';
import { DEFAULT_PREFERENCES, MOOD_LABELS } from './data/themes';
import {
  THEMES,
  THEME_MAP,
  THEME_PAGE_MAP,
  getThemeRoutePath,
  parseThemeIdFromLocation,
} from './pages/registry';
import type {
  MoodTag,
  ThemeId,
  ThemePagePlaylistConfig,
  ThemePlaylistSlot,
  UserPreferences,
  UserStationSession,
} from './types/radio';
import {
  buildPlaylistOverrideMap,
  clearLocalPagePlaylistConfig,
  loadLocalPagePlaylistConfig,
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
  findBestThemeForMood,
  getAvailableMoodsForTracks,
  recordThemeFeedback,
  selectNextAutoTheme,
} from './utils/themeEngine';

const PREFS_STORAGE_KEY = 'desi-radio-preferences-v1';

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
  const result: Partial<Record<ThemeId, ThemePagePlaylistConfig>> = {};
  for (const theme of THEMES) {
    const cfg = loadLocalPagePlaylistConfig(theme.id);
    if (Object.keys(cfg.slots).length > 0) {
      result[theme.id] = cfg;
    }
  }
  return result;
}

function resolveInitialBootState(): {
  themeId: ThemeId;
  session: UserStationSession;
  language: string | 'all';
  mood: MoodTag | 'all';
} {
  const session = loadUserStationSession();
  if (typeof window === 'undefined') {
    const filter = getStoredThemeFilter(session, session.lastThemeId);
    return {
      themeId: session.lastThemeId,
      session,
      language: filter.language,
      mood: filter.mood,
    };
  }

  const routeThemeId = parseThemeIdFromLocation(window.location.pathname, window.location.search);
  const initialThemeId = routeThemeId ?? session.lastThemeId;
  const canonicalPath = getThemeRoutePath(initialThemeId);

  if (window.location.pathname !== canonicalPath || window.location.search) {
    window.history.replaceState({ themeId: initialThemeId }, '', canonicalPath);
  }

  const nextSession: UserStationSession = {
    lastThemeId: initialThemeId,
    byTheme: session.byTheme,
  };
  saveUserStationSession(nextSession);

  const savedFilter = getStoredThemeFilter(nextSession, initialThemeId);
  return {
    themeId: initialThemeId,
    session: nextSession,
    language: savedFilter.language,
    mood: savedFilter.mood,
  };
}

export default function App() {
  const [bootState] = useState(resolveInitialBootState);
  const [activeThemeId, setActiveThemeId] = useState<ThemeId>(bootState.themeId);
  const [userSession, setUserSession] = useState<UserStationSession>(bootState.session);
  const [selectedLanguage, setSelectedLanguage] = useState<string | 'all'>(bootState.language);
  const [selectedMood, setSelectedMood] = useState<MoodTag | 'all'>(bootState.mood);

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
  const [ytReady, setYtReady] = useState(false);

  const [autoSwitchBanner, setAutoSwitchBanner] = useState<string | null>(null);
  const [sfxPulse, setSfxPulse] = useState(false);

  const activeTheme = THEME_MAP[activeThemeId] ?? THEME_MAP['bus-driver'];
  const activePageConfig: ThemePagePlaylistConfig = pagePlaylistConfigs[activeTheme.id] ?? {
    themeId: activeTheme.id,
    slots: {},
  };

  const playlistOverrides = useMemo(
    () => buildPlaylistOverrideMap(THEMES, pagePlaylistConfigs),
    [pagePlaylistConfigs],
  );

  const resolvedPlaylist = useMemo(
    () => resolveThemeEffectivePlaylist(activeTheme, activePageConfig),
    [activeTheme, activePageConfig],
  );
  const rawTracks = resolvedPlaylist.tracks;

  const availableLanguages = useMemo(() => getAvailableLanguages(rawTracks), [rawTracks]);
  const availableThemeMoods = useMemo(
    () => getAvailableMoodsForTracks(rawTracks, activeTheme.moods),
    [rawTracks, activeTheme.moods],
  );

  const filteredResult = useMemo(
    () => filterTracksDynamically(rawTracks, activeTheme.moods, selectedLanguage, selectedMood),
    [rawTracks, activeTheme.moods, selectedLanguage, selectedMood],
  );

  const tracks = filteredResult.tracks;
  const effectiveLanguage = filteredResult.effectiveLanguage;
  const effectiveMood = filteredResult.effectiveMood;
  const currentTrack = tracks[currentTrackIndex] ?? tracks[0];

  // Deterministic listener count per station
  const listenersAboard = useMemo(() => {
    const idx = THEMES.findIndex((t) => t.id === activeTheme.id);
    return 104 + idx * 17 + (isPlaying ? 3 : 0);
  }, [activeTheme.id, isPlaying]);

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

  // Sync browser URL + document title whenever activeThemeId changes
  const navigateToThemeUrl = useCallback((themeId: ThemeId, replace = false) => {
    if (typeof window === 'undefined') return;
    const nextPath = getThemeRoutePath(themeId);
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState({ themeId }, '', nextPath);
      } else {
        window.history.pushState({ themeId }, '', nextPath);
      }
    }
  }, []);

  useEffect(() => {
    document.title = `${activeTheme.name} — Desi Radio`;
  }, [activeTheme.name]);

  // Browser Back / Forward navigation across station pages
  useEffect(() => {
    const handlePopState = () => {
      const routeThemeId = parseThemeIdFromLocation(
        window.location.pathname,
        window.location.search,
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
  }, [userSession, persistSessionForTheme]);

  // Load saved per-page playlist configs & health from server on mount
  useEffect(() => {
    let active = true;
    async function loadServerState() {
      try {
        const [healthRes, pagesRes] = await Promise.all([
          fetch('/api/health'),
          fetch('/api/pages/playlists'),
        ]);
        if (!active) return;
        if (healthRes.ok) {
          const h = (await healthRes.json()) as { hasYouTubeApiKey?: boolean };
          setHasApiKeyOnServer(Boolean(h.hasYouTubeApiKey));
        }
        if (pagesRes.ok) {
          const data = (await pagesRes.json()) as {
            pages?: Partial<Record<ThemeId, ThemePagePlaylistConfig>>;
          };
          if (data.pages && Object.keys(data.pages).length > 0) {
            setPagePlaylistConfigs((prev) => {
              const merged = { ...prev };
              for (const [id, cfg] of Object.entries(data.pages ?? {})) {
                if (!cfg) continue;
                merged[id as ThemeId] = cfg;
                saveLocalPagePlaylistConfig(cfg);
              }
              return merged;
            });
          }
        }
      } catch {
        // Offline / fallback to local + seed playlists
      }
    }
    void loadServerState();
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
        const savedFilter = getStoredThemeFilter(userSession, result.nextThemeId);
        setActiveThemeId(result.nextThemeId);
        setSelectedLanguage(savedFilter.language);
        setSelectedMood(savedFilter.mood);
        setCurrentTrackIndex(0);
        setTracksPlayedInTheme(1);
        setCurrentSec(0);
        navigateToThemeUrl(result.nextThemeId, true);
        persistSessionForTheme(result.nextThemeId, savedFilter.language, savedFilter.mood);
        setAutoSwitchBanner(
          `Auto-switched to ${THEME_MAP[result.nextThemeId].name} (${result.reason})`,
        );
      }
    };
    const interval = window.setInterval(checkClock, 60_000);
    return () => window.clearInterval(interval);
  }, [
    preferences,
    activeThemeId,
    tracksPlayedInTheme,
    effectiveMood,
    userSession,
    navigateToThemeUrl,
    persistSessionForTheme,
  ]);

  // Fallback progress ticker when YouTube iframe API is unreachable in restricted sandboxes
  useEffect(() => {
    if (!isPlaying || ytReady || Boolean(currentTrack?.directAudioUrl)) return;
    const targetDur = currentTrack?.durationSec || 210;
    const id = window.setInterval(() => {
      setCurrentSec((prev) => {
        if (prev + 1 >= targetDur) {
          return targetDur;
        }
        return prev + 1;
      });
      setDurationSec(targetDur);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, ytReady, currentTrack]);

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
    },
    [userSession, navigateToThemeUrl, persistSessionForTheme],
  );

  const handleSelectLanguage = useCallback(
    (lang: string | 'all') => {
      setSelectedLanguage(lang);
      setCurrentTrackIndex(0);
      setCurrentSec(0);
      setDurationSec(0);
      persistSessionForTheme(activeThemeId, lang, selectedMood);
      setAutoSwitchBanner(
        lang === 'all'
          ? `Showing all languages in ${activeTheme.name}`
          : `${activeTheme.name} filtered to ${lang} songs`,
      );
    },
    [activeTheme.name, activeThemeId, selectedMood, persistSessionForTheme],
  );

  const handleSelectMood = useCallback(
    (mood: MoodTag | 'all') => {
      if (mood === 'all') {
        setSelectedMood('all');
        setCurrentTrackIndex(0);
        setCurrentSec(0);
        setDurationSec(0);
        persistSessionForTheme(activeThemeId, selectedLanguage, 'all');
        setAutoSwitchBanner(`Playing all moods in ${activeTheme.name}`);
        return;
      }

      // Sync mood with user preferences so Auto-Switch dynamically adapts too
      setPreferences((prev) =>
        prev.selectedMoods.includes(mood)
          ? prev
          : { ...prev, selectedMoods: [...prev.selectedMoods, mood] },
      );

      const bestThemeId = findBestThemeForMood(
        THEMES,
        playlistOverrides,
        preferences,
        activeThemeId,
        mood,
      );

      setSelectedMood(mood);
      setCurrentTrackIndex(0);
      setCurrentSec(0);
      setDurationSec(0);

      if (bestThemeId !== activeThemeId) {
        const savedLang = getStoredThemeFilter(userSession, bestThemeId).language;
        setActiveThemeId(bestThemeId);
        setSelectedLanguage(savedLang);
        setTracksPlayedInTheme(1);
        navigateToThemeUrl(bestThemeId, false);
        persistSessionForTheme(bestThemeId, savedLang, mood);
        setAutoSwitchBanner(
          `Switched to ${THEME_MAP[bestThemeId].name} for ${MOOD_LABELS[mood].label} mood`,
        );
      } else {
        persistSessionForTheme(activeThemeId, selectedLanguage, mood);
        setAutoSwitchBanner(
          `${activeTheme.name} tuned to ${MOOD_LABELS[mood].label} songs`,
        );
      }
    },
    [
      activeTheme.name,
      activeThemeId,
      playlistOverrides,
      preferences,
      selectedLanguage,
      userSession,
      navigateToThemeUrl,
      persistSessionForTheme,
    ],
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
        const nextTheme = THEME_MAP[autoResult.nextThemeId];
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
        setAutoSwitchBanner(`Auto-switched to ${nextTheme.name} — ${autoResult.reason}`);
        return;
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

  const handleFeedback = useCallback(
    (action: 'like' | 'skip') => {
      setPreferences((prev) => recordThemeFeedback(prev, activeThemeId, action));
      if (action === 'skip') {
        advanceTrack(false);
      } else {
        setAutoSwitchBanner(`Boosted ${activeTheme.name} preference`);
      }
    },
    [activeThemeId, activeTheme.name, advanceTrack],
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

      try {
        await fetch(`/api/pages/${encodeURIComponent(activeTheme.id)}/playlists`, {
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

      try {
        await fetch(
          `/api/pages/${encodeURIComponent(activeTheme.id)}/playlists?slotKey=${encodeURIComponent(slotKey)}`,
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

    try {
      await fetch(`/api/pages/${encodeURIComponent(activeTheme.id)}/playlists`, {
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

  const ActivePageComponent = THEME_PAGE_MAP[activeTheme.id].Component;

  return (
    <>
      <YouTubePlayerEngine
        track={currentTrack}
        isPlaying={isPlaying}
        volume={volume}
        seekTargetSec={seekTargetSec}
        onSeekConsumed={handleSeekConsumed}
        onProgress={handleProgress}
        onTrackEnded={() => advanceTrack(false)}
        onPlaybackReadyChange={setYtReady}
      />

      <ActivePageComponent
        theme={activeTheme}
        allThemes={THEMES}
        listenersAboard={listenersAboard}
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
        playlistSourceLabel={resolvedPlaylist.activeLabel}
        isPlaying={isPlaying}
        currentSec={currentSec}
        durationSec={durationSec}
        volume={volume}
        tracksPlayedInTheme={tracksPlayedInTheme}
        autoSwitchBanner={autoSwitchBanner}
        sfxPulse={sfxPulse}
        hasApiKeyOnServer={hasApiKeyOnServer}
        onSelectTheme={switchThemeManually}
        onSelectLanguage={handleSelectLanguage}
        onSelectMood={handleSelectMood}
        onSfxClick={handleSfxClick}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onPrev={handlePrev}
        onNext={advanceTrack}
        onSelectTrack={(idx) => {
          setCurrentTrackIndex(idx);
          setCurrentSec(0);
          setIsPlaying(true);
        }}
        onSeek={(sec) => {
          setCurrentSec(sec);
          setSeekTargetSec(sec);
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
    </>
  );
}
