import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { Mail } from 'lucide-react';
import { ASSET_PATHS, type WeddingData } from '../data/weddingData';
import { BlurredMediaBackdrop, SOFT_EDGE_MASK } from './BlurredMediaBackdrop';
import { SulapaEppaCrest } from './BugisRevealAndOrnaments';
import { LuxuryReveal } from './LuxuryReveal';

interface CoverGateProps {
  config: WeddingData;
  guestName: string;
  isOpen: boolean;
  onOpen: () => void;
}

const COVER_MOTES = [
  { left: '14%', bottom: '18%', delay: '0s', size: 'w-1.5 h-1.5' },
  { left: '28%', bottom: '32%', delay: '1.1s', size: 'w-1 h-1' },
  { left: '72%', bottom: '24%', delay: '0.6s', size: 'w-1.5 h-1.5' },
  { left: '84%', bottom: '42%', delay: '2.2s', size: 'w-1 h-1' },
  { left: '20%', bottom: '68%', delay: '1.7s', size: 'w-1 h-1' },
  { left: '78%', bottom: '72%', delay: '2.9s', size: 'w-1.5 h-1.5' },
];

export function CoverGate({ config, guestName, isOpen, onOpen }: CoverGateProps) {
  const [entered, setEntered] = useState(false);
  const configuredCoverUrl = config.coverPhotoUrl || config.coverPhoto || ASSET_PATHS.fotoCover;
  const [activePhotoUrl, setActivePhotoUrl] = useState<string>(configuredCoverUrl);
  const coverPhotoRef = useRef<HTMLImageElement | null>(null);
  // Width ÷ height of the cover photo, known once it loads. Used to size the photo box
  // exactly to the picture so its edges can fade softly into the blurred backdrop.
  const [coverAspect, setCoverAspect] = useState<number | null>(null);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setEntered(true);
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    setActivePhotoUrl(configuredCoverUrl || ASSET_PATHS.fotoCover);
  }, [configuredCoverUrl]);

  const handlePhotoLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    if (naturalWidth && naturalHeight) setCoverAspect(naturalWidth / naturalHeight);
  };

  const handlePhotoError = () => {
    if (activePhotoUrl !== ASSET_PATHS.fotoCover) {
      setActivePhotoUrl(ASSET_PATHS.fotoCover);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal={!isOpen}
      aria-hidden={isOpen}
      aria-label="Sampul Undangan Pernikahan"
      style={{
        transitionProperty: 'transform, opacity, visibility',
        transitionDuration: '740ms',
        transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className={`fixed inset-0 z-50 flex justify-center will-change-transform ${
        isOpen
          ? '-translate-y-full scale-[1.06] opacity-0 pointer-events-none invisible'
          : 'translate-y-0 scale-100 opacity-100 pointer-events-auto visible'
      }`}
    >
      <div className="relative w-full lg:max-w-[430px] h-[100dvh] overflow-hidden bg-[var(--theme-bg-deep)]">
        {/* Global Theme Ambient Matte Background */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'var(--theme-bg-gradient)',
          }}
        />

        {/* Ceremonial Double-Curtain Parting Panels — smoothly sweep open from edges when dismissed */}
        <div
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(90deg, rgba(var(--theme-bg-deep-rgb), 0.94) 0%, rgba(var(--theme-bg-mid-rgb), 0.88) 92%, rgba(var(--theme-accent-2-rgb), 0.65) 100%)',
            transition: 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1), opacity 640ms ease-out',
          }}
          className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 z-20 ${
            isOpen ? '-translate-x-full opacity-90' : 'translate-x-0 opacity-0'
          }`}
        />
        <div
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(270deg, rgba(var(--theme-bg-deep-rgb), 0.94) 0%, rgba(var(--theme-bg-mid-rgb), 0.88) 92%, rgba(var(--theme-accent-2-rgb), 0.65) 100%)',
            transition: 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1), opacity 640ms ease-out',
          }}
          className={`pointer-events-none absolute inset-y-0 right-0 w-1/2 z-20 ${
            isOpen ? 'translate-x-full opacity-90' : 'translate-x-0 opacity-0'
          }`}
        />

        {/* Subtle Inner Theme Frame Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-2xl border z-10"
          style={{ borderColor: 'rgba(var(--theme-accent-1-rgb), 0.36)' }}
        />

        {/* Blurred, darkened copy of the same photo fills the space above and below it */}
        <BlurredMediaBackdrop mediaRef={coverPhotoRef} sourceKey={activePhotoUrl} dim={0.28} />

        {/* Full Uncropped Swappable Couple Photo — immediately visible with lush Ken Burns settle */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <img
            ref={coverPhotoRef}
            src={activePhotoUrl}
            alt={`Foto Mempelai ${config.coupleShort}`}
            referrerPolicy="no-referrer"
            draggable={false}
            onLoad={handlePhotoLoad}
            onError={handlePhotoError}
            fetchPriority="high"
            style={
              coverAspect
                ? {
                    width: `min(100%, calc(100dvh * ${coverAspect}))`,
                    aspectRatio: `${coverAspect}`,
                    height: 'auto',
                    maskImage: SOFT_EDGE_MASK,
                    WebkitMaskImage: SOFT_EDGE_MASK,
                  }
                : undefined
            }
            className={`${
              coverAspect ? 'block' : 'w-full h-full'
            } object-contain object-center bugis-photo-zoom-settle pointer-events-none select-none`}
          />
        </div>

        {/* Protective Top Dark Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[28%] pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(var(--theme-bg-deep-rgb), 0.7) 0%, rgba(var(--theme-bg-deep-rgb), 0.3) 55%, transparent 100%)',
          }}
        />

        {/* Rich Theme-Driven Bottom Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[46%] pointer-events-none"
          style={{
            background:
              'linear-gradient(0deg, rgba(var(--theme-bg-deep-rgb), 0.96) 0%, rgba(var(--theme-bg-mid-rgb), 0.76) 55%, transparent 100%)',
          }}
        />

        {/* Drifting Ambient Theme-Gold Motes */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {COVER_MOTES.map((mote, idx) => (
            <span
              key={idx}
              style={{
                left: mote.left,
                bottom: mote.bottom,
                animationDelay: mote.delay,
                backgroundColor: 'var(--theme-accent-2)',
                boxShadow: '0 0 10px rgba(var(--theme-accent-2-rgb), 0.8)',
              }}
              className={`absolute rounded-full bugis-ambient-mote opacity-0 ${mote.size}`}
            />
          ))}
        </div>

        {/* Foreground Cover Content — Top & Raised Bottom Anchors */}
        <div className="relative z-10 h-full flex flex-col justify-between items-center text-center">
          {/* Top Title Block */}
          <header className="pt-20 sm:pt-24 px-5 space-y-2 relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 w-[260px] h-[140px] rounded-full bugis-halo-breath"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(var(--theme-accent-1-rgb), 0.22) 0%, transparent 72%)',
              }}
            />

            <LuxuryReveal variant="monogram-bloom" active={entered} delayMs={40} durationMs={860}>
              <SulapaEppaCrest className="mb-1" />
            </LuxuryReveal>

            <LuxuryReveal variant="tracking-expand" active={entered} delayMs={110} durationMs={860}>
              <p className="font-serif text-[24px] sm:text-[28px] tracking-[0.08em] text-[var(--theme-text-light)] drop-shadow-[0_2px_10px_rgba(0,0,0,0.72)]">
                {config.coverSubtitle}
              </p>
            </LuxuryReveal>

            <LuxuryReveal variant="kinetic-blur-rise" active={entered} delayMs={230} durationMs={920}>
              <h1
                className="font-script text-[48px] sm:text-[54px] leading-[1.1] text-[var(--theme-text-light)] drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]"
                style={{ textWrap: 'balance' }}
              >
                {config.coupleShort}
              </h1>
            </LuxuryReveal>
          </header>

          {/* Bottom Block — Raised higher & Enlarged */}
          <div className="w-full pb-24 sm:pb-28 px-6 flex flex-col items-center space-y-5">
            <LuxuryReveal
              variant="velvet-curtain-split"
              active={entered}
              delayMs={340}
              durationMs={900}
              className="w-full"
            >
              <div className="space-y-1.5 max-w-[370px] mx-auto">
                <p className="font-sans text-[15.5px] sm:text-[17px] leading-snug text-[var(--theme-text-muted)] whitespace-pre-line drop-shadow-[0_2px_8px_rgba(0,0,0,0.72)]">
                  {config.coverGreetingPrefix}
                </p>
                <p className="font-serif text-[25px] sm:text-[28px] font-bold leading-snug text-[var(--theme-text-light)] break-words drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] pt-0.5">
                  {guestName}
                </p>
              </div>
            </LuxuryReveal>

            <LuxuryReveal
              variant="card-flip-pop"
              active={entered}
              delayMs={460}
              durationMs={820}
              className="w-full flex flex-col items-center gap-3"
            >
              <button
                type="button"
                onClick={onOpen}
                style={{
                  background: 'var(--theme-cta-gradient)',
                  borderColor: 'var(--theme-accent-2)',
                  boxShadow:
                    '0 14px 34px rgba(0,0,0,0.65), inset 0 1px 1px rgba(var(--theme-accent-2-rgb), 0.35)',
                }}
                className="relative overflow-hidden gold-sheen w-[90%] max-w-[345px] py-[18px] px-7 text-[17px] sm:text-[19px] font-semibold text-[var(--theme-text-light)] rounded-full border-[1.5px] hover:brightness-110 active:scale-[0.98] transition-all duration-200 inline-flex items-center justify-center gap-3 tracking-[0.04em] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-accent-2)]"
              >
                <Mail className="w-[22px] h-[22px] text-[var(--theme-accent-2)] shrink-0" aria-hidden="true" />
                <span>{config.coverOpenButtonText}</span>
              </button>

              {config.coverDisclaimer && (
                <p className="font-serif italic text-[13px] sm:text-[13.5px] leading-relaxed text-[var(--theme-text-muted)] opacity-90 max-w-[320px]">
                  {config.coverDisclaimer}
                </p>
              )}
            </LuxuryReveal>
          </div>
        </div>
      </div>
    </div>
  );
}
