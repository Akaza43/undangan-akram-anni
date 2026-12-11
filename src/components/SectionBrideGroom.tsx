import { useEffect, useState } from 'react';
import { Instagram } from 'lucide-react';
import {
  ASSET_PATHS,
  resolveSectionBackgroundStyle,
  type WeddingData,
  type WeddingPerson,
} from '../data/weddingData';
import { sanitizeExternalUrl } from '../utils/weddingHelpers';
import { SulapaEppaCrest, SulapaEppaDivider } from './BugisRevealAndOrnaments';
import { LuxuryReveal } from './LuxuryReveal';

interface SectionBrideGroomProps {
  config: WeddingData;
}

interface PersonProfileCardProps {
  person: WeddingPerson;
  fallbackPhoto: string;
  slideDirection: 'left' | 'right';
  instagramButtonLabel: string;
}

function PersonProfileCard({
  person,
  fallbackPhoto,
  slideDirection,
  instagramButtonLabel,
}: PersonProfileCardProps) {
  const resolvedPhoto = person.photo || fallbackPhoto;
  const [activeSrc, setActiveSrc] = useState<string>(resolvedPhoto);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setActiveSrc(resolvedPhoto);
    setImgFailed(false);
  }, [resolvedPhoto]);

  const handleImgError = () => {
    if (activeSrc !== fallbackPhoto && fallbackPhoto) {
      setActiveSrc(fallbackPhoto);
    } else {
      setImgFailed(true);
    }
  };

  const hasPhoto = Boolean(activeSrc && !imgFailed);
  const initialLetter = (person.calligraphyName || person.fullName || 'A')
    .charAt(0)
    .toUpperCase();
  const safeInstagramUrl = sanitizeExternalUrl(person.instagramUrl, 'https://instagram.com/');
  const slideVariant = slideDirection === 'left' ? 'slide-left-tilt' : 'slide-right-tilt';

  return (
    <div className="flex flex-col items-center text-center w-full">
      {/* Large Uncropped Portrait Frame */}
      <LuxuryReveal
        variant={slideVariant}
        durationMs={860}
        className="w-full flex flex-col items-center"
      >
        <div className="relative flex flex-col items-center w-full">
          {/* Miniature Bugis Sulapa Eppa Finial Crown */}
          <SulapaEppaCrest className="mb-2" />

          {/* Outer Double Metallic Arched Rim */}
          <div
            className="p-1.5 w-[256px] sm:w-[280px] rounded-t-[136px] rounded-b-[28px] border shadow-2xl"
            style={{
              borderColor: 'rgba(var(--theme-accent-1-rgb), 0.85)',
              backgroundColor: 'rgba(var(--theme-bg-deep-rgb), 0.82)',
            }}
          >
            <div
              className="relative w-full min-h-[260px] rounded-t-[128px] rounded-b-[22px] border-2 shadow-2xl overflow-hidden flex items-center justify-center p-1.5"
              style={{
                borderColor: 'var(--theme-accent-1)',
                boxShadow: '0 0 0 4px rgba(var(--theme-bg-mid-rgb), 0.85)',
                background: 'var(--theme-bg-gradient)',
              }}
            >
              <div className="relative w-full flex items-center justify-center">
                {hasPhoto ? (
                  <img
                    src={activeSrc}
                    alt={`Potret ${person.fullName}`}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={handleImgError}
                    loading="lazy"
                    decoding="async"
                    style={{ aspectRatio: 'auto 3 / 4' }}
                    className="w-full h-auto max-h-[380px] object-contain mx-auto block rounded-t-[118px] rounded-b-[16px] bugis-photo-zoom-settle select-none"
                  />
                ) : (
                  <div className="relative w-full h-[300px] flex flex-col items-center justify-center px-6">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 180 240"
                      fill="none"
                      className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
                    >
                      <polygon
                        points="90,26 146,120 90,214 34,120"
                        style={{ stroke: 'var(--theme-accent-2)' }}
                        strokeWidth="1.2"
                      />
                      <polygon
                        points="90,48 128,120 90,192 52,120"
                        style={{ stroke: 'var(--theme-accent-1)' }}
                        strokeWidth="0.9"
                      />
                    </svg>
                    <span className="relative z-10 font-script text-[78px] leading-none text-[var(--theme-accent-2)] select-none">
                      {initialLetter}
                    </span>
                    <span className="relative z-10 mt-2 font-display text-[10px] tracking-[0.28em] uppercase text-[var(--theme-text-light)]">
                      {person.roleLabel}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </LuxuryReveal>

      {/* Staggered Typography Cascade */}
      <div className="w-full max-w-[360px] px-2 flex flex-col items-center">
        <LuxuryReveal variant="kinetic-blur-rise" delayMs={80} durationMs={880}>
          <h3 className="font-script text-[34px] sm:text-[36px] leading-[1.15] text-[var(--theme-accent-2)] mt-5 drop-shadow-[0_3px_12px_rgba(0,0,0,0.72)]">
            {person.calligraphyName}
          </h3>
        </LuxuryReveal>

        <LuxuryReveal variant="tracking-expand" delayMs={170} durationMs={860}>
          <p className="font-display text-[18px] sm:text-[20px] font-bold tracking-[0.06em] text-[var(--theme-text-light)] mt-1 leading-snug drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
            {person.fullName}
          </p>
        </LuxuryReveal>

        <LuxuryReveal variant="velvet-curtain-split" delayMs={250} durationMs={880} className="mt-2 space-y-0.5">
          <p className="font-serif italic text-[15px] sm:text-[16px] text-[var(--theme-accent-2)] leading-relaxed">
            {person.parents}
          </p>
          <p className="font-serif text-[15px] sm:text-[16px] font-medium text-[var(--theme-text-light)] leading-relaxed drop-shadow-[0_1px_5px_rgba(0,0,0,0.55)]">
            {person.father} &amp; {person.mother}
          </p>
          {person.origin && (
            <p className="font-sans text-[14px] sm:text-[15px] text-[var(--theme-text-muted)] leading-relaxed pt-0.5">
              {person.origin}
            </p>
          )}
        </LuxuryReveal>

        {/* High-Contrast Theme-Bordered Instagram Pill Button */}
        {person.instagramHandle?.trim() && (
          <LuxuryReveal variant="card-flip-pop" delayMs={330} durationMs={760}>
            <a
              href={safeInstagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${instagramButtonLabel} ${person.fullName}`}
              style={{
                backgroundColor: 'rgba(var(--theme-bg-deep-rgb), 0.88)',
                borderColor: 'rgba(var(--theme-accent-1-rgb), 0.85)',
              }}
              className="mt-4 min-h-[44px] px-6 py-2.5 rounded-full border text-sm font-semibold text-[var(--theme-text-light)] hover:brightness-125 active:scale-[0.98] transition-all duration-200 inline-flex items-center justify-center gap-2 tracking-[0.08em] uppercase whitespace-nowrap shadow-[0_10px_24px_rgba(0,0,0,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-accent-2)]"
            >
              <Instagram className="w-4 h-4 text-[var(--theme-accent-2)] shrink-0" aria-hidden="true" />
              <span>{instagramButtonLabel}</span>
            </a>
          </LuxuryReveal>
        )}
      </div>
    </div>
  );
}

export function SectionBrideGroom({ config }: SectionBrideGroomProps) {
  const bg = resolveSectionBackgroundStyle(config, 'saoraja');

  return (
    <section
      id="bride-groom"
      aria-label="Profil Mempelai Pria dan Wanita"
      className="relative w-full overflow-x-clip px-5 sm:px-7 py-16 sm:py-20 bg-cover bg-center"
      style={{
        backgroundColor: bg.backgroundColor,
        backgroundImage: bg.backgroundImage,
      }}
    >
      {/* Atmospheric Theme Top/Bottom Gradient Blends for High Contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, var(--theme-bg-mid) 0%, rgba(var(--theme-bg-mid-rgb), 0.86) 14%, rgba(var(--theme-bg-deep-rgb), 0.72) 50%, rgba(var(--theme-bg-mid-rgb), 0.86) 86%, var(--theme-bg-mid) 100%)',
        }}
      />

      {/* Soft Radial Spotlight Vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 88% 68% at 50% 50%, rgba(var(--theme-bg-light-rgb), 0.22) 0%, rgba(var(--theme-bg-deep-rgb), 0.62) 100%)',
        }}
      />

      <div className="relative z-10 w-full max-w-[400px] mx-auto flex flex-col items-center text-center">
        {/* Section Header */}
        <div className="space-y-3 w-full px-1">
          <LuxuryReveal variant="kinetic-blur-rise" durationMs={900}>
            <SulapaEppaCrest className="mb-1.5" />
            <h2 className="font-script text-[34px] sm:text-[36px] leading-[1.15] text-[var(--theme-accent-2)] drop-shadow-[0_3px_12px_rgba(0,0,0,0.72)]">
              {config.brideGroomSection.heading}
            </h2>
          </LuxuryReveal>

          <LuxuryReveal variant="gold-line-draw" delayMs={90}>
            <SulapaEppaDivider className="py-1" />
          </LuxuryReveal>

          <LuxuryReveal variant="velvet-curtain-split" delayMs={160} durationMs={900} className="space-y-2">
            <p className="font-serif italic text-[16px] sm:text-[17px] font-semibold text-[var(--theme-accent-2)] leading-snug drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
              {config.brideGroomSection.greeting}
            </p>
            <p className="font-sans text-[15px] sm:text-[16px] leading-[1.7] text-[var(--theme-text-light)] drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]">
              {config.brideGroomSection.introText}
            </p>
          </LuxuryReveal>
        </div>

        {/* 1. GROOM BLOCK (Mempelai Pria / Akram) — FIRST / ON TOP */}
        <div className="mt-10 w-full">
          <PersonProfileCard
            person={config.groom}
            fallbackPhoto={ASSET_PATHS.fotoPria}
            slideDirection="left"
            instagramButtonLabel={config.brideGroomSection.instagramButtonLabel}
          />
        </div>

        {/* Center "&" Divider — ampersand-bloom */}
        <div className="my-7 w-full flex items-center justify-center gap-4">
          <LuxuryReveal variant="gold-line-draw" delayMs={60} className="w-16">
            <span
              className="block h-px w-full"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, var(--theme-accent-1) 60%, var(--theme-accent-2) 100%)',
              }}
            />
          </LuxuryReveal>

          <LuxuryReveal variant="ampersand-bloom" durationMs={860}>
            <span
              aria-hidden="true"
              className="inline-block font-script text-5xl leading-none text-[var(--theme-accent-2)] drop-shadow-[0_4px_14px_rgba(0,0,0,0.72)] select-none px-1"
            >
              &amp;
            </span>
          </LuxuryReveal>

          <LuxuryReveal variant="gold-line-draw" delayMs={60} className="w-16">
            <span
              className="block h-px w-full"
              style={{
                background:
                  'linear-gradient(270deg, transparent 0%, var(--theme-accent-1) 60%, var(--theme-accent-2) 100%)',
              }}
            />
          </LuxuryReveal>
        </div>

        {/* 2. BRIDE BLOCK (Mempelai Wanita / Anni) — SECOND / BELOW */}
        <div className="w-full">
          <PersonProfileCard
            person={config.bride}
            fallbackPhoto={ASSET_PATHS.fotoWanita}
            slideDirection="right"
            instagramButtonLabel={config.brideGroomSection.instagramButtonLabel}
          />
        </div>
      </div>
    </section>
  );
}
