import { useEffect, useState } from 'react';
import { ASSET_PATHS, type WeddingData } from '../data/weddingData';
import { SulapaEppaDivider } from './BugisRevealAndOrnaments';
import { LuxuryReveal } from './LuxuryReveal';

interface SectionClosingThankYouProps {
  config: WeddingData;
  onOpenAdmin: () => void;
}

export function SectionClosingThankYou({
  config,
  onOpenAdmin,
}: SectionClosingThankYouProps) {
  const configuredPhoto =
    config.closingPhoto ||
    config.coverPhotoUrl ||
    config.coverPhoto ||
    config.gallery[5]?.src ||
    ASSET_PATHS.fotoCover;

  const [photoSrc, setPhotoSrc] = useState<string>(configuredPhoto);

  useEffect(() => {
    setPhotoSrc(configuredPhoto || ASSET_PATHS.fotoCover);
  }, [configuredPhoto]);

  const handlePhotoError = () => {
    if (photoSrc !== ASSET_PATHS.fotoCover) {
      setPhotoSrc(ASSET_PATHS.fotoCover);
    }
  };

  const displayCoupleNames = config.closing.coupleNames?.trim() || config.coupleShort;

  return (
    <footer
      id="closing-thank-you"
      aria-label="Penutup dan Terima Kasih"
      className="relative w-full overflow-x-clip"
      style={{
        background:
          'linear-gradient(180deg, var(--theme-bg-mid) 0%, var(--theme-bg-deep) 65%, var(--theme-bg-deep) 100%)',
      }}
    >
      {/* Full Uncropped Closing Couple Portrait */}
      <div className="relative w-full px-4 pt-8 pb-6">
        <LuxuryReveal
          variant="royal-arch-unveil"
          durationMs={1080}
          className="relative w-full rounded-2xl overflow-hidden border bg-[var(--theme-bg-deep)] shadow-[0_20px_48px_rgba(0,0,0,0.6)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-2xl border z-10"
            style={{ borderColor: 'rgba(var(--theme-accent-1-rgb), 0.65)' }}
          />
          <img
            src={photoSrc}
            alt={`Potret Penutup ${displayCoupleNames}`}
            loading="lazy"
            draggable={false}
            referrerPolicy="no-referrer"
            onError={handlePhotoError}
            decoding="async"
            style={{ aspectRatio: 'auto 3 / 4' }}
            className="w-full h-auto max-h-[68dvh] object-contain mx-auto block select-none"
          />
        </LuxuryReveal>
      </div>

      {/* Centered Royal Closing Lockup Cleanly Below Photo with Blurred Theme-Adaptive Phinisi Backdrop */}
      <div
        className="relative z-10 overflow-hidden flex flex-col items-center text-center px-6 pt-8 pb-14"
        style={{ background: 'var(--theme-bg-gradient)' }}
      >
        {/* Blurred Saoraja Backdrop Recolored Dynamically by Active Theme Gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <img
            src="/assets/aistudio/1796828246247_bdf56a55.webp"
            alt=""
            loading="lazy"
            draggable={false}
            style={{ transform: 'translate3d(-50%, 16%, 0)' }}
            decoding="async"
            className="absolute bottom-0 left-1/2 w-[172%] max-w-none h-auto blur-[2.5px] grayscale-[70%] contrast-[1.15] brightness-[0.95] opacity-45 select-none"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 84% 72% at 50% 56%, rgba(var(--theme-accent-1-rgb), 0.14) 0%, transparent 72%)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, var(--theme-bg-mid) 0%, rgba(var(--theme-bg-deep-rgb), 0.34) 26%, rgba(var(--theme-bg-deep-rgb), 0.56) 78%, var(--theme-bg-deep) 100%)',
            }}
          />
        </div>

        <div className="relative z-10 space-y-3 w-full max-w-[360px]">
          <LuxuryReveal variant="velvet-curtain-split" delayMs={0}>
            <p className="font-serif italic text-[15px] sm:text-[16px] leading-relaxed text-[var(--theme-text-light)] drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)]">
              {config.closing.title}
            </p>
          </LuxuryReveal>

          <LuxuryReveal variant="gold-line-draw" delayMs={80} className="max-w-[180px] mx-auto">
            <SulapaEppaDivider />
          </LuxuryReveal>

          {config.closing.paragraph && (
            <LuxuryReveal variant="kinetic-blur-rise" delayMs={120}>
              <p className="font-serif text-[14.5px] sm:text-[15.5px] leading-relaxed text-[var(--theme-text-muted)]">
                {config.closing.paragraph}
              </p>
            </LuxuryReveal>
          )}

          <LuxuryReveal variant="tracking-expand" delayMs={160}>
            <p className="font-display text-[18px] sm:text-[20px] font-semibold tracking-[0.2em] uppercase text-[var(--theme-accent-2)] pt-1 drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
              {config.closing.heading || 'Thank You'}
            </p>
          </LuxuryReveal>

          <LuxuryReveal variant="kinetic-blur-rise" delayMs={240}>
            <h2
              className="font-script text-[42px] sm:text-[46px] leading-[1.12] text-[var(--theme-text-light)] drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)]"
              style={{ textWrap: 'balance' }}
            >
              {displayCoupleNames}
            </h2>
          </LuxuryReveal>

          <LuxuryReveal variant="velvet-curtain-split" delayMs={310} className="space-y-1">
            <p className="font-serif italic text-[15px] text-[var(--theme-accent-2)] drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)]">
              {config.closing.familyName}
            </p>
            <p className="font-display text-[12px] tracking-[0.22em] uppercase text-[var(--theme-text-light)] opacity-90 pt-0.5">
              {config.weddingDateDisplay}
            </p>
          </LuxuryReveal>
        </div>
      </div>

      {/* Subtle Footer Credit + Discreet Preserved Admin Trigger */}
      <div
        className="border-t bg-[var(--theme-bg-deep)] px-6 py-5 text-center space-y-1.5 pb-16"
        style={{ borderColor: 'rgba(var(--theme-accent-1-rgb), 0.28)' }}
      >
        {config.closing.footerMotto && (
          <p className="font-serif italic text-[13px] text-[var(--theme-accent-2)] opacity-90">
            {config.closing.footerMotto}
          </p>
        )}
        <div className="flex items-center justify-center gap-2 text-[11.5px] text-[var(--theme-text-muted)] opacity-80">
          <span>{config.closing.footerText || 'special from kewa the gang'}</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenAdmin}
            style={{ textDecorationColor: 'rgba(var(--theme-accent-1-rgb), 0.5)' }}
            className="text-[var(--theme-accent-2)] hover:brightness-115 underline underline-offset-2 transition-colors cursor-pointer py-1 px-1"
          >
            Panel Admin
          </button>
        </div>
      </div>
    </footer>
  );
}
