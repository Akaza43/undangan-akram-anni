import type { ReactNode } from 'react';

interface RoyalGoldFrameSectionProps {
  id: string;
  ariaLabel: string;
  children: ReactNode;
  className?: string;
}

function BugisCornerFlourish({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 36"
      fill="none"
      className={`pointer-events-none absolute w-7 h-7 sm:w-8 sm:h-8 text-[var(--theme-accent-1)] ${className}`}
    >
      {/* Outer corner bracket */}
      <path
        d="M2 22V6C2 3.79086 3.79086 2 6 2H22"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Sulapa Eppa corner diamond */}
      <polygon
        points="11,5 16,11 11,17 6,11"
        style={{ fill: 'var(--theme-accent-1)' }}
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <circle cx="11" cy="11" r="1.6" style={{ fill: 'var(--theme-accent-2)' }} />
    </svg>
  );
}

/**
 * Undistorted Theme-Aware Royal Frame for Tall Multi-Card Sections (Events, Love Story, Wishes/RSVP).
 * Uses repeating woven gradient pattern + inset double metallic borders driven 100% by :root theme variables.
 */
export function RoyalGoldFrameSection({
  id,
  ariaLabel,
  children,
  className = '',
}: RoyalGoldFrameSectionProps) {
  return (
    <section
      id={id}
      aria-label={ariaLabel}
      className={`relative w-full bugis-tenun-weave overflow-x-clip ${className}`}
    >
      {/* Subtle Top & Bottom Atmospheric Vignettes (pointer-events-none) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-14"
        style={{
          background:
            'linear-gradient(180deg, rgba(var(--theme-bg-deep-rgb), 0.72) 0%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-14"
        style={{
          background:
            'linear-gradient(0deg, rgba(var(--theme-bg-deep-rgb), 0.78) 0%, transparent 100%)',
        }}
      />

      {/* Undistorted Inset Double Frame + 4 Bugis Corner Flourishes Anchored at All 4 Corners */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 sm:inset-4 border-2 rounded-xl"
        style={{
          borderColor: 'rgba(var(--theme-accent-1-rgb), 0.8)',
          boxShadow: 'inset 0 0 24px rgba(var(--theme-accent-1-rgb), 0.14)',
        }}
      >
        <div
          className="pointer-events-none absolute inset-1.5 border rounded-[8px]"
          style={{ borderColor: 'rgba(var(--theme-accent-2-rgb), 0.36)' }}
        />
        <BugisCornerFlourish className="top-1.5 left-1.5" />
        <BugisCornerFlourish className="top-1.5 right-1.5 scale-x-[-1]" />
        <BugisCornerFlourish className="bottom-1.5 left-1.5 scale-y-[-1]" />
        <BugisCornerFlourish className="bottom-1.5 right-1.5 scale-x-[-1] scale-y-[-1]" />
      </div>

      {/* Strict Safe Padding Container Inside the Metallic Border */}
      <div className="relative z-10 w-full px-7 py-14 overflow-x-clip">
        {children}
      </div>
    </section>
  );
}
