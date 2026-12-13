import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useWeddingSettings } from '../context/WeddingDataContext';
import { DEFAULT_MUSIC_SRC } from '../data/weddingData';
import { type IntroHandle, playIntro, prepareIntroContext } from '../lib/introPlayer';

declare global {
  interface Window {
    /** Awal lagu bawaan yang sudah diurai lebih dulu oleh index.html */
    weddingIntro?: Promise<AudioBuffer>;
  }
}

export interface MusicControllerHandle {
  /** Memutar lagu; selesai saat lagu benar-benar berbunyi, atau setelah MAX_SOUND_WAIT_MS. */
  start: () => Promise<void>;
  pause: () => void;
}

const MAX_SOUND_WAIT_MS = 1500;
// Potongan awal lagu hanya 18 detik, jadi titik mulainya harus cukup jauh dari ujungnya
const MAX_INTRO_START_SEC = 8;

function waitUntilAudible(audio: HTMLAudioElement): Promise<void> {
  return new Promise((resolve) => {
    const finish = () => {
      window.clearTimeout(timer);
      audio.removeEventListener('timeupdate', checkProgress);
      audio.removeEventListener('error', finish);
      resolve();
    };
    const from = audio.currentTime;
    const checkProgress = () => {
      if (!audio.paused && audio.currentTime > from) finish();
    };
    const timer = window.setTimeout(finish, MAX_SOUND_WAIT_MS);
    audio.addEventListener('timeupdate', checkProgress);
    audio.addEventListener('error', finish);
  });
}

/**
 * Floating semi-transparent circular music toggle button pinned at top-right.
 * Plays the wedding background track (reads from dynamic settings with default fallback)
 * and unlocks seamlessly on the "Buka Undangan" tap.
 */
export const MusicButton = forwardRef<MusicControllerHandle, { visible?: boolean }>(
  function MusicButton({ visible = true }, ref) {
    const settings = useWeddingSettings();
    const songSrc = settings.music?.src || DEFAULT_MUSIC_SRC;
    const introStartSec =
      typeof settings.music?.introStartSec === 'number'
        ? settings.music.introStartSec
        : 1.4;

    const [isPlaying, setIsPlaying] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const activeSrcRef = useRef<string>(songSrc);
    const introStartRef = useRef<number>(introStartSec);
    const hasAlignedIntroRef = useRef(false);
    const introRef = useRef<IntroHandle | null>(null);

    introStartRef.current = introStartSec;

    const alignToIntroBeat = (audio: HTMLAudioElement) => {
      if (hasAlignedIntroRef.current) return;
      const startSec = introStartRef.current;
      if (startSec <= 0) {
        hasAlignedIntroRef.current = true;
        return;
      }
      if (audio.readyState >= 1 && audio.currentTime < startSec) {
        try {
          audio.currentTime = startSec;
          hasAlignedIntroRef.current = true;
        } catch {
          // Ignore seek errors before media metadata is fully seekable
        }
      }
    };

    const ensureAudio = () => {
      if (!audioRef.current) {
        const audio = new Audio();
        audio.loop = true;
        // Lagu bawaan dibuka oleh potongan awalnya, jadi berkas penuhnya tidak perlu berebut jaringan
        audio.preload = activeSrcRef.current === DEFAULT_MUSIC_SRC ? 'metadata' : 'auto';
        audio.src = activeSrcRef.current;
        audio.volume = 0.85;

        // Lompat ke awal intro hanya saat lagu siap dan belum diputar. Bila tamu lebih cepat
        // mengetuk, lagu mulai dari detik 0: melompat di tengah pemuatan bisa menahannya belasan detik.
        const handleCanPlay = () => {
          if (audio.paused) alignToIntroBeat(audio);
        };

        const handlePlaying = () => {
          hasAlignedIntroRef.current = true;
          setIsPlaying(true);
        };

        const handlePlay = () => setIsPlaying(true);
        const handlePause = () => setIsPlaying(false);

        audio.addEventListener('canplay', handleCanPlay);
        audio.addEventListener('playing', handlePlaying);
        audio.addEventListener('play', handlePlay);
        audio.addEventListener('pause', handlePause);

        audioRef.current = audio;
        if (audio.readyState >= 3) handleCanPlay();
      }
      return audioRef.current;
    };

    const startPlayback = () => {
      const audio = ensureAudio();
      if (!audio.paused) {
        setIsPlaying(true);
        return;
      }

      introRef.current?.resume();

      // Panggil audio.play() secara sinkron di dalam event klik agar lolos kebijakan autoplay iOS & Android
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setIsPlaying(true);
          })
          .catch(() => {
            setIsPlaying(false);
          });
      } else {
        setIsPlaying(!audio.paused);
      }
    };

    const pausePlayback = () => {
      const audio = audioRef.current;
      if (!audio) return;
      introRef.current?.pause();
      audio.pause();
      setIsPlaying(false);
    };

    const toggleMusic = () => {
      const audio = audioRef.current;
      if (audio && !audio.paused) {
        pausePlayback();
      } else {
        startPlayback();
      }
    };

    useImperativeHandle(ref, () => ({
      start: () => {
        const audio = ensureAudio();
        if (
          audio.paused &&
          window.weddingIntro &&
          activeSrcRef.current === DEFAULT_MUSIC_SRC &&
          introStartRef.current <= MAX_INTRO_START_SEC
        ) {
          introRef.current = playIntro(audio, window.weddingIntro, introStartRef.current);
        }
        if (introRef.current) {
          setIsPlaying(true);
          return Promise.race([
            introRef.current.audible,
            new Promise<void>((resolve) => window.setTimeout(resolve, MAX_SOUND_WAIT_MS)),
          ]);
        }
        const audible = waitUntilAudible(audio);
        startPlayback();
        return audible;
      },
      pause: () => {
        pausePlayback();
      },
    }));

    // Pre-warm audio & perbarui lagu otomatis bila admin mengganti musik di Firebase
    useEffect(() => {
      const audio = ensureAudio();
      if (activeSrcRef.current !== songSrc) {
        const wasPlaying = !audio.paused;
        activeSrcRef.current = songSrc;
        hasAlignedIntroRef.current = false;
        introRef.current?.release();
        introRef.current = null;
        audio.preload = 'auto';
        audio.src = songSrc;
        audio.load();
        if (wasPlaying) {
          audio.play().catch(() => setIsPlaying(false));
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [songSrc]);

    useEffect(() => {
      window.weddingIntro
        ?.then(() => {
          if (!introRef.current && activeSrcRef.current === DEFAULT_MUSIC_SRC) prepareIntroContext();
        })
        .catch(() => {});
      return () => {
        introRef.current?.release();
        introRef.current = null;
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.removeAttribute('src');
          audioRef.current.load();
          audioRef.current = null;
        }
      };
    }, []);

    if (!visible) return null;

    return (
      <button
        type="button"
        onClick={toggleMusic}
        aria-label={isPlaying ? 'Jeda musik latar' : 'Putar musik latar'}
        title={isPlaying ? 'Jeda musik' : 'Putar musik'}
        className="fixed top-4 right-4 md:right-[calc(50%-224px)] z-[9999] w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[var(--theme-primary)] shadow-md border border-[var(--theme-primary)]/20 flex items-center justify-center transition-transform duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)] cursor-pointer"
      >
        {isPlaying ? (
          <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
        ) : (
          <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
        )}
      </button>
    );
  }
);
