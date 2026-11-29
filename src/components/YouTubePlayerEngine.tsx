import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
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
            onError?: (event: { data: number }) => void;
          };
        },
      ) => YTPlayerInstance;
      PlayerState?: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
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
  mute: () => void;
  unMute: () => void;
  isMuted?: () => boolean;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState?: () => number;
  getIframe?: () => HTMLIFrameElement;
  destroy: () => void;
}

export interface YouTubePlayerHandle {
  playNow: () => void;
  pauseNow: () => void;
  seekNow: (seconds: number) => void;
}

interface YouTubePlayerEngineProps {
  track: TrackItem | undefined;
  themeName: string;
  accentColor?: string;
  bufferingLabel?: string;
  isPlaying: boolean;
  volume: number; // 0..100
  seekTargetSec: number | null;
  onSeekConsumed: () => void;
  onProgress: (currentSec: number, durationSec: number) => void;
  onTrackEnded: () => void;
  onPrevTrack: () => void;
  onPlaybackReadyChange: (ready: boolean) => void;
  onPlayingStateSync: (playing: boolean) => void;
  onBufferingChange?: (buffering: boolean) => void;
}

let ytApiPromise: Promise<void> | null = null;
let cachedSilentWavUrl: string | null = null;

/**
 * Generates a valid 16-second silent PCM WAV Blob URL in memory.
 * Playing this on a top-level <audio loop> element anchors OS Media Session
 * & audio focus on Android Chrome / Brave / iOS Safari so playback stays alive
 * when switching tabs or locking the screen without frequent loop boundary ticks.
 */
function getSilentKeepAliveWavUrl(): string {
  if (cachedSilentWavUrl) return cachedSilentWavUrl;
  const sampleRate = 8000;
  const numSamples = sampleRate * 16;
  const buffer = new ArrayBuffer(44 + numSamples);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true); // byte rate (8-bit mono)
  view.setUint16(32, 1, true); // block align
  view.setUint16(34, 8, true); // 8-bit unsigned PCM
  writeStr(36, 'data');
  view.setUint32(40, numSamples, true);

  // 8-bit unsigned PCM silence is 128
  const bytes = new Uint8Array(buffer, 44);
  bytes.fill(128);

  const blob = new Blob([buffer], { type: 'audio/wav' });
  cachedSilentWavUrl = URL.createObjectURL(blob);
  return cachedSilentWavUrl;
}

function ensureYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => finish();
      document.head.appendChild(tag);
    }

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      try {
        prevCallback?.();
      } catch {
        // ignore
      }
      finish();
    };

    const poll = window.setInterval(() => {
      if (window.YT?.Player) {
        window.clearInterval(poll);
        finish();
      }
    }, 150);

    window.setTimeout(() => {
      window.clearInterval(poll);
      finish();
    }, 6000);
  });

  return ytApiPromise;
}

function configureYouTubeIframeAttributes(player: YTPlayerInstance | null) {
  try {
    const iframe = player?.getIframe?.();
    if (!iframe) return;
    iframe.removeAttribute('allowfullscreen');
    iframe.setAttribute(
      'allow',
      'autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write',
    );
    iframe.setAttribute('playsinline', '1');
    iframe.setAttribute('tabindex', '-1');
    iframe.setAttribute('title', 'Soniclet audio stream');
  } catch {
    // ignore
  }
}

