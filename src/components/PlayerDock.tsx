import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ThemeConfig, TrackItem } from '../types/radio';
import { getUiStrings, localizeLanguageName, type UiLocale } from '../utils/i18n';
import { formatDurationSeconds, inferTrackLanguage } from '../utils/playlistParser';

interface PlayerDockProps {
  theme: ThemeConfig;
  tracks: TrackItem[];
  currentIndex: number;
  isPlaying: boolean;
  currentSec: number;
  durationSec: number;
  volume: number;
  shuffleEnabled: boolean;
  playlistSourceLabel: string;
  autoSwitchBanner: string | null;
  uiLocale?: UiLocale;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSelectTrack: (index: number) => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleShuffle: () => void;
  onFeedback: (action: 'like' | 'skip') => void;
  onOpenPlaylists?: () => void;
}

export function PlayerDock({
  theme,
  tracks,
  currentIndex,
  isPlaying,
  currentSec,
  durationSec,
  volume,
  playlistSourceLabel,
  autoSwitchBanner,
  uiLocale = 'en',
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
}: PlayerDockProps) {
  const [thumbFailed, setThumbFailed] = useState(false);

  const currentTrack = tracks[currentIndex] ?? tracks[0];
  const t = getUiStrings(uiLocale);

  useEffect(() => {
    setThumbFailed(false);
  }, [currentTrack?.id, currentTrack?.videoId]);
  const { palette } = theme;
  const effectiveDuration = durationSec > 0 ? durationSec : currentTrack?.durationSec || 210;
  const progressPct = Math.min(100, Math.max(0, (currentSec / effectiveDuration) * 100));

  const thumbUrl =
    currentTrack?.thumbnail ||
    (currentTrack?.videoId ? `https://i.ytimg.com/vi/${currentTrack.videoId}/hqdefault.jpg` : '');

  return (
    <section
      aria-label={t.musicPlayerRegion}
      className="w-full max-w-[660px] mx-auto px-4 mt-5 pb-4"
    >
      {autoSwitchBanner && (
        <div
          className="mb-2.5 px-3.5 py-1.5 rounded-lg border text-xs flex items-center justify-between gap-2 transition-colors duration-500"
          style={{
            backgroundColor: palette.surfaceElevated,
            borderColor: palette.accent,
            color: palette.textPrimary,
          }}
        >
          <span>{autoSwitchBanner}</span>
        </div>
      )}

      <div
        className="rounded-2xl border p-3.5 sm:p-4 shadow-xl backdrop-blur-xl transition-colors duration-500 ease-out"
        style={{
          backgroundColor: palette.surface,
          borderColor: palette.border,
        }}
      >
        {/* Top Row: Thumbnail + Title with smooth blur-fade transition */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${theme.id}-${currentTrack?.id ?? 'empty'}`}
            initial={{ opacity: 0, filter: 'blur(8px)', y: 4 }}
            animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
            exit={{ opacity: 0, filter: 'blur(8px)', y: -4 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-3.5"
          >
            <div
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden shrink-0 flex items-center justify-center border transition-colors duration-500"
              style={{
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.border,
              }}
            >
              {thumbUrl && !thumbFailed ? (
                <img
                  src={thumbUrl}
                  alt={currentTrack?.title ?? 'Track artwork'}
                  referrerPolicy="no-referrer"
                  onError={() => setThumbFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Music2 className="w-6 h-6" style={{ color: palette.accent }} aria-hidden="true" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h2
                className="text-sm sm:text-base font-semibold truncate"
                style={{ color: palette.textPrimary }}
                data-testid="current-track-title"
              >
                {currentTrack?.title ?? t.noTracksLoaded}
              </h2>
              <p
                className={`text-xs truncate mt-0.5 ${uiLocale === 'hi' ? 'font-hindi' : ''}`}
                style={{ color: palette.textMuted }}
              >
                {currentTrack?.artist ?? theme.name}
                {currentTrack
                  ? ` · ${localizeLanguageName(currentTrack.language || inferTrackLanguage(currentTrack.title, currentTrack.artist), uiLocale)}`
                  : ''}{' '}
                · {playlistSourceLabel}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Progress Bar */}
        <div className="mt-3.5">
          <div className="flex items-center gap-2.5">
            <span
              className="text-[11px] font-mono-tabular w-10 text-right shrink-0"
              style={{ color: palette.textMuted }}
            >
              {formatDurationSeconds(currentSec)}
            </span>
            <input
              type="range"
              aria-label={t.seekTrack}
              min={0}
              max={Math.max(1, Math.floor(effectiveDuration))}
              value={Math.min(Math.floor(currentSec), Math.floor(effectiveDuration))}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="w-full h-1.5 rounded-lg appearance-none cursor-pointer"
              style={{
                accentColor: palette.accent,
                background: `linear-gradient(to right, ${palette.accent} ${progressPct}%, rgba(255,255,255,0.12) ${progressPct}%)`,
              }}
            />
            <span
              className="text-[11px] font-mono-tabular w-10 shrink-0"
              style={{ color: palette.textMuted }}
            >
              {formatDurationSeconds(effectiveDuration)}
            </span>
          </div>
        </div>

        {/* Transport + Volume */}
        <div className="mt-3 flex items-center justify-center sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-center gap-2">
          <div className="hidden sm:block" aria-hidden="true" />

          <div className="flex items-center justify-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onPrev}
              aria-label={t.previousSong}
              className="p-2 rounded-full transition-colors cursor-pointer hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2"
              style={{ color: palette.textPrimary }}
            >
              <SkipBack className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? t.pauseRadio : t.playRadio}
              className="w-10 h-10 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
              style={{
                backgroundColor: palette.accent,
                color: palette.accentText,
              }}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label={t.nextSong}
              className="p-2 rounded-full transition-colors cursor-pointer hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2"
              style={{ color: palette.textPrimary }}
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="hidden sm:flex items-center justify-end gap-2 shrink-0 sm:justify-self-end">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onVolumeChange(volume === 0 ? 80 : 0)}
                aria-label={volume === 0 ? t.unmute : t.mute}
                className="p-1.5 rounded cursor-pointer hover:bg-white/8"
                style={{ color: palette.textMuted }}
              >
                {volume === 0 ? (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              <input
                type="range"
                aria-label={t.volume}
                min={0}
                max={100}
                value={volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                className="w-16 h-1.5 rounded-lg appearance-none cursor-pointer"
                style={{
                  accentColor: palette.accent,
                  background: `linear-gradient(to right, ${palette.accent} ${volume}%, rgba(255,255,255,0.16) ${volume}%)`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
