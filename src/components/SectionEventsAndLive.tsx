import { Clock, MapPin, Navigation, Radio } from 'lucide-react';
import { type WeddingData, type WeddingEventItem } from '../data/weddingData';
import { sanitizeExternalUrl } from '../utils/weddingHelpers';
import {
  RoyalCardOrnamentOverlay,
  SulapaEppaCrest,
  SulapaEppaDivider,
} from './BugisRevealAndOrnaments';
import { LuxuryReveal, type LuxuryRevealVariant } from './LuxuryReveal';
import { RoyalGoldFrameSection } from './RoyalGoldFrameSection';

interface SectionEventsAndLiveProps {
  config: WeddingData;
}

function parseEventDateParts(rawDate: string): { dayNumber: string; monthYear: string } {
  const trimmed = rawDate.trim();
  const match = trimmed.match(/^(\d{1,2})\s+(.+)$/);
  if (match) {
    return { dayNumber: match[1].padStart(2, '0'), monthYear: match[2] };
  }
  return { dayNumber: '19', monthYear: trimmed || 'April 2027' };
}

function getCardEntranceVariant(index: number): LuxuryRevealVariant {
  if (index === 0) return 'flip-3d-left';
  if (index === 1) return 'flip-3d-right';
  if (index === 2) return 'flip-3d-left';
  return 'card-flip-pop';
}

