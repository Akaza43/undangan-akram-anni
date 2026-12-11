import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

interface BugisFadeUpProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Lightweight Intersection Observer fade-up reveal (GPU-composited transform + opacity only).
 * Respects prefers-reduced-motion for instant visibility.
 */
export function BugisFadeUp({ children, className = '', delayMs = 0 }: BugisFadeUpProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [hasSettled, setHasSettled] = useState(isVisible);

  useEffect(() => {
    if (isVisible) {
      const t = window.setTimeout(() => setHasSettled(true), 780 + delayMs);
      return () => window.clearTimeout(t);
    }
    const node = ref.current;
    if (!node) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [delayMs, isVisible]);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: delayMs > 0 ? `${delayMs}ms` : undefined,
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: hasSettled ? 'auto' : 'transform, opacity',
      }}
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget && isVisible) {
          setHasSettled(true);
        }
      }}
      className={`transition-[opacity,transform] duration-700 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      } ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Authentic Bugis Sulapa Eppa geometric inline SVG divider wired to Global Luxury Theme CSS variables.
 */
export function SulapaEppaDivider({ className = '' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const gradL = `bugisLineL-${uid}`;
  const gradR = `bugisLineR-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center w-full max-w-[240px] mx-auto ${className}`}
    >
      <svg
        viewBox="0 0 240 22"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-[22px]"
      >
        <defs>
          <linearGradient id={gradL} x1="0" y1="11" x2="92" y2="11" gradientUnits="userSpaceOnUse">
            <stop offset="0%" style={{ stopColor: 'var(--theme-accent-1)', stopOpacity: 0 }} />
            <stop offset="65%" style={{ stopColor: 'var(--theme-accent-1)', stopOpacity: 0.85 }} />
            <stop offset="100%" style={{ stopColor: 'var(--theme-accent-2)', stopOpacity: 1 }} />
          </linearGradient>
          <linearGradient id={gradR} x1="148" y1="11" x2="240" y2="11" gradientUnits="userSpaceOnUse">
            <stop offset="0%" style={{ stopColor: 'var(--theme-accent-2)', stopOpacity: 1 }} />
            <stop offset="35%" style={{ stopColor: 'var(--theme-accent-1)', stopOpacity: 0.85 }} />
            <stop offset="100%" style={{ stopColor: 'var(--theme-accent-1)', stopOpacity: 0 }} />
          </linearGradient>
        </defs>

        {/* Left & Right Tapered Accent Hairlines */}
        <line x1="4" y1="11" x2="92" y2="11" stroke={`url(#${gradL})`} strokeWidth="1" />
        <line x1="148" y1="11" x2="236" y2="11" stroke={`url(#${gradR})`} strokeWidth="1" />

        {/* Flanking Mini Sulapa Eppa Diamonds */}
        <polygon
          points="101,11 105,7 109,11 105,15"
          style={{ stroke: 'var(--theme-accent-1)', fill: 'var(--theme-bg-mid)' }}
          strokeWidth="0.9"
        />
        <polygon
          points="131,11 135,7 139,11 135,15"
          style={{ stroke: 'var(--theme-accent-1)', fill: 'var(--theme-bg-mid)' }}
          strokeWidth="0.9"
        />

        {/* Center Double-Woven Sulapa Eppa Lozenge */}
        <polygon
          points="120,2.5 129,11 120,19.5 111,11"
          style={{
            stroke: 'var(--theme-accent-2)',
            fill: 'rgba(var(--theme-bg-mid-rgb), 0.9)',
          }}
          strokeWidth="1.2"
        />
        <polygon
          points="120,6.2 124.8,11 120,15.8 115.2,11"
          style={{ fill: 'var(--theme-accent-2)' }}
        />
      </svg>
    </div>
  );
}

/**
 * Miniature Bugis Sulapa Eppa crest finial wired to Global Luxury Theme CSS variables.
 */
