import { useEffect, useRef } from 'react';
import type { TrackItem } from '../types/radio';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          height?: string | number;
          width?: string | number;
          videoId?: string;
          host?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
            onError?: () => void;
          };
        },
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

interface YouTubePlayerEngineProps {
  track: TrackItem | undefined;
  isPlaying: boolean;
  volume: number; // 0..100
  seekTargetSec: number | null;
  onSeekConsumed: () => void;
  onProgress: (currentSec: number, durationSec: number) => void;
  onTrackEnded: () => void;
  onPlaybackReadyChange: (ready: boolean) => void;
}

let ytApiPromise: Promise<void> | null = null;

function ensureYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => resolve(); // Fail gracefully in restricted sandboxes
      document.head.appendChild(tag);
    }

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevCallback) prevCallback();
      resolve();
    };

    // Safety timeout if offline or blocked by sandbox
    setTimeout(() => resolve(), 3500);
  });

  return ytApiPromise;
}

export function YouTubePlayerEngine({
  track,
  isPlaying,
  volume,
  seekTargetSec,
  onSeekConsumed,
  onProgress,
  onTrackEnded,
  onPlaybackReadyChange,
}: YouTubePlayerEngineProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const loadedVideoIdRef = useRef<string | null>(null);

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  const onEndedRef = useRef(onTrackEnded);
  onEndedRef.current = onTrackEnded;
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  const hasDirectAudio = Boolean(track?.directAudioUrl);

  // Initialize privacy-enhanced youtube-nocookie IFrame player once
  useEffect(() => {
    let cancelled = false;

    async function init() {
      await ensureYouTubeIframeApi();
      if (cancelled || !containerRef.current || !window.YT?.Player) return;

      try {
        playerRef.current = new window.YT.Player(containerRef.current, {
          height: '1',
          width: '1',
          host: 'https://www.youtube-nocookie.com',
          videoId: track?.videoId,
          playerVars: {
            autoplay: isPlayingRef.current ? 1 : 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (cancelled) return;
              ytReadyRef.current = true;
              onPlaybackReadyChange(true);
              e.target.setVolume(volumeRef.current);
              if (track?.videoId) {
                loadedVideoIdRef.current = track.videoId;
                if (isPlayingRef.current) {
                  e.target.playVideo();
                }
              }
            },
            onStateChange: (e) => {
              if (cancelled) return;
              if (e.data === window.YT?.PlayerState?.ENDED) {
                onEndedRef.current();
              }
            },
            onError: () => {
              // On embed-restricted video, smoothly advance so radio never stalls
              if (!cancelled && isPlayingRef.current) {
                setTimeout(() => {
                  if (!cancelled && isPlayingRef.current) {
                    onEndedRef.current();
                  }
                }, 1200);
              }
            },
          },
        });
      } catch {
        onPlaybackReadyChange(false);
      }
    }

    void init();

    return () => {
      cancelled = true;
      ytReadyRef.current = false;
      try {
        playerRef.current?.destroy();
      } catch {
        // Ignore cleanup errors
      }
      playerRef.current = null;
    };
    // Mount once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load new YouTube videoId when track changes
  useEffect(() => {
    if (hasDirectAudio) {
      if (ytReadyRef.current) {
        try {
          playerRef.current?.pauseVideo();
        } catch {
          // ignore
        }
      }
      return;
    }

    if (!track?.videoId || !ytReadyRef.current || !playerRef.current) return;
    if (loadedVideoIdRef.current === track.videoId) return;

    loadedVideoIdRef.current = track.videoId;
    try {
      if (isPlaying) {
        playerRef.current.loadVideoById(track.videoId);
      } else {
        playerRef.current.cueVideoById(track.videoId);
      }
    } catch {
      // ignore
    }
  }, [track?.videoId, hasDirectAudio, isPlaying]);

  // Sync play/pause for YouTube or direct audio
  useEffect(() => {
    if (hasDirectAudio) {
      const audio = audioRef.current;
      if (!audio) return;
      if (isPlaying) {
        void audio.play().catch(() => {});
      } else {
        audio.pause();
      }
      return;
    }

    if (!ytReadyRef.current || !playerRef.current) return;
    try {
      if (isPlaying) {
        playerRef.current.playVideo();
      } else {
        playerRef.current.pauseVideo();
      }
    } catch {
      // ignore
    }
  }, [isPlaying, hasDirectAudio]);

  // Sync volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = Math.max(0, Math.min(1, volume / 100));
    }
    if (ytReadyRef.current && playerRef.current) {
      try {
        playerRef.current.setVolume(volume);
      } catch {
        // ignore
      }
    }
  }, [volume]);

  // Sync explicit user seek
  useEffect(() => {
    if (seekTargetSec === null) return;
    if (hasDirectAudio && audioRef.current) {
      audioRef.current.currentTime = seekTargetSec;
    } else if (ytReadyRef.current && playerRef.current) {
      try {
        playerRef.current.seekTo(seekTargetSec, true);
      } catch {
        // ignore
      }
    }
    onSeekConsumed();
  }, [seekTargetSec, hasDirectAudio, onSeekConsumed]);

  // Poll YouTube player progress when active
  useEffect(() => {
    if (hasDirectAudio || !isPlaying) return;

    const timer = window.setInterval(() => {
      if (!ytReadyRef.current || !playerRef.current) return;
      try {
        const current = playerRef.current.getCurrentTime();
        const duration = playerRef.current.getDuration();
        if (Number.isFinite(current) && Number.isFinite(duration) && duration > 0) {
          onProgressRef.current(current, duration);
        }
      } catch {
        // ignore
      }
    }, 500);

    return () => window.clearInterval(timer);
  }, [hasDirectAudio, isPlaying]);

  return (
    <div className="sr-only" aria-hidden="true">
      <div ref={containerRef} />
      {hasDirectAudio && track?.directAudioUrl && (
        <audio
          ref={audioRef}
          src={track.directAudioUrl}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            onProgress(el.currentTime, el.duration || track.durationSec);
          }}
          onEnded={onTrackEnded}
        />
      )}
    </div>
  );
}
