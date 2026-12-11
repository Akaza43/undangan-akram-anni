import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WeddingConfigProvider, useWeddingConfig } from './context/WeddingConfigContext';
import { parseGuestNameFromUrl } from './utils/weddingHelpers';
import { bugisInstrument } from './utils/bugisInstrument';
import { ToastBanner, type ToastMessage } from './components/EditorialPrimitives';
import { CoverGate } from './components/CoverGate';
import {
  StabilizedVideoCanvas,
  type StabilizedVideoCanvasHandle,
} from './components/StabilizedVideoCanvas';
import { SectionCoupleQuote } from './components/SectionCoupleQuote';
import { SectionBrideGroom } from './components/SectionBrideGroom';
import { SectionSaveTheDate } from './components/SectionSaveTheDate';
import { SectionEventsAndLive } from './components/SectionEventsAndLive';
import { SectionGallery } from './components/SectionGallery';
import { SectionLoveStory } from './components/SectionLoveStory';
import { SectionWeddingGift } from './components/SectionWeddingGift';
import { SectionWishesRsvp } from './components/SectionWishesRsvp';
import { SectionClosingThankYou } from './components/SectionClosingThankYou';

// The admin panel is only downloaded when someone opens /admin, so guests get a much
// smaller, faster first load (especially on weak mobile signal).
const AdminDashboard = lazy(() =>
  import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

function AdminLoadingScreen() {
  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center bg-[var(--theme-bg-deep)] text-[var(--theme-accent-2)] font-display text-[13px] tracking-[0.2em] uppercase">
      Memuat Panel Admin…
    </div>
  );
}

function checkIsAdminPath(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '').toLowerCase();
  return normalized === '/admin' || normalized === '/akram-anni/admin';
}

function clearLegacyAdminPinStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const store of [window.localStorage, window.sessionStorage]) {
      const staleKeys: string[] = [];
      for (let i = 0; i < store.length; i++) {
        const key = store.key(i);
        if (!key) continue;
        // The old PIN lock kept its unlock flag here; admin login now goes through Firebase.
        if (key.includes('saoraja_admin_unlocked_')) {
          staleKeys.push(key);
        }
      }
      staleKeys.forEach((k) => store.removeItem(k));
    }
  } catch {
    // Ignore private mode storage errors
  }
}

function FloatingVinylMusicButton({
  isPlaying,
  musicLabel,
  onToggle,
}: {
  isPlaying: boolean;
  musicLabel: string;
  onToggle: () => void;
}) {
  return (
    <div className="fixed inset-x-0 bottom-5 z-40 pointer-events-none flex justify-center">
      <div className="w-full max-w-none lg:max-w-[430px] px-4 flex justify-start">
        <button
          type="button"
          onClick={onToggle}
          aria-label={isPlaying ? 'Jeda musik latar' : 'Putar musik latar'}
          title={musicLabel}
          style={{
            background: 'var(--theme-cta-gradient)',
            borderColor: 'var(--theme-accent-2)',
            boxShadow:
              '0 10px 28px rgba(0,0,0,0.6), 0 0 16px rgba(var(--theme-accent-1-rgb), 0.3)',
          }}
          className="pointer-events-auto relative w-12 h-12 rounded-full border-[1.5px] inline-flex items-center justify-center active:scale-95 transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-accent-2)]"
        >
          {/* Rotating Theme-Harmonized Vinyl Disc */}
          <svg
            aria-hidden="true"
            viewBox="0 0 44 44"
            fill="none"
            className="w-10 h-10 bugis-vinyl-spin"
            style={{ animationPlayState: isPlaying ? 'running' : 'paused' }}
          >
            {/* Outer vinyl grooves */}
            <circle
              cx="22"
              cy="22"
              r="19"
              style={{ fill: 'var(--theme-bg-deep)', stroke: 'var(--theme-accent-1)' }}
              strokeWidth="1"
              strokeOpacity="0.82"
            />
            <circle
              cx="22"
              cy="22"
              r="15.2"
              style={{ stroke: 'var(--theme-accent-1)' }}
              strokeWidth="0.65"
              strokeOpacity="0.4"
              strokeDasharray="10 4"
            />
            <circle
              cx="22"
              cy="22"
              r="11.8"
              style={{ stroke: 'var(--theme-accent-2)' }}
              strokeWidth="0.6"
              strokeOpacity="0.35"
              strokeDasharray="7 5"
            />

            {/* Metallic highlight sheen arc */}
            <path
              d="M9.5 14.5C12.2 10 16.8 7 22 7"
              style={{ stroke: 'var(--theme-accent-2)' }}
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeOpacity="0.7"
            />
            <path
              d="M34.5 29.5C31.8 34 27.2 37 22 37"
              style={{ stroke: 'var(--theme-accent-1)' }}
              strokeWidth="1.1"
              strokeLinecap="round"
              strokeOpacity="0.55"
            />

            {/* Center Record Label */}
            <circle
              cx="22"
              cy="22"
              r="7.5"
              style={{ fill: 'var(--theme-bg-light)', stroke: 'var(--theme-accent-2)' }}
              strokeWidth="1.1"
            />
            {/* Musical note glyph */}
            <path
              d="M21 25.2V18.6L25.6 17.6V23.8"
              style={{ stroke: 'var(--theme-text-light)' }}
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="19.6" cy="25.2" r="1.4" style={{ fill: 'var(--theme-accent-2)' }} />
            <circle cx="24.2" cy="23.8" r="1.4" style={{ fill: 'var(--theme-accent-2)' }} />
          </svg>

          {/* Subtle Diagonal Mute Slash When Paused */}
          {!isPlaying && (
            <span
              aria-hidden="true"
              className="absolute w-7 h-[2px] rounded-full bg-[var(--theme-accent-2)] shadow-[0_1px_4px_rgba(0,0,0,0.85)] -rotate-45 pointer-events-none"
            />
          )}
        </button>
      </div>
    </div>
  );
}

