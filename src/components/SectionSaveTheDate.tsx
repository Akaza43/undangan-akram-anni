import { useEffect, useMemo, useState } from 'react';
import { CalendarPlus, ExternalLink } from 'lucide-react';
import {
  PUBLIC_MEDIA_ASSETS,
  resolveSectionBackgroundStyle,
  type WeddingData,
} from '../data/weddingData';
import {
  buildGoogleCalendarUrl,
  calculateCountdown,
  downloadWeddingIcs,
  type CountdownTimeLeft,
} from '../utils/weddingHelpers';
import { SulapaEppaCrest, SulapaEppaDivider } from './BugisRevealAndOrnaments';
import { LuxuryReveal } from './LuxuryReveal';

interface SectionSaveTheDateProps {
  config: WeddingData;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function SectionSaveTheDate({
  config,
  onNotify,
}: SectionSaveTheDateProps) {
  // The live countdown ticks only inside this section, so the rest of the
  // invitation is not redrawn every second (keeps scrolling smooth on cheap phones).
  const [countdown, setCountdown] = useState<CountdownTimeLeft>(() =>
    calculateCountdown(config.weddingDateISO)
  );

  useEffect(() => {
    setCountdown(calculateCountdown(config.weddingDateISO));
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setCountdown(calculateCountdown(config.weddingDateISO));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [config.weddingDateISO]);

  const googleCalendarUrl = useMemo(
    () => buildGoogleCalendarUrl(config.calendarEvent),
    [config.calendarEvent]
  );

  const countdownUnits = [
    { label: 'Hari', value: String(countdown.days).padStart(2, '0') },
    { label: 'Jam', value: String(countdown.hours).padStart(2, '0') },
    { label: 'Menit', value: String(countdown.minutes).padStart(2, '0') },
    { label: 'Detik', value: String(countdown.seconds).padStart(2, '0') },
  ];

  const handleSaveTheDateClick = () => {
    const slug = config.coupleShort
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const downloaded = downloadWeddingIcs(
      config.calendarEvent,
      `save-the-date-${slug || 'wedding'}.ics`
    );
    if (downloaded) {
      onNotify('Pengingat kalender (.ics) berhasil diunduh.');
    } else {
      onNotify('Gunakan tautan Google Calendar di bawah untuk menyimpan tanggal.', 'error');
    }
  };

  const bg = resolveSectionBackgroundStyle(config, 'tenun');
  const isDefaultTenun =
    !bg.isThemeGradient &&
    (!config.sectionBgPhoto ||
      config.sectionBgPhoto === PUBLIC_MEDIA_ASSETS.bgSaoraja.primary ||
      config.sectionBgPhoto === PUBLIC_MEDIA_ASSETS.bgSaoraja.fallback);

  return (
    <section
      id="save-the-date"
      aria-label="Save the Date dan Hitung Mundur"
      className={`relative w-full bg-no-repeat bg-center overflow-x-clip ${
        isDefaultTenun ? 'bugis-tenun-host bugis-tenun-safe-padding' : 'bg-cover px-10 py-20'
      }`}
      style={{
        backgroundColor: bg.backgroundColor,
        backgroundImage: isDefaultTenun ? 'none' : bg.backgroundImage,
      }}
    >
      {isDefaultTenun && (
        <div aria-hidden="true" className="bugis-tenun-frame pointer-events-none absolute inset-0" />
      )}
      {/* Inset Double Theme Border when rendering pure Theme Gradient */}
      {bg.isThemeGradient && (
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

      {/* Top & bottom subtle feathering */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-12 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(var(--theme-bg-mid-rgb), 0.85) 0%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-12 pointer-events-none"
        style={{
          background:
            'linear-gradient(0deg, rgba(var(--theme-bg-mid-rgb), 0.85) 0%, transparent 100%)',
        }}
      />

      <div
        aria-hidden="true"
        className="absolute inset-8 pointer-events-none rounded-xl"
        style={{
          background:
            'radial-gradient(ellipse 94% 90% at 50% 50%, rgba(var(--theme-bg-deep-rgb), 0.72) 0%, rgba(var(--theme-bg-deep-rgb), 0.28) 100%)',
        }}
      />

      {/* Safe inner container cleanly nested inside the metallic border */}
      <div className="relative z-10 w-full max-w-[360px] mx-auto text-center space-y-6">
        <div className="space-y-2.5">
          <LuxuryReveal variant="kinetic-blur-rise" durationMs={900}>
            <SulapaEppaCrest className="mb-1.5" />
            <h2 className="font-script text-[34px] sm:text-[36px] leading-[1.15] text-[var(--theme-accent-2)] drop-shadow-[0_3px_12px_rgba(0,0,0,0.7)]">
              {config.saveTheDateSection.heading}
            </h2>
          </LuxuryReveal>

          <LuxuryReveal variant="gold-line-draw" delayMs={80}>
            <SulapaEppaDivider />
          </LuxuryReveal>

          <LuxuryReveal variant="tracking-expand" delayMs={150} durationMs={860}>
            <p className="font-display text-[13px] sm:text-[14px] font-bold tracking-[0.2em] uppercase text-[var(--theme-text-light)] pt-1 drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
              {config.weddingDateDisplay}
            </p>
          </LuxuryReveal>
        </div>

        {/* 4-Column Live Countdown Boxes */}
        <div>
          <div className="grid grid-cols-4 gap-2">
            {countdownUnits.map((unit, idx) => (
              <LuxuryReveal
                key={unit.label}
                variant="card-flip-pop"
                delayMs={idx * 110}
                durationMs={820}
              >
                <div
                  className="relative overflow-hidden gold-sheen rounded-xl border py-3.5 px-1"
                  style={{
                    backgroundColor: 'rgba(var(--theme-bg-deep-rgb), 0.9)',
                    borderColor: 'rgba(var(--theme-accent-1-rgb), 0.85)',
                    boxShadow:
                      '0 12px 26px rgba(0,0,0,0.48), inset 0 1px 0 rgba(var(--theme-accent-2-rgb), 0.28)',
                  }}
                >
                  <p className="font-serif text-[22px] sm:text-[26px] font-bold text-[var(--theme-text-light)] tabular-nums leading-none">
                    {unit.value}
                  </p>
                  <p className="mt-1.5 font-sans text-[12px] sm:text-[13px] font-semibold text-[var(--theme-accent-2)] leading-tight">
                    {unit.label}
                  </p>
                </div>
              </LuxuryReveal>
            ))}
          </div>

          {countdown.passed && (
            <p className="mt-3 font-serif italic text-[14px] text-[var(--theme-accent-2)]">
              {config.saveTheDateSection.passedMessage}
            </p>
          )}
        </div>

        {/* Wide Touch-Friendly Save The Date Pill Button + Google Calendar Link */}
        <LuxuryReveal
          variant="card-flip-pop"
          delayMs={320}
          durationMs={800}
          className="flex flex-col items-center gap-3 pt-1"
        >
          <button
            type="button"
            onClick={handleSaveTheDateClick}
            style={{
              background: 'var(--theme-cta-gradient)',
              borderColor: 'rgba(var(--theme-accent-2-rgb), 0.9)',
              boxShadow:
                '0 12px 30px rgba(0,0,0,0.52), inset 0 1px 0 rgba(var(--theme-accent-2-rgb), 0.45)',
            }}
            className="relative overflow-hidden gold-sheen w-full max-w-[260px] min-h-[48px] py-3.5 px-6 rounded-full border text-[var(--theme-text-light)] hover:brightness-110 active:scale-[0.98] transition-all duration-200 inline-flex items-center justify-center gap-2.5 text-sm sm:text-base font-semibold tracking-[0.08em] uppercase whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-accent-2)]"
          >
            <CalendarPlus className="w-4 h-4 text-[var(--theme-accent-2)] shrink-0" aria-hidden="true" />
            <span>{config.saveTheDateSection.buttonLabel}</span>
          </button>

          <a
            href={googleCalendarUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecorationColor: 'rgba(var(--theme-accent-1-rgb), 0.7)' }}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--theme-accent-2)] hover:text-[var(--theme-text-light)] underline underline-offset-4 transition-colors py-1 whitespace-nowrap"
          >
            <span>{config.saveTheDateSection.googleCalendarLabel}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
        </LuxuryReveal>

        {/* Polite Invitation Paragraph Below */}
        <LuxuryReveal
          variant="velvet-curtain-split"
          delayMs={360}
          durationMs={920}
          className="pt-2 space-y-3"
        >
          <p className="font-serif text-[17px] sm:text-[18px] font-semibold leading-[1.82] text-[var(--theme-text-light)] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
            {config.closing.paragraph}
          </p>
          {config.saveTheDateSection.wisdomNote && (
            <p className="font-serif italic text-[14.5px] font-medium text-[var(--theme-accent-2)] drop-shadow-[0_1px_5px_rgba(0,0,0,0.7)]">
              {config.saveTheDateSection.wisdomNote}
            </p>
          )}
        </LuxuryReveal>
      </div>
    </section>
  );
}
