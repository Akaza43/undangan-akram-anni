/**
 * Instant-Response Streaming HTMLAudioElement Wedding Music Engine
 * Track: "Abi Rafdi - Mula Macenning" (/assets/musik-pengantin.aac)
 *
 * Key architecture:
 * - Preloads audio buffer on page mount (`preload="auto"`) so playback starts INSTANTLY
 *   with zero buffering delay the moment "Buka Gerbang" is tapped.
 * - Leading silence has been trimmed at the asset level; `start()` ramps smoothly
 *   from 0.45 -> 0.85 in 0.1s (zero multi-second silent fade).
 * - Seamless loop near track end + 0.25s anti-pop micro-fade on pause/resume.
 */

type PlayStateListener = (playing: boolean) => void;

const AUDIO_SRC = '/assets/musik-pengantin.aac';
const TARGET_VOLUME = 0.85;
const INSTANT_START_FADE_MS = 100;
const LOOP_TRIGGER_REMAINING_SEC = 2.5;
const LOOP_FADE_IN_MS = 1200;
const TOGGLE_MICRO_FADE_MS = 250;

type EaseCurve = 'cubic-in' | 'linear';

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

class BugisStreamingAudioPlayer {
  private audio: HTMLAudioElement | null = null;
  private isPlaying = false;
  private isLoopTransitioning = false;
  private currentVolume = TARGET_VOLUME;
  private fadeRafId: number | null = null;
  private listeners = new Set<PlayStateListener>();

  subscribe(listener: PlayStateListener): () => void {
    this.listeners.add(listener);
    listener(this.isPlaying);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  /**
   * Warm-buffers the beginning of the .aac stream before the guest taps "Buka Gerbang"
   * so audio fires with zero lag on the first click.
   */
  preload(): void {
    if (typeof window === 'undefined') return;
    const el = this.ensureAudio();
    if (el.readyState === 0) {
      try {
        el.load();
      } catch {
        // Ignore preload restrictions
      }
    }
  }

  private notify(): void {
    this.listeners.forEach((cb) => {
      try {
        cb(this.isPlaying);
      } catch {
        // Ignore subscriber exceptions
      }
    });
  }

  private cancelActiveFade(): void {
    if (this.fadeRafId !== null) {
      cancelAnimationFrame(this.fadeRafId);
      this.fadeRafId = null;
    }
  }

  private applyVolume(value: number): void {
    const safe = clampVolume(value);
    this.currentVolume = safe;
    if (!this.audio) return;
    try {
      this.audio.volume = safe;
    } catch {
      // iOS Safari exposes read-only volume; keep playback running safely
    }
  }

  private animateVolume(
    from: number,
    to: number,
    durationMs: number,
    curve: EaseCurve,
    onComplete?: () => void
  ): void {
    this.cancelActiveFade();

    const startVal = clampVolume(from);
    const endVal = clampVolume(to);
    const safeDuration = Math.max(16, durationMs);
    const startTime = performance.now();

    this.applyVolume(startVal);

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / safeDuration);
      const eased = curve === 'cubic-in' ? progress * progress * progress : progress;
      const nextVol = startVal + (endVal - startVal) * eased;

      this.applyVolume(nextVol);

      if (progress < 1) {
        this.fadeRafId = requestAnimationFrame(step);
      } else {
        this.fadeRafId = null;
        this.applyVolume(endVal);
        onComplete?.();
      }
    };