function TopScrollProgressRibbon() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const el = barRef.current;
      if (!el) return;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      el.style.transform = `scale3d(${ratio}, 1, 1)`;
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 z-40 h-[3px] pointer-events-none"
      style={{ backgroundColor: 'rgba(var(--theme-bg-deep-rgb), 0.35)' }}
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left will-change-transform"
        style={{
          transform: 'scale3d(0, 1, 1)',
          background: 'var(--theme-accent-gradient)',
          boxShadow: '0 0 10px rgba(var(--theme-accent-2-rgb), 0.7)',
        }}
      />
    </div>
  );
}

function RoyalBugisInvitationExperience({ onOpenAdmin }: { onOpenAdmin: () => void }) {
  const { config } = useWeddingConfig();
  const guestName = useMemo(() => parseGuestNameFromUrl(), []);

  const [isCoverOpen, setIsCoverOpen] = useState(true);
  const [shouldRenderCover, setShouldRenderCover] = useState(true);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const isGateOpen = !isCoverOpen;
  const videoPlayerRef = useRef<StabilizedVideoCanvasHandle | null>(null);
  const belowHeroRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Preserve streaming music engine preload, subscription & visibility auto-pause
  useEffect(() => {
    bugisInstrument.preload();
    const unsubscribe = bugisInstrument.subscribe((playing) => {
      setIsMusicPlaying(playing);
    });

    const handleVisibility = () => {
      if (document.hidden) bugisInstrument.pause();
    };
    const handlePageHide = () => {
      bugisInstrument.pause();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      bugisInstrument.pause();
    };
  }, []);

  // Explicitly ensure vertical scrolling is unlocked whenever Cover Gate is dismissed
  useEffect(() => {
    if (isCoverOpen === false) {
      document.documentElement.style.overflowY = 'auto';
      document.body.style.overflowY = 'auto';
      document.documentElement.style.height = 'auto';
      document.body.style.height = 'auto';

      const unmountTimer = window.setTimeout(() => {
        setShouldRenderCover(false);
      }, 780);

      return () => {
        window.clearTimeout(unmountTimer);
      };
    }

    document.documentElement.style.overflowY = 'auto';
    document.body.style.overflowY = 'auto';
    return () => {
      document.documentElement.style.overflowY = 'auto';
      document.body.style.overflowY = 'auto';
    };
  }, [isCoverOpen]);

  // Clear toast timeout on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, type });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  const handleOpenInvitation = useCallback(() => {
    if (!isCoverOpen) return;
    document.documentElement.style.overflowY = 'auto';
    document.body.style.overflowY = 'auto';
    document.documentElement.style.height = 'auto';
    document.body.style.height = 'auto';
    setIsCoverOpen(false);

    void bugisInstrument.start();
    videoPlayerRef.current?.playFromStart();
  }, [isCoverOpen]);

  const handleScrollUnlock = useCallback(() => {
    document.documentElement.style.overflowY = 'auto';
    document.body.style.overflowY = 'auto';
    document.documentElement.style.height = 'auto';
    document.body.style.height = 'auto';
  }, []);

  const handleScrollDownClick = useCallback(() => {
    document.documentElement.style.overflowY = 'auto';
    document.body.style.overflowY = 'auto';
    const target = belowHeroRef.current;
    if (target) {
      const top = target.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: window.innerHeight, behavior: 'smooth' });
    }
  }, []);

  const handleToggleMusic = useCallback(async () => {
    const playing = await bugisInstrument.toggle();
    showToast(playing ? `Memutar ${config.musicLabel}` : 'Musik latar dijeda.');
  }, [config.musicLabel, showToast]);

  return (
    <div
      className="min-h-[100dvh] h-auto w-full max-w-none m-0 p-0 bg-[var(--theme-bg-deep)] relative overflow-x-clip guest-protected"
      onDragStart={(e) => {
        if ((e.target as HTMLElement | null)?.tagName === 'IMG') {
          e.preventDefault();
        }
      }}
    >
      {/* Strict Edge-to-Edge Full Mobile/Tablet Layout (<1024px); Centered 430px Frame Only on Desktop (>=1024px) */}
      <main
        className="w-full max-w-none min-h-[100dvh] h-auto m-0 p-0 lg:max-w-[430px] lg:mx-auto relative overflow-x-clip bg-[var(--theme-bg-mid)] text-[var(--theme-text-light)] select-none lg:border-x lg:shadow-[0_0_80px_rgba(0,0,0,0.75)]"
        style={{ borderColor: 'rgba(var(--theme-accent-1-rgb), 0.35)' }}
      >
        {/* Swappable Couple Photo Cover Gate (Slides Up 500ms on Click, then unmounts cleanly) */}
        {shouldRenderCover && (
          <CoverGate
            config={config}
            guestName={guestName}
            isOpen={isGateOpen}
            onOpen={handleOpenInvitation}
          />
        )}

        {/* Section 1: Pure Native HD Hero Intro Video Player */}
        <StabilizedVideoCanvas
          ref={videoPlayerRef}
          config={config}
          isGateOpen={isGateOpen}
          onScrollUnlock={handleScrollUnlock}
          onScrollDownClick={handleScrollDownClick}
        />

        {/* Scrollable Invitation Sections (Sections 2–10) */}
        <div ref={belowHeroRef} className="relative w-full">
          {/* Section 2: Couple Feature Photo, Metallic Monogram & Sacred Quote */}
          <SectionCoupleQuote config={config} />

          {/* Section 3: Groom & Bride Profiles (Groom on Top, Bride Below) */}
          <SectionBrideGroom config={config} />

          {/* Section 4: Save the Date & Real-Time Countdown */}
          <SectionSaveTheDate config={config} onNotify={showToast} />

          {/* Section 5: Mappacci, Akad Nikah, Resepsi & Live Streaming Cards */}
          <div className="below-fold-section">
            <SectionEventsAndLive config={config} />
          </div>

          {/* Section 6: Our Gallery Full-Width Editorial Grid + Interactive Lightbox */}
          <div className="below-fold-section">
            <SectionGallery config={config} />
          </div>

          {/* Section 7: Love Story Chronological Timeline */}
          <div className="below-fold-section">
            <SectionLoveStory config={config} />
          </div>

          {/* Section 8: Wedding Gift (Amplop Digital & Kirim Kado) */}
          <div className="below-fold-section">
            <SectionWeddingGift config={config} onNotify={showToast} />
          </div>

          {/* Section 9: Wishes & RSVP (Firestore ucapan_rsvp) */}
          <div className="below-fold-section">
            <SectionWishesRsvp
              config={config}
              guestName={guestName}
              onNotify={showToast}
            />
          </div>

          {/* Section 10: Closing / Thank You Portrait & Subtle Footer Credit */}
          <div className="below-fold-section">
            <SectionClosingThankYou config={config} onOpenAdmin={onOpenAdmin} />
          </div>
        </div>
      </main>

      {/* Top Razor-Thin Metallic Scroll Progress Ribbon + Floating Vinyl Control */}
      {isGateOpen && <TopScrollProgressRibbon />}
      {isGateOpen && (
        <FloatingVinylMusicButton
          isPlaying={isMusicPlaying}
          musicLabel={config.musicLabel}
          onToggle={handleToggleMusic}
        />
      )}

      <ToastBanner toast={toast} raised />
    </div>
  );
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  useEffect(() => {
    clearLegacyAdminPinStorage();
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const isAdminRoute = checkIsAdminPath(pathname);

  const handleOpenAdmin = useCallback(() => {
    const targetPath = pathname.toLowerCase().startsWith('/akram-anni')
      ? '/akram-anni/admin'
      : '/admin';
    window.history.pushState({}, '', targetPath);
    setPathname(targetPath);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  const handleViewWebsite = useCallback(() => {
    const targetPath = pathname.toLowerCase().startsWith('/akram-anni')
      ? '/akram-anni/'
      : '/';
    window.history.pushState({}, '', targetPath);
    setPathname(targetPath);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  return (
    <WeddingConfigProvider>
      {isAdminRoute ? (
        <Suspense fallback={<AdminLoadingScreen />}>
          <AdminDashboard onViewWebsite={handleViewWebsite} />
        </Suspense>
      ) : (
        <RoyalBugisInvitationExperience onOpenAdmin={handleOpenAdmin} />
      )}
    </WeddingConfigProvider>
  );
}
