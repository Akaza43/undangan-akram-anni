import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ChevronDown, FastForward } from 'lucide-react';
import { PUBLIC_MEDIA_ASSETS, type WeddingData } from '../data/weddingData';
import { BlurredMediaBackdrop, SOFT_EDGE_MASK } from './BlurredMediaBackdrop';
import { LuxuryReveal } from './LuxuryReveal';

export interface StabilizedVideoCanvasHandle {
  playFromStart: () => void;
}

interface StabilizedVideoCanvasProps {
  config: WeddingData;
  isGateOpen: boolean;
  onScrollUnlock: () => void;
  onScrollDownClick: () => void;
}

function parseCoupleLockupNames(config: WeddingData): { first: string; second: string } {
  const parts = config.coupleShort
    .split(/&|dan/i)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    return { first: parts[0], second: parts[1] };
  }

  return {
    first: config.groom.calligraphyName || 'Akram',
    second: config.bride.calligraphyName || 'Anni',
  };
}

function formatHeroDateBadge(rawDisplay: string): string {
  const trimmed = rawDisplay.trim();
  if (!trimmed) return '19 April 2027';
  const commaIdx = trimmed.indexOf(',');
  if (commaIdx !== -1) {
    const afterComma = trimmed.slice(commaIdx + 1).trim();
    if (afterComma) return afterComma;
  }
  return trimmed;
}

/**
 * Very slow connections (2G / "Data Saver" on) cannot stream the intro video smoothly,
 * so those guests go straight to the still Saoraja image + name reveal instead of
 * waiting on a frozen video.
 */
function isVerySlowNetwork(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  if (!conn) return false;
  return Boolean(conn.saveData) || conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g';
}

const DEFAULT_INTRO_POSTER = '/intro-poster.webp';

function TypewriterCaret() {
  return (
    <span
      aria-hidden="true"
      className="inline-block w-[2.5px] h-[0.95em] ml-[3px] align-middle bg-[var(--theme-accent-2)] shadow-[0_0_8px_rgba(0,0,0,0.9)] animate-pulse"
    />
  );
}

export const StabilizedVideoCanvas = forwardRef<
  StabilizedVideoCanvasHandle,
  StabilizedVideoCanvasProps