export function SulapaEppaCrest({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 88 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-[88px] h-[26px] mx-auto ${className}`}
    >
      <path
        d="M6 17C16 17 24 14 31 9M82 17C72 17 64 14 57 9"
        style={{ stroke: 'var(--theme-accent-1)' }}
        strokeWidth="1"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      <path
        d="M16 20C24 20 31 18 37 14M72 20C64 20 57 18 51 14"
        style={{ stroke: 'var(--theme-accent-2)' }}
        strokeWidth="0.75"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />
      <polygon
        points="44,2 53,11 44,20 35,11"
        style={{ stroke: 'var(--theme-accent-2)', fill: 'var(--theme-bg-deep)' }}
        strokeWidth="1.2"
      />
      <polygon
        points="44,6.2 48.8,11 44,15.8 39.2,11"
        style={{ fill: 'var(--theme-accent-1)' }}
      />
      <circle cx="29" cy="12" r="1.4" style={{ fill: 'var(--theme-accent-2)' }} />
      <circle cx="59" cy="12" r="1.4" style={{ fill: 'var(--theme-accent-2)' }} />
    </svg>
  );
}

function CardCornerFiligree({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 44 44"
      fill="none"
      className={`pointer-events-none absolute w-9 h-9 ${className}`}
    >
      {/* Delicate Double L-Bracket */}
      <path
        d="M3 30V7C3 4.79086 4.79086 3 7 3H30"
        style={{ stroke: 'var(--theme-accent-1)' }}
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeOpacity="0.82"
      />
      <path
        d="M7 22V9.5C7 8.11929 8.11929 7 9.5 7H22"
        style={{ stroke: 'var(--theme-bg-mid)' }}
        strokeWidth="0.85"
        strokeLinecap="round"
        strokeOpacity="0.35"
      />
      {/* Sulapa Eppa Corner Medallion */}
      <polygon
        points="13.5,6.5 18.5,13.5 13.5,20.5 8.5,13.5"
        style={{ fill: 'var(--theme-accent-1)', stroke: 'var(--theme-accent-1)' }}
        fillOpacity="0.18"
        strokeWidth="1"
      />
      <circle cx="13.5" cy="13.5" r="1.7" style={{ fill: 'var(--theme-accent-1)' }} />
      <circle cx="25.5" cy="6" r="1" style={{ fill: 'var(--theme-accent-1)' }} fillOpacity="0.7" />
      <circle cx="6" cy="25.5" r="1" style={{ fill: 'var(--theme-accent-1)' }} fillOpacity="0.7" />
    </svg>
  );
}

/**
 * Embossed Royal Stationery Double Frame + 4 Bugis Corner Filigrees for Cream/Ivory Cards.
 * 100% theme-synchronized via CSS variables and pointer-events-none.
 */
export function RoyalCardOrnamentOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-2 rounded-xl border"
      style={{ borderColor: 'rgba(var(--theme-accent-1-rgb), 0.42)' }}
    >
      {/* Inner ultra-fine secondary hairline */}
      <div
        className="pointer-events-none absolute inset-1 rounded-[9px] border"
        style={{ borderColor: 'rgba(var(--theme-bg-mid-rgb), 0.14)' }}
      />

      {/* Subtle Top & Bottom Center Floral Crest Accents */}
      <svg
        viewBox="0 0 120 14"
        fill="none"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-3.5"
      >
        <path
          d="M6 7H46M74 7H114"
          style={{ stroke: 'var(--theme-accent-1)' }}
          strokeWidth="0.9"
          strokeOpacity="0.55"
        />
        <polygon
          points="60,1.5 66.5,7 60,12.5 53.5,7"
          style={{ fill: 'var(--theme-surface-card)', stroke: 'var(--theme-accent-1)' }}
          strokeWidth="1.2"
        />
        <circle cx="60" cy="7" r="1.8" style={{ fill: 'var(--theme-accent-1)' }} />
      </svg>

      <svg
        viewBox="0 0 120 14"
        fill="none"
        className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-24 h-3.5"
      >
        <path
          d="M6 7H46M74 7H114"
          style={{ stroke: 'var(--theme-accent-1)' }}
          strokeWidth="0.9"
          strokeOpacity="0.55"
        />
        <polygon
          points="60,1.5 66.5,7 60,12.5 53.5,7"
          style={{ fill: 'var(--theme-surface-card)', stroke: 'var(--theme-accent-1)' }}
          strokeWidth="1.2"
        />
        <circle cx="60" cy="7" r="1.8" style={{ fill: 'var(--theme-accent-1)' }} />
      </svg>

      {/* 4 Engraved Sulapa Eppa Corner Filigrees */}
      <CardCornerFiligree className="top-1 left-1" />
      <CardCornerFiligree className="top-1 right-1 scale-x-[-1]" />
      <CardCornerFiligree className="bottom-1 left-1 scale-y-[-1]" />
      <CardCornerFiligree className="bottom-1 right-1 scale-x-[-1] scale-y-[-1]" />
    </div>
  );
}

/**
 * Architectural Bugis Frame & Corner Motifs for Light Gallery / Parchment Sections.
 */
export function RoyalLightFrameOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-3 sm:inset-4 rounded-2xl border"
      style={{
        borderColor: 'rgba(var(--theme-accent-1-rgb), 0.55)',
        boxShadow: 'inset 0 0 36px rgba(var(--theme-accent-1-rgb), 0.1)',
      }}
    >
      <div
        className="pointer-events-none absolute inset-1.5 rounded-xl border"
        style={{ borderColor: 'rgba(var(--theme-bg-mid-rgb), 0.14)' }}
      />
      <CardCornerFiligree className="top-1.5 left-1.5" />
      <CardCornerFiligree className="top-1.5 right-1.5 scale-x-[-1]" />
      <CardCornerFiligree className="bottom-1.5 left-1.5 scale-y-[-1]" />
      <CardCornerFiligree className="bottom-1.5 right-1.5 scale-x-[-1] scale-y-[-1]" />
    </div>
  );
}

