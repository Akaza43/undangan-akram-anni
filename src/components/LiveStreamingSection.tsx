import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Play, Video } from 'lucide-react';
import { useWeddingSettings } from '../context/WeddingDataContext';
import { useInView } from '../lib/useInView';
import { FloralBorder } from './SceneryAssets';

const DEFAULT_YOUTUBE_ID = 'n5cILsoc1v4';
const DEFAULT_YOUTUBE_WATCH = `https://www.youtube.com/watch?v=${DEFAULT_YOUTUBE_ID}`;

const PLAYER_MOUNT_DELAY_MS = 600;

const revealEase = [0.16, 1, 0.3, 1] as const;

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  getPlayerState?: () => number;
  destroy?: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    config: {
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeAPI(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }

  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT);
  }

  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === 'function') {
        previousReady();
      }
      if (window.YT) {
        resolve(window.YT);
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        script.remove();
        ytApiPromise = null;
        reject(new Error('YouTube API gagal dimuat'));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

function extractYoutubeVideoId(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{6,15}$/.test(vParam)) {
        return vParam;
      }
      const segments = parsed.pathname.split('/').filter(Boolean);
      if (
        segments.length >= 2 &&
        (segments[0] === 'embed' || segments[0] === 'live' || segments[0] === 'shorts')
      ) {
        const id = segments[1];
        return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

function resolveYoutubeTarget(rawUrl: string | undefined): {
  videoId: string;
  watchUrl: string;
} {
  const videoId = extractYoutubeVideoId(rawUrl);
  if (videoId) {
    return {
      videoId,
      watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
    };
  }

  const trimmed = rawUrl?.trim() ?? '';
  const isGenericYoutubeRoot =
    !trimmed || /^https?:\/\/(www\.|m\.)?youtube\.com\/?$/i.test(trimmed);

  return {
    videoId: DEFAULT_YOUTUBE_ID,
    watchUrl: isGenericYoutubeRoot ? DEFAULT_YOUTUBE_WATCH : trimmed,
  };
}

function buildCleanEmbedUrl(videoId: string): string {
  const originParam =
    typeof window !== 'undefined' && window.location.origin
      ? `&origin=${encodeURIComponent(window.location.origin)}`
      : '';

  return (
    `https://www.youtube.com/embed/${videoId}` +
    `?autoplay=1&mute=1&controls=0&rel=0&modestbranding=1&playsinline=1` +
    `&loop=1&playlist=${videoId}&iv_load_policy=3&disablekb=1&enablejsapi=1${originParam}`
  );
}

export function LiveStreamingSection() {
  const settings = useWeddingSettings();
  const { videoId, watchUrl } = resolveYoutubeTarget(settings.liveStreaming.streamUrl);
  const embedUrl = buildCleanEmbedUrl(videoId);

  const iframeId = useId();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const isPlayingRef = useRef(true);
  const [isPlaying, setIsPlaying] = useState(true);

  // Pemutar YouTube (berat) baru dipasang saat seksi mendekat, dan dijeda saat di luar layar
  const sectionRef = useRef<HTMLElement | null>(null);
  const isNear = useInView(sectionRef, '60% 0px');
  const isInView = useInView(sectionRef);
  const isInViewRef = useRef(false);
  const pausedByGuestRef = useRef(false);
  const [isPlayerMounted, setIsPlayerMounted] = useState(false);

  useEffect(() => {
    if (!isNear || isPlayerMounted) return;
    // Tamu yang hanya menggulir lewat tidak perlu mengunduh pemutar YouTube
    const timer = window.setTimeout(() => setIsPlayerMounted(true), PLAYER_MOUNT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [isNear, isPlayerMounted]);

  const syncPlayingState = useCallback((playing: boolean) => {
    isPlayingRef.current = playing;
    setIsPlaying(playing);
  }, []);

  // Hubungkan YouTube IFrame Player API ke iframe agar autoplay mute & toggle pause/play mulus
  useEffect(() => {
    if (!isPlayerMounted) return;
    let active = true;

    loadYouTubeIframeAPI()
      .then((YT) => {
        if (!active || !iframeRef.current) return;

        playerRef.current = new YT.Player(iframeRef.current, {
          events: {
            onReady: (event) => {
              if (!active) return;
              event.target.mute();
              if (isInViewRef.current && !pausedByGuestRef.current) {
                event.target.playVideo();
                syncPlayingState(true);
              } else {
                event.target.pauseVideo();
              }
            },
            onStateChange: (event) => {
              if (!active) return;
              const playingCode = YT.PlayerState?.PLAYING ?? 1;
              const pausedCode = YT.PlayerState?.PAUSED ?? 2;
              const endedCode = YT.PlayerState?.ENDED ?? 0;

              if (event.data === playingCode) {
                syncPlayingState(true);
              } else if (event.data === pausedCode) {
                syncPlayingState(false);
              } else if (event.data === endedCode) {
                event.target.playVideo();
              }
            },
          },
        });
      })
      .catch(() => {
        // Fallback postMessage tetap aktif di handleTogglePlay
      });

    return () => {
      active = false;
      try {
        playerRef.current?.destroy?.();
      } catch {
        // Abaikan jika iframe sudah dilepas
      }
      playerRef.current = null;
    };
  }, [videoId, isPlayerMounted, syncPlayingState]);

  const sendPostMessageCommand = useCallback((func: 'playVideo' | 'pauseVideo' | 'mute') => {
    const targetWindow = iframeRef.current?.contentWindow;
    if (!targetWindow) return;
    targetWindow.postMessage(
      JSON.stringify({ event: 'command', func, args: '' }),
      'https://www.youtube.com'
    );
  }, []);

  const setPlayback = useCallback(
    (shouldPlay: boolean) => {
      const player = playerRef.current;
      if (shouldPlay) {
        if (player && typeof player.playVideo === 'function') {
          player.mute();
          player.playVideo();
        } else {
          sendPostMessageCommand('mute');
          sendPostMessageCommand('playVideo');
        }
      } else if (player && typeof player.pauseVideo === 'function') {
        player.pauseVideo();
      } else {
        sendPostMessageCommand('pauseVideo');
      }
      syncPlayingState(shouldPlay);
    },
    [sendPostMessageCommand, syncPlayingState]
  );

  const handleTogglePlay = () => {
    const shouldPlay = !isPlayingRef.current;
    pausedByGuestRef.current = !shouldPlay;
    setPlayback(shouldPlay);
  };

  useEffect(() => {
    isInViewRef.current = isInView;
    // Sebelum pemutar siap, keadaan awal sudah diatur oleh onReady
    if (pausedByGuestRef.current || typeof playerRef.current?.playVideo !== 'function') return;
    setPlayback(isInView);
  }, [isInView, setPlayback]);

  return (
    <section
      ref={sectionRef}
      aria-label="Live Streaming"
      className="relative w-full max-w-none min-w-0 bg-white text-[var(--theme-text-dark)] pt-14 pb-0 flex flex-col items-center text-center overflow-x-clip"
    >
      {/* Judul bersih satu lapis: tulisan sambung "Live Streaming" warna tema rata tengah */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.65, ease: revealEase }}
        className="w-full px-6 mb-6 flex items-center justify-center"
      >
        <h2 className="font-script text-[3rem] sm:text-[3.4rem] font-normal leading-tight text-[var(--theme-primary)] text-center whitespace-nowrap">
          Live Streaming
        </h2>
      </motion.div>

      {/* Pemutar video 16:9 bersih tanpa logo/tombol YouTube (overscan di dalam overflow-hidden + klik tengah toggle pause/play) */}
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, delay: 0.08, ease: revealEase }}
        className="w-[92%] mx-auto aspect-video relative overflow-hidden bg-black shadow-lg border border-[var(--theme-primary)]/20"
      >
        {isPlayerMounted && (
          <iframe
            key={videoId}
            id={iframeId}
            ref={iframeRef}
            src={embedUrl}
            title="Live Streaming Pernikahan Akram & Anni Mujahida"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-[116%] h-[132%] -left-[8%] -top-[16%] absolute border-0 block pointer-events-none"
          />
        )}

        {/* Lapisan klik transparan di atas video untuk toggle Pause / Play */}
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isPlaying ? 'Jeda video live streaming' : 'Putar video live streaming'}
          className="absolute inset-0 z-10 cursor-pointer flex items-center justify-center bg-transparent focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white/80"
        >
          <span
            aria-hidden="true"
            className={`w-12 h-12 rounded-full bg-black/50 text-white border border-white/25 shadow-[0_6px_20px_rgba(0,0,0,0.35)] flex items-center justify-center transition-all duration-200 ${
              isPlaying
                ? 'opacity-0 scale-90 pointer-events-none'
                : 'opacity-100 scale-100'
            }`}
          >
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </span>
        </button>
      </motion.div>

      {/* Kalimat keterangan rapi + tombol persegi tajam marun (#68131d) JOIN LIVE */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.65, delay: 0.14, ease: revealEase }}
        className="w-full px-6 flex flex-col items-center"
      >
        <p className="font-serif-body text-[14.5px] sm:text-[15px] leading-[1.68] text-[var(--theme-text-body)] mt-6 max-w-none md:max-w-[360px]">
          {settings.liveStreaming.description}
        </p>

        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center justify-center gap-2.5 min-h-[44px] px-7 py-2.5 rounded-[2px] [background-image:var(--theme-gradient)] hover:brightness-110 active:scale-[0.98] text-white font-display text-[12.5px] font-semibold tracking-[0.2em] uppercase border border-[var(--theme-accent-bright)]/65 transition-all duration-200 shadow-[0_8px_20px_rgba(var(--theme-shadow-rgb),0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)]"
        >
          <Video className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">JOIN LIVE</span>
        </a>
      </motion.div>

      {/* Hamparan bunga-bawah-marun PENUH 100% lebar layar (edge-to-edge) sebagai pembatas mewah ke Galeri */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.7, delay: 0.12, ease: revealEase }}
        className="w-full mt-8 sm:mt-10 flex items-end justify-center pointer-events-none select-none"
        aria-hidden="true"
      >
        <FloralBorder />
      </motion.div>
    </section>
  );
}