export const YouTubePlayerEngine = forwardRef<YouTubePlayerHandle, YouTubePlayerEngineProps>(
  function YouTubePlayerEngine(
    {
      track,
      themeName,
      accentColor = '#F59E0B',
      bufferingLabel = 'Buffering audio…',
      isPlaying,
      volume,
      seekTargetSec,
      onSeekConsumed,
      onProgress,
      onTrackEnded,
      onPrevTrack,
      onPlaybackReadyChange,
      onPlayingStateSync,
      onBufferingChange,
    },
    ref,
  ) {
    const mountHostRef = useRef<HTMLDivElement | null>(null);
    const directAudioRef = useRef<HTMLAudioElement | null>(null);
    const keepAliveAudioRef = useRef<HTMLAudioElement | null>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const ytReadyRef = useRef(false);
    const loadedVideoIdRef = useRef<string | null>(null);
    const userPausedRef = useRef(!isPlaying);
    const pendingAutoplayUnlockRef = useRef(false);
    const bgRecoveryAttemptsRef = useRef(0);
    const consecutiveErrorsRef = useRef(0);
    const lastKnownTimeRef = useRef(0);
    const bufferingSinceRef = useRef<number | null>(null);
    const bufferingUiTimerRef = useRef<number | null>(null);
    const lastRecoveryAtRef = useRef(0);
    const wasOfflineRef = useRef(false);
    const [isBuffering, setIsBuffering] = useState(false);
    const isBufferingRef = useRef(false);

    const trackRef = useRef(track);
    trackRef.current = track;
    const isPlayingRef = useRef(isPlaying);
    isPlayingRef.current = isPlaying;
    const volumeRef = useRef(volume);
    volumeRef.current = volume;
    const onEndedRef = useRef(onTrackEnded);
    onEndedRef.current = onTrackEnded;
    const onPrevRef = useRef(onPrevTrack);
    onPrevRef.current = onPrevTrack;
    const onProgressRef = useRef(onProgress);
    onProgressRef.current = onProgress;
    const onPlayingSyncRef = useRef(onPlayingStateSync);
    onPlayingSyncRef.current = onPlayingStateSync;
    const onBufferingChangeRef = useRef(onBufferingChange);
    onBufferingChangeRef.current = onBufferingChange;

    const commitBufferingState = (next: boolean) => {
      if (isBufferingRef.current === next) return;
      isBufferingRef.current = next;
      setIsBuffering(next);
      onBufferingChangeRef.current?.(next);
    };

    const updateBuffering = (next: boolean) => {
      if (next) {
        if (bufferingSinceRef.current === null) {
          bufferingSinceRef.current = Date.now();
        }
        if (isBufferingRef.current || bufferingUiTimerRef.current !== null) {
          return;
        }
        // Debounce transient micro-buffers (< 1.25s) so healthy Wi-Fi/4G streams never flash buffering popups
        bufferingUiTimerRef.current = window.setTimeout(() => {
          bufferingUiTimerRef.current = null;
          if (bufferingSinceRef.current !== null && isPlayingRef.current && !userPausedRef.current) {
            commitBufferingState(true);
          }
        }, 1250);
      } else {
        bufferingSinceRef.current = null;
        if (bufferingUiTimerRef.current !== null) {
          window.clearTimeout(bufferingUiTimerRef.current);
          bufferingUiTimerRef.current = null;
        }
        commitBufferingState(false);
      }
    };

    const hasDirectAudio = Boolean(track?.directAudioUrl);
    const activeVideoId = track?.videoId ?? '';

    const startKeepAliveAudio = () => {
      const el = keepAliveAudioRef.current;
      if (!el) return;
      try {
        if (!el.src) {
          el.src = getSilentKeepAliveWavUrl();
        }
        if (!el.paused) return;
        el.volume = 0.01;
        el.muted = false;
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {});
        }
      } catch {
        // ignore
      }
    };

    const stopKeepAliveAudio = () => {
      const el = keepAliveAudioRef.current;
      if (!el) return;
      try {
        el.pause();
      } catch {
        // ignore
      }
    };

    const applyVolumeAndUnmute = (player: YTPlayerInstance | null, vol: number) => {
      if (!player) return;
      const clamped = Math.max(0, Math.min(100, Math.round(vol)));
      try {
        if (clamped <= 0) {
          player.mute();
          player.setVolume(0);
        } else {
          player.unMute();
          player.setVolume(clamped);
        }
      } catch {
        // ignore
      }
    };

    const startPlaybackSynchronously = () => {
      userPausedRef.current = false;
      pendingAutoplayUnlockRef.current = false;
      bgRecoveryAttemptsRef.current = 0;
      startKeepAliveAudio();

      if (trackRef.current?.directAudioUrl && directAudioRef.current) {
        const audio = directAudioRef.current;
        audio.muted = volumeRef.current <= 0;
        audio.volume = Math.max(0, Math.min(1, volumeRef.current / 100));
        if (audio.error && lastKnownTimeRef.current > 0) {
          const resumeAt = lastKnownTimeRef.current;
          audio.load();
          audio.currentTime = resumeAt;
        }
        void audio.play().catch(() => {});
        return;
      }

      if (!ytReadyRef.current || !playerRef.current) return;
      const vid = trackRef.current?.videoId;
      applyVolumeAndUnmute(playerRef.current, volumeRef.current);
      try {
        if (vid && loadedVideoIdRef.current !== vid) {
          loadedVideoIdRef.current = vid;
          lastKnownTimeRef.current = 0;
          updateBuffering(true);
          playerRef.current.loadVideoById(vid);
        } else {
          const state = playerRef.current.getPlayerState?.();
          const PLAYING = window.YT?.PlayerState?.PLAYING ?? 1;
          const BUFFERING = window.YT?.PlayerState?.BUFFERING ?? 3;
          // If already playing or actively buffering, never seek or reload — let YouTube stream smoothly
          if (state === PLAYING || state === BUFFERING) {
            return;
          }
          updateBuffering(true);
          if ((state === -1 || state === 5) && lastKnownTimeRef.current > 1) {
            try {
              playerRef.current.seekTo(lastKnownTimeRef.current, true);
            } catch {
              // ignore
            }
          }
          playerRef.current.playVideo();
        }
      } catch {
        // ignore
      }
    };

    const recoverPlaybackFromNetworkOrStall = (allowUnstartedSeek = false) => {
      if (!isPlayingRef.current || userPausedRef.current || pendingAutoplayUnlockRef.current) {
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return;
      }

      lastRecoveryAtRef.current = Date.now();
      startKeepAliveAudio();

      if (trackRef.current?.directAudioUrl && directAudioRef.current) {
        const audio = directAudioRef.current;
        audio.muted = volumeRef.current <= 0;
        audio.volume = Math.max(0, Math.min(1, volumeRef.current / 100));
        if (audio.paused || audio.ended || audio.error || audio.readyState < 3) {
          if (audio.error) {
            const resumeAt = lastKnownTimeRef.current;
            audio.load();
            if (resumeAt > 0) {
              try {
                audio.currentTime = resumeAt;
              } catch {
                // ignore
              }
            }
          }
          void audio.play().catch(() => {});
        }
        return;
      }

      if (!ytReadyRef.current || !playerRef.current) return;
      try {
        const player = playerRef.current;
        const state = player.getPlayerState?.();
        const PLAYING = window.YT?.PlayerState?.PLAYING ?? 1;
        const BUFFERING = window.YT?.PlayerState?.BUFFERING ?? 3;
        // CRITICAL: Never interrupt or call seekTo when YouTube is already PLAYING or BUFFERING.
        // Calling seekTo while PLAYING/BUFFERING flushes YouTube's internal media buffer and causes a 1-second stutter loop.
        if (state === PLAYING || state === BUFFERING) return;

        applyVolumeAndUnmute(player, volumeRef.current);
        const resumeSec = Math.max(0, lastKnownTimeRef.current);

        if (allowUnstartedSeek && (state === -1 || state === 5) && resumeSec > 1) {
          try {
            player.seekTo(resumeSec, true);
          } catch {
            // ignore
          }
        }
        player.playVideo();
      } catch {
        // ignore
      }
    };

    const pausePlaybackSynchronously = () => {
      userPausedRef.current = true;
      pendingAutoplayUnlockRef.current = false;
      updateBuffering(false);
      stopKeepAliveAudio();

      if (trackRef.current?.directAudioUrl && directAudioRef.current) {
        directAudioRef.current.pause();
        return;
      }

      if (ytReadyRef.current && playerRef.current) {
        try {
          playerRef.current.pauseVideo();
        } catch {
          // ignore
        }
      }
    };

    useImperativeHandle(ref, () => ({
      playNow: startPlaybackSynchronously,
      pauseNow: pausePlaybackSynchronously,
      seekNow: (seconds: number) => {
        if (trackRef.current?.directAudioUrl && directAudioRef.current) {
          directAudioRef.current.currentTime = seconds;
        } else if (ytReadyRef.current && playerRef.current) {
          try {
            playerRef.current.seekTo(seconds, true);
          } catch {
            // ignore
          }
        }
      },
    }));

    // Initialize YouTube IFrame player once we have a real videoId
    useEffect(() => {
      if (hasDirectAudio || !activeVideoId) return;
      if (playerRef.current) return;

      let cancelled = false;
      let autoplayVerifyTimer: number | null = null;

      async function init() {
        await ensureYouTubeIframeApi();
        if (cancelled || !mountHostRef.current || !window.YT?.Player || playerRef.current) return;

        // Create a fresh child element so destroy() never removes mountHostRef itself
        mountHostRef.current.innerHTML = '';
        const targetEl = document.createElement('div');
        mountHostRef.current.appendChild(targetEl);

        const bootVideoId = trackRef.current?.videoId || activeVideoId;

        try {
          playerRef.current = new window.YT.Player(targetEl, {
            height: '240',
            width: '240',
            host: 'https://www.youtube.com',
            videoId: bootVideoId,
            playerVars: {
              autoplay: isPlayingRef.current ? 1 : 0,
              controls: 0,
              disablekb: 1,
              enablejsapi: 1,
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
                loadedVideoIdRef.current = bootVideoId;
                configureYouTubeIframeAttributes(e.target);
                onPlaybackReadyChange(true);
                applyVolumeAndUnmute(e.target, volumeRef.current);

                const latestVid = trackRef.current?.videoId;
                if (latestVid && latestVid !== bootVideoId) {
                  loadedVideoIdRef.current = latestVid;
                  if (isPlayingRef.current) {
                    updateBuffering(true);
                    e.target.loadVideoById(latestVid);
                    applyVolumeAndUnmute(e.target, volumeRef.current);
                    startKeepAliveAudio();
                  } else {
                    e.target.cueVideoById(latestVid);
                  }
                } else if (isPlayingRef.current) {
                  updateBuffering(true);
                  e.target.playVideo();
                  applyVolumeAndUnmute(e.target, volumeRef.current);
                  startKeepAliveAudio();
                }

                // Verify whether browser autoplay policy actually allowed playback to start.
                // If blocked before first user gesture, queue instant unlock on first tap/key
                // and keep the play button truthful instead of pretending to play silently.
                if (isPlayingRef.current) {
                  autoplayVerifyTimer = window.setTimeout(() => {
                    if (cancelled || !isPlayingRef.current || userPausedRef.current) return;
                    const state = e.target.getPlayerState?.();
                    const PLAYING = window.YT?.PlayerState?.PLAYING ?? 1;
                    const BUFFERING = window.YT?.PlayerState?.BUFFERING ?? 3;
                    if (state !== PLAYING && state !== BUFFERING) {
                      pendingAutoplayUnlockRef.current = true;
                      updateBuffering(false);
                      onPlayingSyncRef.current(false);
                    }
                  }, 1400);
                }
              },
              onStateChange: (e) => {
                if (cancelled) return;
                const PLAYING = window.YT?.PlayerState?.PLAYING ?? 1;
                const PAUSED = window.YT?.PlayerState?.PAUSED ?? 2;
                const BUFFERING = window.YT?.PlayerState?.BUFFERING ?? 3;
                const ENDED = window.YT?.PlayerState?.ENDED ?? 0;

                if (e.data === BUFFERING) {
                  if (isPlayingRef.current && !userPausedRef.current) {
                    updateBuffering(true);
                  }
                } else if (e.data === PLAYING) {
                  consecutiveErrorsRef.current = 0;
                  pendingAutoplayUnlockRef.current = false;
                  bgRecoveryAttemptsRef.current = 0;
                  updateBuffering(false);
                  applyVolumeAndUnmute(e.target, volumeRef.current);
                  startKeepAliveAudio();
                  if (!isPlayingRef.current && !userPausedRef.current) {
                    onPlayingSyncRef.current(true);
                  }
                } else if (e.data === PAUSED) {
                  updateBuffering(false);
                  // If YouTube auto-paused due to backgrounding OR a slow-network buffer underrun while user wants playback active, recover automatically!
                  if (
                    isPlayingRef.current &&
                    !userPausedRef.current &&
                    !pendingAutoplayUnlockRef.current &&
                    bgRecoveryAttemptsRef.current < 4
                  ) {
                    bgRecoveryAttemptsRef.current += 1;
                    window.setTimeout(() => {
                      if (
                        !cancelled &&
                        isPlayingRef.current &&
                        !userPausedRef.current &&
                        (typeof navigator === 'undefined' || navigator.onLine !== false)
                      ) {
                        try {
                          applyVolumeAndUnmute(playerRef.current, volumeRef.current);
                          playerRef.current?.playVideo();
                          startKeepAliveAudio();
                        } catch {
                          // ignore
                        }
                      }
                    }, 260);
                  }
                } else if (e.data === ENDED) {
                  consecutiveErrorsRef.current = 0;
                  lastKnownTimeRef.current = 0;
                  updateBuffering(false);
                  onEndedRef.current();
                }
              },
              onError: () => {
                if (cancelled || !isPlayingRef.current) {
                  updateBuffering(false);
                  return;
                }
                // If user is currently offline, do NOT skip the song; wait for network recovery to resume at lastKnownTimeRef
                if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                  updateBuffering(true);
                  return;
                }
                consecutiveErrorsRef.current += 1;
                // On the very first transient stream error after playing for a bit, try recovering the same track at its current timestamp first
                if (consecutiveErrorsRef.current === 1 && lastKnownTimeRef.current > 2) {
                  updateBuffering(true);
                  window.setTimeout(() => {
                    if (!cancelled && isPlayingRef.current && !userPausedRef.current) {
                      recoverPlaybackFromNetworkOrStall(true);
                    }
                  }, 700);
                  return;
                }
                updateBuffering(false);
                // Guard against infinite skip loops if all videos are embed-blocked
                if (consecutiveErrorsRef.current <= 5) {
                  window.setTimeout(() => {
                    if (!cancelled && isPlayingRef.current) {
                      onEndedRef.current();
                    }
                  }, 900);
                }
              },
            },
          });
          configureYouTubeIframeAttributes(playerRef.current);
        } catch {
          onPlaybackReadyChange(false);
        }
      }

      void init();

      return () => {
        cancelled = true;
        if (autoplayVerifyTimer !== null) window.clearTimeout(autoplayVerifyTimer);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasDirectAudio, Boolean(activeVideoId)]);

    // Cleanup YouTube player only on unmount
    useEffect(() => {
      return () => {
        ytReadyRef.current = false;
        if (bufferingUiTimerRef.current !== null) {
          window.clearTimeout(bufferingUiTimerRef.current);
          bufferingUiTimerRef.current = null;
        }
        stopKeepAliveAudio();
        try {
          playerRef.current?.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      };
    }, []);

    // Unlock autoplay immediately on the user's very first tap / click / keydown if the
    // browser's autoplay policy blocked unmuted audio on initial page load.
    useEffect(() => {
      const handleFirstGesture = (e: Event) => {
        if (!pendingAutoplayUnlockRef.current || userPausedRef.current) return;
        const target = e.target as HTMLElement | null;
        if (target?.closest('[data-testid="player-pill-dock"]')) {
          pendingAutoplayUnlockRef.current = false;
          return;
        }
        pendingAutoplayUnlockRef.current = false;
        onPlayingSyncRef.current(true);
        startPlaybackSynchronously();
      };

      window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
      window.addEventListener('touchstart', handleFirstGesture, { passive: true });
      window.addEventListener('keydown', handleFirstGesture, { passive: true });
      return () => {
        window.removeEventListener('pointerdown', handleFirstGesture);
        window.removeEventListener('touchstart', handleFirstGesture);
        window.removeEventListener('keydown', handleFirstGesture);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Background playback recovery when switching tabs, minimizing browser, or turning screen off
    useEffect(() => {
      const handleVisibilityChange = () => {
        if (!isPlayingRef.current || userPausedRef.current) return;

        if (document.hidden) {
          bgRecoveryAttemptsRef.current = 0;
          startKeepAliveAudio();
          // Nudge YouTube player right after backgrounding in case mobile browser auto-paused it
          window.setTimeout(() => {
            if (!isPlayingRef.current || userPausedRef.current) return;
            const state = playerRef.current?.getPlayerState?.();
            const PLAYING = window.YT?.PlayerState?.PLAYING ?? 1;
            const BUFFERING = window.YT?.PlayerState?.BUFFERING ?? 3;
            if (ytReadyRef.current && playerRef.current && state !== PLAYING && state !== BUFFERING) {
              try {
                applyVolumeAndUnmute(playerRef.current, volumeRef.current);
                playerRef.current.playVideo();
              } catch {
                // ignore
              }
            }
          }, 260);
        } else {
          // Returning to foreground: ensure sound & playback remain healthy
          const state = playerRef.current?.getPlayerState?.();
          const PLAYING = window.YT?.PlayerState?.PLAYING ?? 1;
          const BUFFERING = window.YT?.PlayerState?.BUFFERING ?? 3;
          if (ytReadyRef.current && playerRef.current && state !== PLAYING && state !== BUFFERING) {
            try {
              applyVolumeAndUnmute(playerRef.current, volumeRef.current);
              playerRef.current.playVideo();
              startKeepAliveAudio();
            } catch {
              // ignore
            }
          }
        }
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);
      return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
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

      if (!activeVideoId || !ytReadyRef.current || !playerRef.current) return;
      if (loadedVideoIdRef.current === activeVideoId) return;

      loadedVideoIdRef.current = activeVideoId;
      lastKnownTimeRef.current = 0;
      try {
        if (isPlaying) {
          updateBuffering(true);
          applyVolumeAndUnmute(playerRef.current, volumeRef.current);
          playerRef.current.loadVideoById(activeVideoId);
          startKeepAliveAudio();
        } else {
          updateBuffering(false);
          playerRef.current.cueVideoById(activeVideoId);
        }
      } catch {
        // ignore
      }
    }, [activeVideoId, hasDirectAudio, isPlaying]);

    // Automatic playback recovery strictly when transitioning from offline back to online
    useEffect(() => {
      let followUpTimer: number | null = null;

      const handleOffline = () => {
        wasOfflineRef.current = true;
      };

      const handleOnline = () => {
        const cameFromOffline = wasOfflineRef.current;
        wasOfflineRef.current = false;
        if (!isPlayingRef.current || userPausedRef.current) return;
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

        recoverPlaybackFromNetworkOrStall(cameFromOffline);
        if (followUpTimer !== null) window.clearTimeout(followUpTimer);
        followUpTimer = window.setTimeout(() => {
          if (isPlayingRef.current && !userPausedRef.current) {
            recoverPlaybackFromNetworkOrStall(false);
          }
        }, 1200);
      };

      window.addEventListener('offline', handleOffline);
      window.addEventListener('online', handleOnline);

      return () => {
        window.removeEventListener('offline', handleOffline);
        window.removeEventListener('online', handleOnline);
        if (followUpTimer !== null) window.clearTimeout(followUpTimer);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Sync play/pause for YouTube or direct audio
    useEffect(() => {
      userPausedRef.current = !isPlaying;
      if (!isPlaying) {
        updateBuffering(false);
      }

      if (hasDirectAudio) {
        const audio = directAudioRef.current;
        if (!audio) return;
        if (isPlaying) {
          startKeepAliveAudio();
          audio.muted = volumeRef.current <= 0;
          audio.volume = Math.max(0, Math.min(1, volumeRef.current / 100));
          void audio.play().catch(() => {});
        } else {
          stopKeepAliveAudio();
          audio.pause();
        }
        return;
      }

      if (!ytReadyRef.current || !playerRef.current) return;
      try {
        if (isPlaying) {
          const state = playerRef.current.getPlayerState?.();
          const PLAYING = window.YT?.PlayerState?.PLAYING ?? 1;
          const BUFFERING = window.YT?.PlayerState?.BUFFERING ?? 3;
          applyVolumeAndUnmute(playerRef.current, volumeRef.current);
          startKeepAliveAudio();
          if (state !== PLAYING && state !== BUFFERING) {
            updateBuffering(true);
            playerRef.current.playVideo();
          }
        } else {
          playerRef.current.pauseVideo();
          stopKeepAliveAudio();
        }
      } catch {
        // ignore
      }
    }, [isPlaying, hasDirectAudio]);

    // Sync volume + mute/unmute
    useEffect(() => {
      if (directAudioRef.current) {
        directAudioRef.current.muted = volume <= 0;
        directAudioRef.current.volume = Math.max(0, Math.min(1, volume / 100));
      }
      if (ytReadyRef.current && playerRef.current) {
        applyVolumeAndUnmute(playerRef.current, volume);
      }
    }, [volume]);

    // Sync explicit user seek
    useEffect(() => {
      if (seekTargetSec === null) return;
      if (hasDirectAudio && directAudioRef.current) {
        directAudioRef.current.currentTime = seekTargetSec;
      } else if (ytReadyRef.current && playerRef.current) {
        try {
          playerRef.current.seekTo(seekTargetSec, true);
        } catch {
          // ignore
        }
      }
      onSeekConsumed();
    }, [seekTargetSec, hasDirectAudio, onSeekConsumed]);

    // Register OS Lock-Screen & Notification Shade controls via Media Session API
    useEffect(() => {
      if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
      const ms = navigator.mediaSession;

      if (track && typeof MediaMetadata !== 'undefined') {
        const thumb =
          track.thumbnail ||
          (track.videoId ? `https://i.ytimg.com/vi/${track.videoId}/hqdefault.jpg` : '');
        const artwork: MediaImage[] = thumb
          ? [
              { src: thumb, sizes: '480x360', type: 'image/jpeg' },
              ...(track.videoId
                ? [
                    {
                      src: `https://i.ytimg.com/vi/${track.videoId}/sddefault.jpg`,
                      sizes: '640x480',
                      type: 'image/jpeg',
                    },
                  ]
                : []),
            ]
          : [];

        try {
          ms.metadata = new MediaMetadata({
            title: track.title,
            artist: track.artist || 'Soniclet Radio',
            album: `${themeName} · Soniclet by Kexora`,
            artwork,
          });
        } catch {
          // ignore
        }
      }

      try {
        ms.playbackState = isPlaying ? 'playing' : 'paused';
      } catch {
        // ignore
      }
    }, [track, themeName, isPlaying]);

    useEffect(() => {
      if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
      const ms = navigator.mediaSession;

      const safeSetHandler = (
        action: MediaSessionAction,
        handler: MediaSessionActionHandler | null,
      ) => {
        try {
          ms.setActionHandler(action, handler);
        } catch {
          // Unsupported action on this browser
        }
      };

      safeSetHandler('play', () => {
        onPlayingSyncRef.current(true);
        startPlaybackSynchronously();
      });
      safeSetHandler('pause', () => {
        onPlayingSyncRef.current(false);
        pausePlaybackSynchronously();
      });
      safeSetHandler('nexttrack', () => {
        onEndedRef.current();
      });
      safeSetHandler('previoustrack', () => {
        onPrevRef.current();
      });
      safeSetHandler('seekto', (details) => {
        if (typeof details.seekTime !== 'number') return;
        if (trackRef.current?.directAudioUrl && directAudioRef.current) {
          directAudioRef.current.currentTime = details.seekTime;
        } else if (ytReadyRef.current && playerRef.current) {
          try {
            playerRef.current.seekTo(details.seekTime, true);
          } catch {
            // ignore
          }
        }
      });

      return () => {
        safeSetHandler('play', null);
        safeSetHandler('pause', null);
        safeSetHandler('nexttrack', null);
        safeSetHandler('previoustrack', null);
        safeSetHandler('seekto', null);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Poll REAL YouTube playback progress + automatic pause/cued recovery on slow networks
    useEffect(() => {
      if (hasDirectAudio || !isPlaying) return;

      const timer = window.setInterval(() => {
        if (!ytReadyRef.current || !playerRef.current) return;
        try {
          const state = playerRef.current.getPlayerState?.();
          const PLAYING = window.YT?.PlayerState?.PLAYING ?? 1;
          const PAUSED = window.YT?.PlayerState?.PAUSED ?? 2;
          const BUFFERING = window.YT?.PlayerState?.BUFFERING ?? 3;
          const CUED = window.YT?.PlayerState?.CUED ?? 5;
          const now = Date.now();
          const isOnline = typeof navigator === 'undefined' || navigator.onLine !== false;

          if (state === BUFFERING) {
            updateBuffering(true);
            return;
          }

          if (state !== PLAYING) {
            // If stream dropped into PAUSED, CUED, or UNSTARTED (-1) due to a slow network hiccup while user expects playback
            if (
              isOnline &&
              isPlayingRef.current &&
              !userPausedRef.current &&
              !pendingAutoplayUnlockRef.current &&
              (state === PAUSED || state === CUED || state === -1) &&
              now - lastRecoveryAtRef.current > 2400
            ) {
              recoverPlaybackFromNetworkOrStall(state === -1 || state === CUED);
            }
            return;
          }

          updateBuffering(false);

          const current = playerRef.current.getCurrentTime();
          const duration = playerRef.current.getDuration();
          if (Number.isFinite(current) && current > 0) {
            lastKnownTimeRef.current = current;
          }
          if (Number.isFinite(current) && Number.isFinite(duration) && duration > 0) {
            onProgressRef.current(current, duration);
          }
        } catch {
          // ignore
        }
      }, 500);

      return () => window.clearInterval(timer);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasDirectAudio, isPlaying]);

    return (
      <>
        <div
          className="fixed -left-[9999px] top-0 w-[240px] h-[240px] opacity-[0.001] pointer-events-none overflow-hidden"
          aria-hidden="true"
        >
          <div ref={mountHostRef} className="w-[240px] h-[240px]" />
          <audio ref={keepAliveAudioRef} loop playsInline preload="none" />
          {hasDirectAudio && track?.directAudioUrl && (
            <audio
              ref={directAudioRef}
              src={track.directAudioUrl}
              playsInline
              onWaiting={() => {
                if (isPlayingRef.current) updateBuffering(true);
              }}
              onStalled={() => {
                if (isPlayingRef.current && !userPausedRef.current) {
                  updateBuffering(true);
                  window.setTimeout(() => {
                    recoverPlaybackFromNetworkOrStall(false);
                  }, 1200);
                }
              }}
              onCanPlay={() => {
                updateBuffering(false);
                if (isPlayingRef.current && !userPausedRef.current && directAudioRef.current?.paused) {
                  void directAudioRef.current.play().catch(() => {});
                }
              }}
              onPlaying={() => updateBuffering(false)}
              onPause={() => {
                updateBuffering(false);
                if (
                  isPlayingRef.current &&
                  !userPausedRef.current &&
                  !directAudioRef.current?.ended &&
                  (typeof navigator === 'undefined' || navigator.onLine !== false)
                ) {
                  window.setTimeout(() => {
                    recoverPlaybackFromNetworkOrStall(false);
                  }, 350);
                }
              }}
              onError={() => {
                if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                  updateBuffering(true);
                } else {
                  updateBuffering(false);
                }
              }}
              onTimeUpdate={(e) => {
                const el = e.currentTarget;
                if (Number.isFinite(el.currentTime) && el.currentTime > 0) {
                  lastKnownTimeRef.current = el.currentTime;
                }
                onProgress(el.currentTime, el.duration || track.durationSec);
              }}
              onEnded={() => {
                lastKnownTimeRef.current = 0;
                updateBuffering(false);
                onTrackEnded();
              }}
            />
          )}
        </div>

        {/* Buffering Animation Overlay — compact glass capsule positioned cleanly above the 2 action buttons */}
        <AnimatePresence>
          {isBuffering && isPlaying && track && (
            <motion.div
              key="yt-buffering-indicator"
              role="status"
              aria-live="polite"
              data-testid="player-buffering-indicator"
              initial={{ opacity: 0, y: 10, scale: 0.92, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: 6, scale: 0.94, filter: 'blur(6px)' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="fixed bottom-[7.45rem] sm:bottom-[9.25rem] left-1/2 -translate-x-1/2 z-30 pointer-events-none"
            >
              <div
                className="apple-glass-pill inline-flex items-center gap-2 h-[30px] sm:h-[32px] px-3 sm:px-3.5 rounded-full border shadow-xl"
                style={{
                  borderColor: `${accentColor}80`,
                  boxShadow:
                    '0 12px 28px rgba(0, 0, 0, 0.44), inset 0 1px 1px rgba(255, 255, 255, 0.36)',
                }}
              >
                {/* Animated equalizer / buffering wave bars */}
                <span className="inline-flex items-end gap-[2.5px] h-3" aria-hidden="true">
                  {[0, 1, 2, 3].map((idx) => (
                    <span
                      key={idx}
                      className="w-[2.5px] rounded-full origin-bottom"
                      style={{
                        height: '100%',
                        backgroundColor: accentColor,
                        animation: `eq-bar 0.72s ease-in-out ${idx * 0.13}s infinite`,
                      }}
                    />
                  ))}
                </span>
                <span className="text-[10.5px] sm:text-[11.5px] font-medium tracking-wide text-white/95 whitespace-nowrap leading-normal">
                  {bufferingLabel}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </>
    );
  },
);