    this.fadeRafId = requestAnimationFrame(step);
  }

  private ensureAudio(): HTMLAudioElement {
    if (this.audio) return this.audio;

    const el = new Audio();
    el.src = AUDIO_SRC;
    // 'metadata' (not 'auto'): the 3 MB song no longer competes with the intro video for
    // bandwidth while the cover is showing; it streams instantly once the guest taps open.
    el.preload = 'metadata';
    el.loop = false;
    el.crossOrigin = 'anonymous';
    el.setAttribute('playsinline', 'true');

    el.addEventListener('timeupdate', this.handleTimeUpdate);
    el.addEventListener('ended', this.handleEnded);
    el.addEventListener('error', this.handleError);

    this.audio = el;
    this.applyVolume(TARGET_VOLUME);
    return el;
  }

  private handleTimeUpdate = (): void => {
    const el = this.audio;
    if (!el || !this.isPlaying || this.isLoopTransitioning) return;

    const duration = el.duration;
    if (!Number.isFinite(duration) || duration <= LOOP_TRIGGER_REMAINING_SEC + 1) return;

    const remaining = duration - el.currentTime;
    if (remaining <= LOOP_TRIGGER_REMAINING_SEC) {
      this.isLoopTransitioning = true;
      const fadeOutMs = Math.max(300, Math.min(2200, (remaining - 0.15) * 1000));

      this.animateVolume(this.currentVolume, 0, fadeOutMs, 'linear', () => {
        if (!this.isPlaying || !this.audio) {
          this.isLoopTransitioning = false;
          return;
        }
        try {
          this.audio.currentTime = 0;
        } catch {
          // Ignore seek errors on unbuffered streams
        }
        const playPromise = this.audio.play();
        const beginLoopFadeIn = () => {
          this.isLoopTransitioning = false;
          if (!this.isPlaying) return;
          this.animateVolume(0, TARGET_VOLUME, LOOP_FADE_IN_MS, 'linear');
        };
        if (playPromise !== undefined) {
          playPromise.then(beginLoopFadeIn).catch(() => {
            this.isLoopTransitioning = false;
          });
        } else {
          beginLoopFadeIn();
        }
      });
    }
  };

  private handleEnded = (): void => {
    const el = this.audio;
    if (!el || !this.isPlaying) return;
    if (this.isLoopTransitioning) return;

    this.isLoopTransitioning = true;
    try {
      el.currentTime = 0;
    } catch {
      // Ignore seek error
    }
    this.applyVolume(TARGET_VOLUME);
    const playPromise = el.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          this.isLoopTransitioning = false;
        })
        .catch(() => {
          this.isLoopTransitioning = false;
          this.isPlaying = false;
          this.notify();
        });
    } else {
      this.isLoopTransitioning = false;
    }
  };

  private handleError = (): void => {
    this.cancelActiveFade();
    this.isLoopTransitioning = false;
    this.isPlaying = false;
    this.notify();
  };

  /**
   * Starts playback IMMEDIATELY at audible volume inside the tap gesture.
   * No sluggish multi-second silent fade-in.
   */
  async start(fadeInSec = INSTANT_START_FADE_MS / 1000): Promise<boolean> {
    if (typeof window === 'undefined') return false;

    const el = this.ensureAudio();
    this.isLoopTransitioning = false;
    this.cancelActiveFade();

    if (this.isPlaying && !el.paused) {
      this.applyVolume(TARGET_VOLUME);
      return true;
    }

    const durationMs = Math.max(40, Math.min(350, Math.round(fadeInSec * 1000)));
    // Start immediately audible (0.5 -> 0.85 in ~0.1s) so music hits on the very first tap
    const startFrom = 0.5;
    this.applyVolume(startFrom);

    try {
      await el.play();
      this.isPlaying = true;
      this.notify();
      this.animateVolume(startFrom, TARGET_VOLUME, durationMs, 'linear');
      return true;
    } catch {
      this.isPlaying = false;
      this.notify();
      return false;
    }
  }

  /**
   * Smoothly fades volume down to 0 over 0.25s and pauses the audio stream.
   */
  pause(): void {
    const el = this.audio;
    this.isLoopTransitioning = false;

    if (!this.isPlaying && (!el || el.paused)) {
      this.cancelActiveFade();
      return;
    }

    this.isPlaying = false;
    this.notify();

    if (!el || el.paused) {
      this.cancelActiveFade();
      this.applyVolume(0);
      return;
    }

    this.animateVolume(this.currentVolume, 0, TOGGLE_MICRO_FADE_MS, 'linear', () => {
      if (!this.isPlaying && this.audio) {
        this.audio.pause();
      }
    });
  }

  /**
   * Toggles music playback cleanly.
   */
  async toggle(): Promise<boolean> {
    if (this.isPlaying) {
      this.pause();
      return false;
    }
    return this.start(TOGGLE_MICRO_FADE_MS / 1000);
  }

  destroy(): void {
    this.cancelActiveFade();
    this.isPlaying = false;
    this.isLoopTransitioning = false;
    if (this.audio) {
      this.audio.removeEventListener('timeupdate', this.handleTimeUpdate);
      this.audio.removeEventListener('ended', this.handleEnded);
      this.audio.removeEventListener('error', this.handleError);
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
      this.audio = null;
    }
    this.notify();
  }
}

export const bugisInstrument = new BugisStreamingAudioPlayer();