>(function StabilizedVideoCanvas({ config, isGateOpen, onScrollUnlock, onScrollDownClick }, ref) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fallbackImageRef = useRef<HTMLImageElement | null>(null);

  const configuredIntroSrc =
    config.weddingMedia?.introVideoUrl?.trim() || PUBLIC_MEDIA_ASSETS.introVideo.primary;
  const configuredBgSrc =
    config.sectionBgPhoto?.trim() || PUBLIC_MEDIA_ASSETS.bgSaoraja.primary;

  const [videoSrc, setVideoSrc] = useState<string>(configuredIntroSrc);
  const [skipVideoForSlowNetwork] = useState<boolean>(() => isVerySlowNetwork());
  const [videoFallbackFailed, setVideoFallbackFailed] = useState(skipVideoForSlowNetwork);
  const [saorajaSrc, setSaorajaSrc] = useState<string>(configuredBgSrc);

  // Two clean boolean states (never updated per-frame; flip once near end of video.duration)
  const [showSkipButton, setShowSkipButton] = useState(false);
  const [isRevealActive, setIsRevealActive] = useState(false);

  const isGateOpenRef = useRef(isGateOpen);
  const isEndedOrSkippedRef = useRef(skipVideoForSlowNetwork);
  const unlockedRef = useRef(false);
  const pendingPlayRef = useRef(false);
  const skipVisibleRef = useRef(false);
  const revealActiveRef = useRef(false);

  useEffect(() => {
    setVideoSrc(configuredIntroSrc);
    setVideoFallbackFailed(skipVideoForSlowNetwork);
  }, [configuredIntroSrc, skipVideoForSlowNetwork]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || videoFallbackFailed) return;
    if (video.readyState === 0) {
      try {
        video.load();
      } catch {
        // Ignore preload restrictions
      }
    }
  }, [videoFallbackFailed, videoSrc]);

  useEffect(() => {
    setSaorajaSrc(configuredBgSrc);
  }, [configuredBgSrc]);

  const coupleNames = useMemo(() => parseCoupleLockupNames(config), [config]);
  const heroDateLabel = useMemo(
    () => formatHeroDateBadge(config.weddingDateDisplay),
    [config.weddingDateDisplay]
  );

  // One-shot sequential typewriter state for the Pelaminan Hero Reveal lockup
  const heroTopText = config.coverTopLabel || 'THE WEDDING OF';
  const heroFirstName = coupleNames.first;
  const heroAmpersand = '&';
  const heroSecondName = coupleNames.second;
  const totalTypeChars =
    heroTopText.length +
    heroFirstName.length +
    heroAmpersand.length +
    heroSecondName.length +
    heroDateLabel.length;

  const [typedChars, setTypedChars] = useState(0);
  const [isTypingDone, setIsTypingDone] = useState(false);
  const typewriterStartedRef = useRef(false);
  const typewriterTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isRevealActive || typewriterStartedRef.current) return;
    typewriterStartedRef.current = true;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || totalTypeChars <= 0) {
      setTypedChars(totalTypeChars);
      setIsTypingDone(true);
      return;
    }

    let count = 0;
    typewriterTimerRef.current = window.setInterval(() => {
      count += 1;
      if (count >= totalTypeChars) {
        if (typewriterTimerRef.current !== null) {
          window.clearInterval(typewriterTimerRef.current);
          typewriterTimerRef.current = null;
        }
        setTypedChars(totalTypeChars);
        setIsTypingDone(true);
      } else {
        setTypedChars(count);
      }
    }, 52);
  }, [isRevealActive, totalTypeChars]);

  useEffect(() => {
    if (typewriterStartedRef.current && isTypingDone) {
      setTypedChars(totalTypeChars);
    }
  }, [isTypingDone, totalTypeChars]);

  useEffect(() => {
    return () => {
      if (typewriterTimerRef.current !== null) {
        window.clearInterval(typewriterTimerRef.current);
        typewriterTimerRef.current = null;
      }
    };
  }, []);

  // Slice sequential progress across the 5 lines cleanly
  const topLen = heroTopText.length;
  const firstLen = heroFirstName.length;
  const ampLen = heroAmpersand.length;
  const secondLen = heroSecondName.length;
  const dateLen = heroDateLabel.length;

  const topVisibleCount = Math.min(topLen, typedChars);
  const afterTop = Math.max(0, typedChars - topLen);
  const firstVisibleCount = Math.min(firstLen, afterTop);
  const afterFirst = Math.max(0, afterTop - firstLen);
  const ampVisibleCount = Math.min(ampLen, afterFirst);
  const afterAmp = Math.max(0, afterFirst - ampLen);
  const secondVisibleCount = Math.min(secondLen, afterAmp);
  const afterSecond = Math.max(0, afterAmp - secondLen);
  const dateVisibleCount = Math.min(dateLen, afterSecond);

  const activeCaretLine: 1 | 2 | 3 | 4 | 5 | null =
    !isRevealActive || isTypingDone
      ? null
      : typedChars < topLen
        ? 1
        : afterTop < firstLen
          ? 2
          : afterFirst < ampLen
            ? 3
            : afterAmp < secondLen
              ? 4
              : 5;

  const unlockScrollOnce = useCallback(() => {
    if (!unlockedRef.current) {
      unlockedRef.current = true;
      onScrollUnlock();
    }
  }, [onScrollUnlock]);

  const setSkipState = useCallback((visible: boolean) => {
    if (skipVisibleRef.current !== visible) {
      skipVisibleRef.current = visible;
      setShowSkipButton(visible);
    }
  }, []);

  const setRevealState = useCallback((visible: boolean) => {
    if (revealActiveRef.current !== visible) {
      revealActiveRef.current = visible;
      setIsRevealActive(visible);
    }
  }, []);

  useEffect(() => {
    isGateOpenRef.current = isGateOpen;
    if (isGateOpen && !isEndedOrSkippedRef.current) {
      setSkipState(true);
    }
  }, [isGateOpen, setSkipState]);

  const syncPlaybackProgress = useCallback(() => {
    const video = videoRef.current;
    if (!video || !isGateOpenRef.current || isEndedOrSkippedRef.current || videoFallbackFailed) {
      return;
    }

    const dur = video.duration;
    if (!Number.isFinite(dur) || dur <= 0) {
      setSkipState(true);
      return;
    }

    const t = video.currentTime || 0;

    // Hide Skip button ~1.8s before natural video.duration
    const hideSkipAt = Math.max(0, dur - 1.8);
    if (t >= hideSkipAt) {
      setSkipState(false);
    }

    // Fade in Couple Name Reveal smoothly at Math.max(0, video.duration - 1.5)
    const revealAt = Math.max(0, dur - 1.5);
    if (t >= revealAt) {
      setRevealState(true);
    }

    // Unlock scroll just as final frame settles
    if (t >= Math.max(0, dur - 0.15)) {
      unlockScrollOnce();
    }
  }, [setRevealState, setSkipState, unlockScrollOnce, videoFallbackFailed]);

  const handleNaturalEnd = useCallback(() => {
    const video = videoRef.current;
    if (video) {
      video.pause();
    }
    isEndedOrSkippedRef.current = true;
    setSkipState(false);
    setRevealState(true);
    unlockScrollOnce();
  }, [setRevealState, setSkipState, unlockScrollOnce]);

  const handleSkipIntro = useCallback(() => {
    const video = videoRef.current;
    if (video) {
      const dur = video.duration;
      if (Number.isFinite(dur) && dur > 0) {
        try {
          video.currentTime = Math.max(0, dur - 0.1);
        } catch {
          // Ignore seek errors if metadata is still settling
        }
      }
      video.pause();
    }
    isEndedOrSkippedRef.current = true;
    setSkipState(false);
    setRevealState(true);
    unlockScrollOnce();
  }, [setRevealState, setSkipState, unlockScrollOnce]);

  const attemptVideoPlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || videoFallbackFailed) {
      // No playable video (slow network or file error): show the name reveal right away.
      isEndedOrSkippedRef.current = true;
      setSkipState(false);
      setRevealState(true);
      unlockScrollOnce();
      return;
    }

    isEndedOrSkippedRef.current = false;
    setSkipState(true);
    setRevealState(false);

    if (video.currentTime > 0.08) {
      try {
        video.currentTime = 0;
      } catch {
        // Ignore if metadata has not initialized yet
      }
    }

    try {
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            pendingPlayRef.current = false;
          })
          .catch(() => {
            pendingPlayRef.current = true;
          });
      }
    } catch {
      pendingPlayRef.current = true;
    }
  }, [setRevealState, setSkipState, unlockScrollOnce, videoFallbackFailed]);

  useImperativeHandle(
    ref,
    () => ({
      playFromStart: () => {
        attemptVideoPlay();
      },
    }),
    [attemptVideoPlay]
  );

  const handleVideoCanPlay = useCallback(() => {
    if (pendingPlayRef.current && isGateOpenRef.current && !isEndedOrSkippedRef.current) {
      const video = videoRef.current;
      if (video && video.paused) {
        pendingPlayRef.current = false;
        try {
          const playPromise = video.play();
          if (playPromise !== undefined) {
            playPromise.catch(() => {
              // Graceful fallback if browser blocks autoplay
            });
          }
        } catch {
          // Graceful fallback if mobile WebView blocks autoplay synchronously
        }
      }
    }
  }, []);

  const handleVideoError = useCallback(() => {
    if (
      videoSrc !== PUBLIC_MEDIA_ASSETS.introVideo.primary &&
      videoSrc !== PUBLIC_MEDIA_ASSETS.introVideo.fallback
    ) {
      setVideoSrc(PUBLIC_MEDIA_ASSETS.introVideo.primary);
      return;
    }
    if (videoSrc !== PUBLIC_MEDIA_ASSETS.introVideo.fallback) {
      setVideoSrc(PUBLIC_MEDIA_ASSETS.introVideo.fallback);
      return;
    }
    setVideoFallbackFailed(true);
    isEndedOrSkippedRef.current = true;
    setSkipState(false);
    setRevealState(true);
    unlockScrollOnce();
  }, [setRevealState, setSkipState, unlockScrollOnce, videoSrc]);

  return (
    <section
      aria-label="Pembukaan Sinematik Saoraja Bugis"
      className="relative w-full h-[100dvh] overflow-hidden bg-[var(--theme-bg-deep)] flex items-center justify-center select-none"
    >
      {/* Seamless Theme Backdrop / First-Frame Fallback (Zero White Flash) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'var(--theme-bg-gradient)' }}
      />

      {/* Blurred, darkened copy of the same video (or photo) fills the space around it */}
      {!videoFallbackFailed ? (
        <BlurredMediaBackdrop mediaRef={videoRef} sourceKey={videoSrc} dim={0.3} />
      ) : (
        <BlurredMediaBackdrop mediaRef={fallbackImageRef} sourceKey={saorajaSrc} dim={0.3} />
      )}

      {/* ZERO-CROP 9:16 CENTERED NATIVE HD VIDEO STAGE */}
      <div
        className="relative w-full h-auto max-h-[100dvh] aspect-[9/16] overflow-hidden pointer-events-none will-change-transform"
        style={{ maskImage: SOFT_EDGE_MASK, WebkitMaskImage: SOFT_EDGE_MASK }}
      >
        {!videoFallbackFailed ? (
          <video
            ref={videoRef}
            src={videoSrc}
            poster={videoSrc === PUBLIC_MEDIA_ASSETS.introVideo.primary ? DEFAULT_INTRO_POSTER : undefined}
            preload="auto"
            muted
            playsInline
            disablePictureInPicture
            controlsList="nodownload noplaybackrate"
            onCanPlay={handleVideoCanPlay}
            onTimeUpdate={syncPlaybackProgress}
            onEnded={handleNaturalEnd}
            onError={handleVideoError}
            style={{
              transform: 'translate3d(0, 0, 0)',
              backfaceVisibility: 'hidden',
            }}
            className="w-full h-full object-contain block pointer-events-none"
          />
        ) : (
          <img
            ref={fallbackImageRef}
            src={saorajaSrc}
            alt="Pelaminan Adat Bugis Saoraja"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => {
              if (saorajaSrc !== PUBLIC_MEDIA_ASSETS.bgSaoraja.fallback) {
                setSaorajaSrc(PUBLIC_MEDIA_ASSETS.bgSaoraja.fallback);
              }
            }}
            className="w-full h-full object-contain block pointer-events-none"
          />
        )}

        {/* Couple Name Reveal Lockup Over Open Pelaminan — Enlarged, Sharpened, Centered & One-Shot Typewriter */}
        <div
          className={`absolute inset-x-0 top-[29%] sm:top-[30%] z-20 flex flex-col items-center justify-center text-center px-4 pointer-events-none transition-[opacity,transform] duration-700 ${
            isRevealActive ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
          style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
        >
          {/* Ambient Golden Halo Bloom & Floating Sparkles */}
          {isRevealActive && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] h-[260px] rounded-full bugis-halo-breath"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(var(--theme-accent-2-rgb), 0.24) 0%, rgba(var(--theme-accent-1-rgb), 0.1) 45%, transparent 74%)',
                }}
              />
              <span
                style={{ left: '18%', bottom: '20%', animationDelay: '0.1s', backgroundColor: 'var(--theme-accent-2)' }}
                className="absolute w-1.5 h-1.5 rounded-full bugis-ambient-mote opacity-0 shadow-[0_0_8px_rgba(var(--theme-accent-2-rgb),0.8)]"
              />
              <span
                style={{ left: '80%', bottom: '28%', animationDelay: '1.3s', backgroundColor: 'var(--theme-accent-2)' }}
                className="absolute w-1 h-1 rounded-full bugis-ambient-mote opacity-0 shadow-[0_0_8px_rgba(var(--theme-accent-2-rgb),0.8)]"
              />
              <span
                style={{ left: '72%', bottom: '66%', animationDelay: '2.4s', backgroundColor: 'var(--theme-accent-1)' }}
                className="absolute w-1.5 h-1.5 rounded-full bugis-ambient-mote opacity-0 shadow-[0_0_8px_rgba(var(--theme-accent-1-rgb),0.8)]"
              />
            </div>
          )}

          {/* Soft Borderless Theme Radial Glow Scrim */}
          <div
            className="relative mx-auto px-5 py-6 max-w-[390px] w-full pointer-events-none flex flex-col items-center text-center"
            style={{
              background:
                'radial-gradient(ellipse 94% 90% at 50% 50%, rgba(var(--theme-bg-deep-rgb), 0.86) 0%, rgba(var(--theme-bg-mid-rgb), 0.56) 56%, transparent 100%)',
            }}
          >
            {/* Line 1: THE WEDDING OF */}
            <div className="relative w-full flex justify-center">
              <p
                aria-hidden="true"
                className="invisible font-display text-[14px] sm:text-[15.5px] font-bold tracking-[0.26em] uppercase select-none pl-[0.26em]"
              >
                {heroTopText}
              </p>
              <p
                aria-label={heroTopText}
                className="absolute inset-x-0 top-0 font-display text-[14px] sm:text-[15.5px] font-bold tracking-[0.26em] uppercase text-[var(--theme-accent-2)] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] pl-[0.26em] text-center"
              >
                <span>{heroTopText.slice(0, topVisibleCount)}</span>
                {activeCaretLine === 1 && <TypewriterCaret />}
              </p>
            </div>

            {/* Line 2–4: Groom & Bride Script Lockup (Solid crisp accent color so Great Vibes never blurs) */}
            <div className="mt-2 w-full flex flex-col items-center text-center">
              <div className="relative w-full flex justify-center">
                <span
                  aria-hidden="true"
                  className="invisible font-script text-[52px] sm:text-[58px] leading-[1.16] px-2 select-none"
                >
                  {heroFirstName}
                </span>
                <h2 className="absolute inset-x-0 top-0 font-script text-[52px] sm:text-[58px] leading-[1.16] px-2 text-[var(--theme-accent-2)] drop-shadow-[0_3px_12px_rgba(0,0,0,0.96)] text-center">
                  <span>{heroFirstName.slice(0, firstVisibleCount)}</span>
                  {activeCaretLine === 2 && <TypewriterCaret />}
                </h2>
              </div>

              <div className="relative w-full flex justify-center -my-1.5">
                <span
                  aria-hidden="true"
                  className="invisible font-serif italic text-[24px] sm:text-[26px] leading-none select-none"
                >
                  {heroAmpersand}
                </span>
                <span className="absolute inset-x-0 top-0 font-serif italic text-[24px] sm:text-[26px] font-semibold leading-none text-[var(--theme-text-light)] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] text-center">
                  <span>{heroAmpersand.slice(0, ampVisibleCount)}</span>
                  {activeCaretLine === 3 && <TypewriterCaret />}
                </span>
              </div>

              <div className="relative w-full flex justify-center">
                <span
                  aria-hidden="true"
                  className="invisible font-script text-[52px] sm:text-[58px] leading-[1.16] px-2 select-none"
                >
                  {heroSecondName}
                </span>
                <h2 className="absolute inset-x-0 top-0 font-script text-[52px] sm:text-[58px] leading-[1.16] px-2 text-[var(--theme-accent-2)] drop-shadow-[0_3px_12px_rgba(0,0,0,0.96)] text-center">
                  <span>{heroSecondName.slice(0, secondVisibleCount)}</span>
                  {activeCaretLine === 4 && <TypewriterCaret />}
                </h2>
              </div>
            </div>

            {/* Line 5: Date Badge with flanking gold lines */}
            <div className="mt-4 flex items-center justify-center gap-3 w-full">
              <LuxuryReveal variant="gold-line-draw" active={isRevealActive} delayMs={180}>
                <span
                  className="block h-[1.5px] w-8 sm:w-10"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, var(--theme-accent-2) 100%)',
                  }}
                />
              </LuxuryReveal>

              <div className="relative flex justify-center">
                <p
                  aria-hidden="true"
                  className="invisible font-display text-[15px] sm:text-[16.5px] font-bold tracking-[0.2em] uppercase whitespace-nowrap select-none"
                >
                  {heroDateLabel}
                </p>
                <p
                  aria-label={heroDateLabel}
                  className="absolute inset-x-0 top-0 font-display text-[15px] sm:text-[16.5px] font-bold tracking-[0.2em] uppercase text-[var(--theme-text-light)] drop-shadow-[0_2px_8px_rgba(0,0,0,0.96)] whitespace-nowrap text-center"
                >
                  <span>{heroDateLabel.slice(0, dateVisibleCount)}</span>
                  {activeCaretLine === 5 && <TypewriterCaret />}
                </p>
              </div>

              <LuxuryReveal variant="gold-line-draw" active={isRevealActive} delayMs={180}>
                <span
                  className="block h-[1.5px] w-8 sm:w-10"
                  style={{
                    background:
                      'linear-gradient(270deg, transparent 0%, var(--theme-accent-2) 100%)',
                  }}
                />
              </LuxuryReveal>
            </div>
          </div>
        </div>
      </div>

      {/* Top-Right Editable Skip Intro Button */}
      <button
        type="button"
        onClick={handleSkipIntro}
        aria-label={config.heroSkipButtonText || 'Lewati video intro'}
        aria-hidden={!showSkipButton}
        tabIndex={showSkipButton ? 0 : -1}
        style={{
          backgroundColor: 'rgba(var(--theme-bg-deep-rgb), 0.78)',
          borderColor: 'rgba(var(--theme-accent-2-rgb), 0.58)',
        }}
        className={`absolute top-4 right-4 z-30 min-h-[42px] px-4 py-2 rounded-full border text-[var(--theme-text-light)] hover:brightness-110 active:scale-[0.97] transition-[opacity,transform] duration-300 inline-flex items-center gap-1.5 text-[12.5px] font-medium tracking-[0.04em] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-accent-2)] ${
          showSkipButton ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <span>{config.heroSkipButtonText}</span>
        <FastForward className="w-3.5 h-3.5 text-[var(--theme-accent-2)] shrink-0" aria-hidden="true" />
      </button>

      {/* Bottom Floor Scrim + Interactive Editable Scroll Cue */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 h-32 pointer-events-none z-20 transition-opacity duration-500 ${
          isGateOpen ? (isRevealActive ? 'opacity-100' : 'opacity-70') : 'opacity-0'
        }`}
        style={{
          background:
            'linear-gradient(0deg, rgba(var(--theme-bg-deep-rgb), 0.94) 0%, rgba(var(--theme-bg-mid-rgb), 0.52) 54%, transparent 100%)',
        }}
      />

      <div
        className={`absolute inset-x-0 bottom-6 z-30 flex justify-center pointer-events-none transition-opacity duration-500 ${
          isGateOpen ? (isRevealActive ? 'opacity-100' : 'opacity-80') : 'opacity-0'
        }`}
      >
        <button
          type="button"
          onClick={onScrollDownClick}
          tabIndex={isGateOpen ? 0 : -1}
          aria-label="Scroll ke bawah menuju isi undangan"
          className={`min-h-[46px] px-5 py-2 flex flex-col items-center gap-1 text-[var(--theme-text-light)] hover:text-[var(--theme-accent-2)] active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-accent-2)] ${
            isGateOpen ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <span className="font-display text-[13px] sm:text-[14px] font-semibold tracking-[0.22em] uppercase text-[var(--theme-accent-2)] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] whitespace-nowrap">
            {config.heroScrollCueText}
          </span>
          <ChevronDown
            className="w-5 h-5 text-[var(--theme-accent-2)] bugis-chevron-float"
            aria-hidden="true"
          />
        </button>
      </div>
    </section>
  );
});
