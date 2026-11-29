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
import { getUiStrings, type UiLocale } from '../utils/i18n';
import { formatDurationSeconds } from '../utils/playlistParser';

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
  const hasTrack = Boolean(currentTrack);
  const t = getUiStrings(uiLocale);

  useEffect(() => {
    setThumbFailed(false);
  }, [currentTrack?.id, currentTrack?.videoId]);
  const { palette } = theme;
  const effectiveDuration = hasTrack
    ? durationSec > 0
      ? durationSec
      : currentTrack?.durationSec || 210
    : 0;
  const progressPct =
    hasTrack && effectiveDuration > 0
      ? Math.min(100, Math.max(0, (currentSec / effectiveDuration) * 100))
      : 0;

  const thumbUrl =
    currentTrack?.thumbnail ||
    (currentTrack?.videoId ? `https://i.ytimg.com/vi/${currentTrack.videoId}/hqdefault.jpg` : '');

  return (
    <section
      aria-label={t.musicPlayerRegion}
      className="relative w-full max-w-[700px] mx-auto px-2.5 sm:px-6 pt-1 sm:pt-2 pb-0.5 sm:pb-1"
    >
      {/* Floating temporary status toast (mood/language change, share confirmation) positioned cleanly above the 2 action buttons with zero layout shift */}
      <AnimatePresence mode="wait">
        {autoSwitchBanner && (
          <motion.div
            key={autoSwitchBanner}
            role="status"
            aria-live="polite"
            data-testid="status-toast-banner"
            initial={{ opacity: 0, y: 10, scale: 0.92, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 6, scale: 0.94, filter: 'blur(6px)' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[calc(100%+3.35rem)] sm:bottom-[calc(100%+4.65rem)] z-30 w-max max-w-[calc(100vw-2rem)]"
          >
            <div
              className={`apple-glass-pill inline-flex items-center gap-2 h-[30px] sm:h-[32px] px-3 sm:px-3.5 rounded-full border text-[10.5px] sm:text-[11.5px] font-medium shadow-xl ${
                uiLocale === 'hi' ? 'font-hindi' : 'font-sans'
              }`}
              style={{
                borderColor: `${palette.accent}80`,
                color: '#FFFFFF',
                boxShadow:
                  '0 12px 28px rgba(0, 0, 0, 0.42), inset 0 1px 1px rgba(255, 255, 255, 0.34)',
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{
                  backgroundColor: palette.accent,
                  boxShadow: `0 0 8px ${palette.accent}`,
                }}
                aria-hidden="true"
              />
              <span className="truncate leading-normal">{autoSwitchBanner}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Apple Liquid Glass Pill Music Bar anchored at the bottom of the first screen */}
      <div
        data-testid="player-pill-dock"
        className="apple-glass-musicbar relative flex items-center gap-2 sm:gap-3.5 px-2 sm:px-3.5 py-1.5 sm:py-2 rounded-full border transition-all duration-500 ease-out"
        style={{
          borderColor: 'rgba(255, 255, 255, 0.24)',
          boxShadow: `0 22px 50px rgba(0, 0, 0, 0.48), 0 6px 18px rgba(0, 0, 0, 0.28), 0 0 0 1px ${palette.accent}28, inset 0 1px 0 rgba(255, 255, 255, 0.36), inset 0 -1px 0 rgba(255, 255, 255, 0.1)`,
        }}
      >
        {/* Left + Center: Circular Artwork + Track Info + Slim Scrubber */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${theme.id}-${currentTrack?.id ?? 'empty'}-art`}
              initial={{ opacity: 0, scale: 0.9, filter: 'blur(6px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.9, filter: 'blur(6px)' }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-full overflow-hidden shrink-0 flex items-center justify-center border transition-colors duration-500"
              style={{
                backgroundColor: palette.surfaceElevated,
                borderColor: `${palette.accent}55`,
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
                <Music2 className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: palette.accent }} aria-hidden="true" />
              )}
            </motion.div>
          </AnimatePresence>

          <div className="min-w-0 flex-1">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${theme.id}-${currentTrack?.id ?? 'empty'}-meta`}
                initial={{ opacity: 0, filter: 'blur(6px)', y: 3 }}
                animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                exit={{ opacity: 0, filter: 'blur(6px)', y: -3 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="min-w-0"
              >
                <h2
                  className="text-[11px] sm:text-[13.5px] font-semibold truncate leading-[1.45]"
                  style={{ color: hasTrack ? palette.textPrimary : palette.textMuted }}
                  data-testid="current-track-title"
                >
                  {currentTrack?.title ?? t.noTracksLoaded}
                </h2>
              </motion.div>
            </AnimatePresence>

            {/* Compact Inline Seek Bar */}
            <div className="mt-0.5 sm:mt-1 flex items-center gap-1.5 sm:gap-2">
              <span
                className="text-[9.5px] sm:text-[10px] font-mono-tabular shrink-0 leading-none"
                style={{ color: palette.textMuted }}
              >
                {formatDurationSeconds(hasTrack ? currentSec : 0)}
              </span>
              <input
                type="range"
                aria-label={t.seekTrack}
                disabled={!hasTrack}
                min={0}
                max={Math.max(1, Math.floor(effectiveDuration))}
                value={hasTrack ? Math.min(Math.floor(currentSec), Math.floor(effectiveDuration)) : 0}
                onChange={(e) => onSeek(Number(e.target.value))}
                className="w-full h-1 rounded-full appearance-none cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                style={{
                  accentColor: palette.accent,
                  background: `linear-gradient(to right, ${palette.accent} ${progressPct}%, rgba(255,255,255,0.16) ${progressPct}%)`,
                }}
              />
              <span
                className="text-[9.5px] sm:text-[10px] font-mono-tabular shrink-0 leading-none"
                style={{ color: palette.textMuted }}
              >
                {formatDurationSeconds(effectiveDuration)}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Transport Controls + Desktop Volume inside the floating pill */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            type="button"
            onClick={onPrev}
            disabled={!hasTrack}
            aria-label={t.previousSong}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer hover:bg-white/10 active:scale-95 focus-visible:outline-none focus-visible:ring-2 disabled:opacity-35 disabled:cursor-not-allowed"
            style={{ color: palette.textPrimary }}
          >
            <SkipBack className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            disabled={!hasTrack}
            aria-label={isPlaying ? t.pauseRadio : t.playRadio}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all duration-300 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              backgroundColor: palette.accent,
              color: palette.accentText,
            }}
          >
            {isPlaying && hasTrack ? (
              <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" aria-hidden="true" />
            ) : (
              <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current ml-0.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!hasTrack}
            aria-label={t.nextSong}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer hover:bg-white/10 active:scale-95 focus-visible:outline-none focus-visible:ring-2 disabled:opacity-35 disabled:cursor-not-allowed"
            style={{ color: palette.textPrimary }}
          >
            <SkipForward className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          </button>

          <div
            className="hidden md:flex items-center gap-1.5 pl-2 ml-1 border-l"
            style={{ borderColor: 'rgba(255, 255, 255, 0.12)' }}
          >
            <button
              type="button"
              onClick={() => onVolumeChange(volume === 0 ? 80 : 0)}
              aria-label={volume === 0 ? t.unmute : t.mute}
              className="p-1.5 rounded-full cursor-pointer hover:bg-white/10 transition-colors"
              style={{ color: palette.textMuted }}
            >
              {volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
            <input
              type="range"
              aria-label={t.volume}
              min={0}
              max={100}
              value={volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              className="w-16 h-1 rounded-full appearance-none cursor-pointer"
              style={{
                accentColor: palette.accent,
                background: `linear-gradient(to right, ${palette.accent} ${volume}%, rgba(255,255,255,0.16) ${volume}%)`,
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
