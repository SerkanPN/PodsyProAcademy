'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  CheckCircle2,
  Circle,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface WatermarkInfo {
  email: string;
  shortId: string;
}

type ResolvedVideoSource =
  | { type: 'youtube'; youtubeId: string; watermark: WatermarkInfo | null }
  | { type: 'stream'; streamUrl: string; watermark: WatermarkInfo | null };

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  setPlaybackRate: (rate: number) => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      host?: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (ev: { target: YTPlayerInstance }) => void;
        onStateChange?: (ev: { data: number; target: YTPlayerInstance }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser only'));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube API failed to initialize'));
      }
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        ytApiPromise = null;
        reject(new Error('Failed to load YouTube IFrame API'));
      };
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
}

const WATERMARK_ZONES = [
  'top-[12%] left-[8%]',
  'top-[18%] right-[8%]',
  'top-[48%] left-[12%]',
  'top-[42%] right-[12%]',
  'bottom-[22%] left-[10%]',
  'bottom-[24%] right-[10%]',
] as const;

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2] as const;

function formatTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
  const secs = Math.floor(totalSeconds);
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

function ProtectedYouTubePlayer({
  youtubeId,
  watermark,
}: {
  youtubeId: string;
  watermark: WatermarkInfo | null;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);

  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rateIndex, setRateIndex] = useState(1); // 1x
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoneIdx, setZoneIdx] = useState(0);
  const [loadError, setLoadError] = useState(false);

  // Rotate student watermark position every 12 seconds
  useEffect(() => {
    if (!watermark) return;
    const id = window.setInterval(() => {
      setZoneIdx((prev) => (prev + 1) % WATERMARK_ZONES.length);
    }, 12000);
    return () => window.clearInterval(id);
  }, [watermark]);

  // Track fullscreen changes on our protected wrapper (so shield & watermark remain active in fullscreen)
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Initialize YouTube IFrame Player with privacy-enhanced host & disabled native controls
  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setLoadError(false);

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !mountRef.current) return;
        // Clear any stale child node
        mountRef.current.innerHTML = '';
        const targetEl = document.createElement('div');
        mountRef.current.appendChild(targetEl);

        playerRef.current = new YT.Player(targetEl, {
          videoId: youtubeId,
          host: 'https://www.youtube-nocookie.com',
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 0,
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
            onReady: (ev) => {
              if (cancelled) return;
              setReady(true);
              setDuration(ev.target.getDuration() || 0);
              setVolume(ev.target.getVolume() ?? 100);
              setMuted(ev.target.isMuted());
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              const state = ev.data;
              setPlaying(state === 1);
              setBuffering(state === 3);
              const d = ev.target.getDuration();
              if (d > 0) setDuration(d);
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });

    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy();
      } catch {
        // Ignore teardown errors
      }
      playerRef.current = null;
    };
  }, [youtubeId]);

  // Poll playback progress while playing
  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => {
      const p = playerRef.current;
      if (!p) return;
      try {
        const cur = p.getCurrentTime();
        const dur = p.getDuration();
        if (Number.isFinite(cur)) setCurrentTime(cur);
        if (Number.isFinite(dur) && dur > 0) setDuration(dur);
      } catch {
        // Player might be unmounting
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [ready]);

  const togglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p || !ready) return;
    if (playing) {
      p.pauseVideo();
    } else {
      p.playVideo();
    }
  }, [playing, ready]);

  const seekBy = useCallback(
    (delta: number) => {
      const p = playerRef.current;
      if (!p || !ready) return;
      const next = Math.max(0, Math.min(duration || 0, (p.getCurrentTime() || 0) + delta));
      p.seekTo(next, true);
      setCurrentTime(next);
    },
    [duration, ready]
  );

  const handleScrub = (nextSec: number) => {
    const p = playerRef.current;
    if (!p || !ready) return;
    p.seekTo(nextSec, true);
    setCurrentTime(nextSec);
  };

  const toggleMute = () => {
    const p = playerRef.current;
    if (!p || !ready) return;
    if (muted) {
      p.unMute();
      setMuted(false);
    } else {
      p.mute();
      setMuted(true);
    }
  };

  const handleVolumeChange = (val: number) => {
    const p = playerRef.current;
    if (!p || !ready) return;
    setVolume(val);
    p.setVolume(val);
    if (val === 0) {
      p.mute();
      setMuted(true);
    } else if (muted) {
      p.unMute();
      setMuted(false);
    }
  };

  const cycleRate = () => {
    const p = playerRef.current;
    if (!p || !ready) return;
    const nextIdx = (rateIndex + 1) % PLAYBACK_RATES.length;
    setRateIndex(nextIdx);
    p.setPlaybackRate(PLAYBACK_RATES[nextIdx]);
  };

  const toggleFullscreen = async () => {
    const el = wrapperRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen denied by browser policy
    }
  };

  if (loadError) {
    return (
      <div className="flex aspect-video items-center justify-center bg-slate-950 p-6 text-center text-xs text-slate-400">
        Video player could not be initialized. Please refresh the page.
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      onContextMenu={(e) => e.preventDefault()}
      className="group relative aspect-video w-full select-none overflow-hidden bg-black"
    >
      {/* YouTube IFrame scaled slightly off-edge when paused/playing to hide residual YouTube chrome */}
      <div
        ref={mountRef}
        className="pointer-events-none absolute inset-0 h-full w-full [&>iframe]:h-full [&>iframe]:w-full"
      />

      {/* Full-frame transparent click shield: blocks right-click, YouTube logo click, title click & Share */}
      <button
        type="button"
        aria-label={playing ? 'Pause video' : 'Play video'}
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        onContextMenu={(e) => e.preventDefault()}
        className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center bg-transparent focus:outline-none"
      >
        {!ready || buffering ? (
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-sm">
            <Loader2 className="h-6 w-6 animate-spin text-[#F1641E]" />
          </span>
        ) : !playing ? (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F1641E]/95 text-white shadow-[0_12px_32px_rgba(241,100,30,0.45)] transition-transform duration-150 group-hover:scale-105">
            <Play className="ml-1 h-7 w-7 fill-current" />
          </span>
        ) : null}
      </button>

      {/* Moving semi-transparent student identity watermark (persists in fullscreen) */}
      {watermark && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute z-20 rounded bg-black/35 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide text-white/40 transition-all duration-700 ${WATERMARK_ZONES[zoneIdx]}`}
        >
          {watermark.email}
          {watermark.shortId ? ` · #${watermark.shortId}` : ''}
        </div>
      )}

      {/* Custom Podsy Pro Control Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.preventDefault()}
        className={`absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-3 pt-8 pb-3 transition-opacity duration-200 sm:px-4 ${
          playing ? 'opacity-0 group-hover:opacity-100 focus-within:opacity-100' : 'opacity-100'
        }`}
      >
        {/* Scrub Bar */}
        <input
          type="range"
          min={0}
          max={Math.max(1, Math.floor(duration))}
          step={1}
          value={Math.min(Math.floor(currentTime), Math.max(1, Math.floor(duration)))}
          onChange={(e) => handleScrub(Number(e.target.value))}
          aria-label="Seek video"
          className="mb-2.5 h-1.5 w-full cursor-pointer accent-[#F1641E]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-white">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={togglePlay}
              disabled={!ready}
              aria-label={playing ? 'Pause' : 'Play'}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white transition hover:bg-[#F1641E] disabled:opacity-40"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => seekBy(-10)}
              disabled={!ready}
              title="-10s"
              aria-label="Rewind 10 seconds"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-200 transition hover:bg-white/15 hover:text-white disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => seekBy(10)}
              disabled={!ready}
              title="+10s"
              aria-label="Forward 10 seconds"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-200 transition hover:bg-white/15 hover:text-white disabled:opacity-40"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>

            <span className="ml-1 font-mono text-[11px] tabular-nums text-neutral-300">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={toggleMute}
              disabled={!ready}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-200 transition hover:bg-white/15 hover:text-white disabled:opacity-40"
            >
              {muted || volume === 0 ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>

            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              aria-label="Volume"
              className="hidden h-1 w-16 cursor-pointer accent-[#F1641E] sm:block"
            />

            <button
              type="button"
              onClick={cycleRate}
              disabled={!ready}
              title="Playback speed"
              className="rounded-lg bg-white/10 px-2 py-1 font-mono text-[11px] font-bold text-white transition hover:bg-white/20 disabled:opacity-40"
            >
              {PLAYBACK_RATES[rateIndex]}x
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-200 transition hover:bg-white/15 hover:text-white"
            >
              {isFullscreen ? (
                <Minimize className="h-4 w-4" />
              ) : (
                <Maximize className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProtectedStreamVideo({
  streamUrl,
  watermark,
}: {
  streamUrl: string;
  watermark: WatermarkInfo | null;
}) {
  const [zoneIdx, setZoneIdx] = useState(0);

  useEffect(() => {
    if (!watermark) return;
    const id = window.setInterval(() => {
      setZoneIdx((prev) => (prev + 1) % WATERMARK_ZONES.length);
    }, 12000);
    return () => window.clearInterval(id);
  }, [watermark]);

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="relative aspect-video w-full select-none overflow-hidden bg-black"
    >
      <video
        controls
        controlsList="nodownload"
        disablePictureInPicture
        preload="metadata"
        onContextMenu={(e) => e.preventDefault()}
        className="h-full w-full"
        src={streamUrl}
      />
      {watermark && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute z-20 rounded bg-black/35 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide text-white/40 transition-all duration-700 ${WATERMARK_ZONES[zoneIdx]}`}
        >
          {watermark.email}
          {watermark.shortId ? ` · #${watermark.shortId}` : ''}
        </div>
      )}
    </div>
  );
}

export function LessonPlayerClient({
  lessonId,
  userId,
  hasVideo,
  initialCompleted,
}: {
  lessonId: string;
  userId: string | null;
  hasVideo: boolean;
  initialCompleted: boolean;
}) {
  const [completed, setCompleted] = useState(initialCompleted);
  const [saving, setSaving] = useState(false);
  const [source, setSource] = useState<ResolvedVideoSource | null>(null);
  const [loadingSource, setLoadingSource] = useState(hasVideo);
  const [sourceError, setSourceError] = useState<string | null>(null);

  useEffect(() => {
    setCompleted(initialCompleted);
  }, [initialCompleted, lessonId]);

  useEffect(() => {
    if (!hasVideo) {
      setSource(null);
      setLoadingSource(false);
      setSourceError(null);
      return;
    }

    let cancelled = false;
    setLoadingSource(true);
    setSourceError(null);

    fetch(`/api/video/${lessonId}/source`, { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data?.ok) {
          throw new Error(data?.error || 'Unable to load lesson video.');
        }
        if (cancelled) return;
        if (data.type === 'youtube' && data.youtubeId) {
          setSource({
            type: 'youtube',
            youtubeId: String(data.youtubeId),
            watermark: data.watermark || null,
          });
        } else if (data.type === 'stream' && data.streamUrl) {
          setSource({
            type: 'stream',
            streamUrl: String(data.streamUrl),
            watermark: data.watermark || null,
          });
        } else {
          throw new Error('Video source not configured.');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSourceError(err instanceof Error ? err.message : 'Unable to load video.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSource(false);
      });

    return () => {
      cancelled = true;
    };
  }, [lessonId, hasVideo]);

  async function toggleComplete() {
    if (!userId) return;
    setSaving(true);
    const next = !completed;
    const supabase = createClient();
    const { error } = await supabase.from('lesson_progress').upsert({
      user_id: userId,
      lesson_id: lessonId,
      is_completed: next,
    });
    if (!error) setCompleted(next);
    setSaving(false);
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-sm dark:border-slate-800">
        {!hasVideo ? (
          <div className="flex aspect-video items-center justify-center p-6 text-center text-sm text-slate-400">
            Video URL has not been attached to this lesson yet. Set it in admin.podsy.pro/academy.
          </div>
        ) : loadingSource ? (
          <div className="flex aspect-video items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-[#F1641E]" />
            <span>Loading protected lesson stream...</span>
          </div>
        ) : sourceError || !source ? (
          <div className="flex aspect-video items-center justify-center p-6 text-center text-xs text-rose-300">
            {sourceError || 'Video source unavailable.'}
          </div>
        ) : source.type === 'youtube' ? (
          <ProtectedYouTubePlayer
            youtubeId={source.youtubeId}
            watermark={source.watermark}
          />
        ) : (
          <ProtectedStreamVideo
            streamUrl={source.streamUrl}
            watermark={source.watermark}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {source?.watermark ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            <ShieldCheck className="h-3.5 w-3.5 text-[#F1641E]" />
            <span>Licensed to {source.watermark.email}</span>
          </span>
        ) : (
          <span />
        )}

        {userId && (
          <button
            type="button"
            onClick={toggleComplete}
            disabled={saving}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              completed
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
            }`}
          >
            {completed ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Circle className="h-4 w-4" />
            )}
            {completed ? 'Completed' : 'Mark as Complete'}
          </button>
        )}
      </div>
    </div>
  );
}