function RoyalEventCard({
  event,
  index,
}: {
  event: WeddingEventItem;
  index: number;
}) {
  const { dayNumber, monthYear } = parseEventDateParts(event.date || '19 April 2027');
  const safeMapsUrl = sanitizeExternalUrl(event.mapsUrl, 'https://maps.google.com/');
  const cardVariant = getCardEntranceVariant(index);

  return (
    <LuxuryReveal variant={cardVariant} durationMs={800} className="w-full">
      <article
        className="relative w-full rounded-2xl border shadow-xl p-6 sm:p-7 text-center overflow-hidden bugis-luxury-card-surface"
        style={{
          borderColor: 'rgba(var(--theme-accent-1-rgb), 0.85)',
          color: 'var(--theme-surface-text)',
        }}
      >
        {/* Embossed Royal Double Frame & 4 Bugis Corner Filigrees */}
        <RoyalCardOrnamentOverlay />

        <div className="relative z-10 flex flex-col items-center space-y-3.5">
          {/* 1. Title Cascade */}
          <LuxuryReveal variant="kinetic-blur-rise" delayMs={0} className="space-y-1">
            <h3 className="font-script text-[30px] sm:text-[32px] leading-[1.15] text-[var(--theme-bg-light)]">
              {event.title}
            </h3>
            {event.subtitle && (
              <p className="font-serif italic text-[15px] text-[var(--theme-surface-text)] opacity-85">
                {event.subtitle}
              </p>
            )}
          </LuxuryReveal>

          {/* 2. Metallic Line Draw */}
          <LuxuryReveal variant="gold-line-draw" delayMs={70} className="w-full max-w-[180px]">
            <SulapaEppaDivider />
          </LuxuryReveal>

          {/* 3. Oversized Date Number Scale-Pop */}
          <LuxuryReveal variant="date-pop" delayMs={140} className="space-y-1 pt-0.5">
            <p className="font-display text-[13px] font-bold tracking-[0.24em] uppercase text-[var(--theme-bg-light)]">
              {event.day || 'Senin'}
            </p>
            <p className="font-serif text-[46px] sm:text-[48px] font-bold leading-none text-[var(--theme-bg-mid)] tabular-nums py-0.5">
              {dayNumber}
            </p>
            <p className="font-display text-[14px] sm:text-[15px] font-bold tracking-[0.16em] uppercase text-[var(--theme-surface-text)]">
              {monthYear}
            </p>
            <div className="pt-1.5 inline-flex items-center justify-center gap-1.5 text-[15px] sm:text-[16px] font-semibold text-[var(--theme-bg-mid)]">
              <Clock className="w-4 h-4 text-[var(--theme-accent-1)] shrink-0" aria-hidden="true" />
              <span>{event.time}</span>
            </div>
          </LuxuryReveal>

          <div
            className="w-16 h-px"
            style={{ backgroundColor: 'rgba(var(--theme-accent-1-rgb), 0.5)' }}
            aria-hidden="true"
          />

          {/* 4. Venue & Address */}
          <LuxuryReveal variant="velvet-curtain-split" delayMs={200} className="space-y-1.5 w-full max-w-[300px]">
            <div
              className="inline-flex items-center justify-center w-9 h-9 rounded-full border text-[var(--theme-bg-mid)]"
              style={{
                backgroundColor: 'rgba(var(--theme-bg-mid-rgb), 0.1)',
                borderColor: 'rgba(var(--theme-accent-1-rgb), 0.58)',
              }}
            >
              <MapPin className="w-4 h-4 text-[var(--theme-bg-mid)]" aria-hidden="true" />
            </div>
            <p className="font-display text-[15px] sm:text-[16px] font-bold tracking-[0.04em] text-[var(--theme-bg-mid)] leading-snug">
              {event.venue}
            </p>
            <p className="font-sans text-[15px] sm:text-[16px] leading-relaxed text-[var(--theme-surface-text)]">
              {event.address}
            </p>
          </LuxuryReveal>

          {/* 5. Google Maps CTA */}
          <LuxuryReveal variant="card-flip-pop" delayMs={280} className="pt-2 w-full flex justify-center">
            <a
              href={safeMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Buka lokasi untuk ${event.title}`}
              style={{
                background: 'var(--theme-cta-gradient)',
                borderColor: 'var(--theme-accent-1)',
                boxShadow: '0 10px 24px rgba(var(--theme-bg-deep-rgb), 0.34)',
              }}
              className="w-full max-w-[240px] min-h-[46px] py-3 px-5 rounded-full border text-[var(--theme-text-light)] hover:brightness-110 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 text-sm sm:text-base font-semibold tracking-[0.06em] uppercase whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-accent-1)]"
            >
              <Navigation className="w-4 h-4 text-[var(--theme-accent-2)] shrink-0" aria-hidden="true" />
              <span>{event.buttonLabel || 'Google Maps'}</span>
            </a>
          </LuxuryReveal>
        </div>
      </article>
    </LuxuryReveal>
  );
}

export function SectionEventsAndLive({ config }: SectionEventsAndLiveProps) {
  const safeStreamUrl = sanitizeExternalUrl(
    config.liveStreaming.streamUrl,
    'https://www.youtube.com/'
  );
  const visibleEvents = config.events.filter((ev) => ev.visible !== false);

  return (
    <RoyalGoldFrameSection
      id="wedding-events"
      ariaLabel="Rangkaian Acara Pernikahan dan Live Streaming"
    >
      <div className="w-full space-y-6">
        {/* Section Heading */}
        <div className="text-center space-y-2.5 pb-1">
          <LuxuryReveal variant="kinetic-blur-rise">
            <SulapaEppaCrest className="mb-1.5" />
            <h2 className="font-script text-[34px] sm:text-[36px] leading-[1.15] text-[var(--theme-accent-2)] drop-shadow-[0_3px_12px_rgba(0,0,0,0.72)]">
              {config.eventsSection.heading}
            </h2>
          </LuxuryReveal>
          <LuxuryReveal variant="gold-line-draw" delayMs={80}>
            <SulapaEppaDivider />
          </LuxuryReveal>
        </div>

        {/* Visible Event Cards inside Safe Royal Theme Frame */}
        <div className="w-full space-y-5">
          {visibleEvents.map((eventItem, index) => (
            <RoyalEventCard key={eventItem.id} event={eventItem} index={index} />
          ))}
        </div>

        {/* Optional Live Streaming Card */}
        {config.liveStreaming.visible !== false && (
          <LuxuryReveal variant="royal-arch-unveil" durationMs={1000} className="w-full">
            <article
              className="relative w-full rounded-2xl border shadow-xl p-6 sm:p-7 text-center overflow-hidden bugis-luxury-card-surface"
              style={{
                borderColor: 'rgba(var(--theme-accent-1-rgb), 0.85)',
                color: 'var(--theme-surface-text)',
              }}
            >
              <RoyalCardOrnamentOverlay />

              <div className="relative z-10 flex flex-col items-center space-y-3.5">
                <LuxuryReveal variant="rise-settle" delayMs={0}>
                  <h3 className="font-script text-[30px] sm:text-[32px] leading-[1.15] text-[var(--theme-bg-light)]">
                    {config.liveStreaming.title || 'Live Streaming'}
                  </h3>
                </LuxuryReveal>

                <LuxuryReveal variant="gold-line-draw" delayMs={70} className="w-full max-w-[180px]">
                  <SulapaEppaDivider />
                </LuxuryReveal>

                <LuxuryReveal variant="date-pop" delayMs={140} className="space-y-1">
                  <p className="font-display text-[15px] sm:text-[16px] font-bold text-[var(--theme-bg-mid)]">
                    {config.liveStreaming.date || 'Senin, 19 April 2027'}
                  </p>
                  <p className="font-sans text-[15px] font-semibold text-[var(--theme-bg-light)]">
                    {config.liveStreaming.time}
                  </p>
                </LuxuryReveal>

                <LuxuryReveal variant="rise-settle" delayMs={210} className="space-y-1.5 max-w-[300px]">
                  <p className="font-serif text-[15.5px] sm:text-[16px] leading-relaxed text-[var(--theme-surface-text)]">
                    {config.liveStreaming.description}
                  </p>
                  <p className="font-display text-[12px] font-bold tracking-[0.18em] uppercase text-[var(--theme-bg-light)]">
                    {config.liveStreaming.platform}
                  </p>
                </LuxuryReveal>

                <LuxuryReveal variant="rise-settle" delayMs={280} className="pt-2 w-full flex justify-center">
                  <a
                    href={safeStreamUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Tonton Siaran Langsung Pernikahan"
                    style={{
                      background: 'var(--theme-cta-gradient)',
                      borderColor: 'var(--theme-accent-1)',
                      boxShadow: '0 10px 24px rgba(var(--theme-bg-deep-rgb), 0.34)',
                    }}
                    className="w-full max-w-[240px] min-h-[46px] py-3 px-5 rounded-full border text-[var(--theme-text-light)] hover:brightness-110 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 text-sm sm:text-base font-semibold tracking-[0.06em] uppercase whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-accent-1)]"
                  >
                    <Radio className="w-4 h-4 text-[var(--theme-accent-2)] shrink-0" aria-hidden="true" />
                    <span>{config.liveStreaming.buttonLabel || 'Live Streaming'}</span>
                  </a>
                </LuxuryReveal>
              </div>
            </article>
          </LuxuryReveal>
        )}
      </div>
    </RoyalGoldFrameSection>
  );
}
