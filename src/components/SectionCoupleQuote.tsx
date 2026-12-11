import { useEffect, useState } from 'react';
import {
  ASSET_PATHS,
  PUBLIC_MEDIA_ASSETS,
  resolveSectionBackgroundStyle,
  type WeddingData,
} from '../data/weddingData';
import { SulapaEppaCrest, SulapaEppaDivider } from './BugisRevealAndOrnaments';
import { LuxuryReveal } from './LuxuryReveal';

interface SectionCoupleQuoteProps {
  config: WeddingData;
}

export function SectionCoupleQuote({ config }: SectionCoupleQuoteProps) {
  const featurePhoto =
    config.featurePhoto ||
    config.coverPhotoUrl ||
    config.coverPhoto ||
    config.gallery[0]?.src ||
    ASSET_PATHS.fotoCover;
  const [photoFailed, setPhotoFailed] = useState(false);
  const [fallbackSaorajaSrc, setFallbackSaorajaSrc] = useState<string>(
    config.sectionBgPhoto || PUBLIC_MEDIA_ASSETS.bgSaoraja.primary
  );

  useEffect(() => {
    setPhotoFailed(false);
  }, [featurePhoto]);

  useEffect(() => {
    setFallbackSaorajaSrc(config.sectionBgPhoto || PUBLIC_MEDIA_ASSETS.bgSaoraja.primary);
  }, [config.sectionBgPhoto]);

  const showUploadedPortrait = Boolean(featurePhoto && !photoFailed);
  const tenunBg = resolveSectionBackgroundStyle(config, 'tenun');
  const isDefaultTenun =
    !tenunBg.isThemeGradient &&
    (!config.sectionBgPhoto ||
      config.sectionBgPhoto === PUBLIC_MEDIA_ASSETS.bgSaoraja.primary ||
      config.sectionBgPhoto === PUBLIC_MEDIA_ASSETS.bgSaoraja.fallback);

  return (
    <section
      id="couple-quote"
      aria-label="Potret Mempelai dan Kutipan Suci"
      className="relative w-full overflow-x-clip bg-[var(--theme-bg-mid)]"
    >
      {/* UPPER HALF: Full Uncropped Feature Couple Photo inside Theme Ambient Matting */}
      <div className="relative w-full overflow-hidden px-4 pt-6 pb-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: 'var(--theme-bg-gradient)' }}
        />
        <LuxuryReveal
          variant="royal-arch-unveil"
          durationMs={1120}
          className="relative z-10 w-full rounded-2xl overflow-hidden border bg-[var(--theme-bg-deep)] shadow-[0_18px_46px_rgba(0,0,0,0.55)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-2xl border z-10"
            style={{ borderColor: 'rgba(var(--theme-accent-1-rgb), 0.65)' }}
          />
          {showUploadedPortrait ? (
            <img
              src={featurePhoto}
              alt={`Potret Utama ${config.coupleShort}`}
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setPhotoFailed(true)}
              decoding="async"
              style={{ aspectRatio: 'auto 3 / 4' }}
              className="w-full h-auto max-h-[75dvh] object-contain mx-auto block bugis-photo-zoom-settle select-none"
            />
          ) : (
            <div className="relative w-full min-h-[380px] flex items-center justify-center">
              <img
                src={fallbackSaorajaSrc}
                alt="Halaman Saoraja Adat Bugis"
                referrerPolicy="no-referrer"
                draggable={false}
                onError={() => {
                  if (fallbackSaorajaSrc !== PUBLIC_MEDIA_ASSETS.bgSaoraja.fallback) {
                    setFallbackSaorajaSrc(PUBLIC_MEDIA_ASSETS.bgSaoraja.fallback);
                  }
                }}
                className="w-full h-auto max-h-[65dvh] object-contain opacity-85 select-none"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(var(--theme-bg-deep-rgb), 0.5) 0%, rgba(var(--theme-bg-mid-rgb), 0.4) 50%, var(--theme-bg-mid) 100%)',
                }}
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-8">
                <div
                  className="w-[220px] h-[270px] rounded-t-full rounded-b-[28px] border-2 shadow-[0_20px_50px_rgba(0,0,0,0.52)] flex flex-col items-center justify-center text-center px-5"
                  style={{
                    borderColor: 'rgba(var(--theme-accent-1-rgb), 0.78)',
                    backgroundColor: 'rgba(var(--theme-bg-deep-rgb), 0.78)',
                  }}
                >
                  <SulapaEppaCrest className="mb-3" />
                  <span className="font-script text-[38px] leading-tight text-[var(--theme-accent-2)]">
                    {config.coupleShort}
                  </span>
                  <span className="mt-2 font-display text-[10px] tracking-[0.28em] uppercase text-[var(--theme-text-light)]">
                    {config.weddingDateShort}
                  </span>
                </div>
              </div>
            </div>
          )}
        </LuxuryReveal>
      </div>

      {/* LOWER HALF: Theme-Driven Woven Metallic Frame with Strict Safe Padding */}
      <div
        className={`relative w-full bg-no-repeat bg-center ${
          isDefaultTenun ? 'bugis-tenun-host bugis-tenun-safe-padding' : 'bg-cover px-10 py-20'
        }`}
        style={{
          backgroundColor: tenunBg.backgroundColor,
          backgroundImage: isDefaultTenun ? 'none' : tenunBg.backgroundImage,
        }}
      >
        {isDefaultTenun && (
          <div aria-hidden="true" className="bugis-tenun-frame pointer-events-none absolute inset-0" />
        )}
        {/* Inset Double Accent Border when rendering pure Theme Gradient */}
        {tenunBg.isThemeGradient && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 rounded-xl border-2"
            style={{ borderColor: 'rgba(var(--theme-accent-1-rgb), 0.72)' }}
          >
            <div
              className="pointer-events-none absolute inset-1.5 rounded-[8px] border"
              style={{ borderColor: 'rgba(var(--theme-accent-2-rgb), 0.32)' }}
            />
          </div>
        )}

        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-14 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, var(--theme-bg-mid) 0%, rgba(var(--theme-bg-mid-rgb), 0.45) 55%, transparent 100%)',
          }}
        />

        <div
          aria-hidden="true"
          className="absolute inset-8 pointer-events-none rounded-xl"
          style={{
            background:
              'radial-gradient(ellipse 94% 90% at 50% 50%, rgba(var(--theme-bg-deep-rgb), 0.8) 0%, rgba(var(--theme-bg-deep-rgb), 0.42) 100%)',
          }}
        />

        <div className="relative z-10 w-full max-w-[360px] mx-auto text-center space-y-5">
          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[220px] h-[120px] rounded-full bugis-halo-breath"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(var(--theme-accent-1-rgb), 0.2) 0%, transparent 72%)',
              }}
            />
            <LuxuryReveal variant="monogram-bloom" durationMs={960}>
              <SulapaEppaCrest className="mb-2.5" />
              {config.quote.title && (
                <p className="font-display text-[11px] sm:text-[12px] font-semibold tracking-[0.26em] uppercase text-[var(--theme-accent-2)] opacity-90 mb-1">
                  {config.quote.title}
                </p>
              )}
              <div className="inline-flex flex-col items-center rounded-full px-5 py-1.5 monogram-gold-shimmer">
                <h2 className="font-display text-[38px] sm:text-[42px] font-semibold leading-none tracking-[0.18em] text-[var(--theme-accent-2)] drop-shadow-[0_3px_14px_rgba(0,0,0,0.72)] pl-[0.18em]">
                  {config.monogram}
                </h2>
              </div>
            </LuxuryReveal>
          </div>

          <LuxuryReveal variant="gold-line-draw" delayMs={100} durationMs={860}>
            <SulapaEppaDivider />
          </LuxuryReveal>

          <div className="space-y-4">
            {config.quote.arabicIntro && (
              <LuxuryReveal variant="kinetic-blur-rise" delayMs={160} durationMs={880}>
                <p className="font-serif text-[21px] sm:text-[22px] text-[var(--theme-accent-2)] leading-relaxed drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]">
                  {config.quote.arabicIntro}
                </p>
              </LuxuryReveal>
            )}

            <LuxuryReveal variant="velvet-curtain-split" delayMs={250} durationMs={920}>
              <p className="font-serif text-[15.5px] sm:text-[16px] leading-[1.8] text-[var(--theme-text-light)] font-medium drop-shadow-[0_1px_5px_rgba(0,0,0,0.52)]">
                {config.quote.verse}
              </p>
            </LuxuryReveal>

            <LuxuryReveal variant="tracking-expand" delayMs={340} durationMs={860}>
              <p className="font-display text-[13.5px] sm:text-[14.5px] font-bold tracking-[0.22em] uppercase text-[var(--theme-accent-2)] pt-1 drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]">
                {config.quote.source || 'QS. Ar-Rum: 21'}
              </p>
            </LuxuryReveal>
          </div>
        </div>
      </div>
    </section>
  );
}
