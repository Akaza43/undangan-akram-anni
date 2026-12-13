import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { CinematicPreweddingSection } from './components/CinematicPreweddingSection';
import { ClosingFooterSection } from './components/ClosingFooterSection';
import { CoupleSection } from './components/CoupleSection';
import { FloatingScenicSections } from './components/FloatingScenicSections';
import { GallerySection } from './components/GallerySection';
import { HeroSection } from './components/HeroSection';
import { LiveStreamingSection } from './components/LiveStreamingSection';
import { MusicButton, MusicControllerHandle } from './components/MusicButton';
import { OpeningCover } from './components/OpeningCover';
import { RsvpSection } from './components/RsvpSection';
import { SaveTheDateSection } from './components/SaveTheDateSection';
import { WeddingEventSection } from './components/WeddingEventSection';
import { WishesSection } from './components/WishesSection';
import { WeddingDataProvider } from './context/WeddingDataContext';
import { useOffscreenSaver } from './lib/useInView';

// Panel Admin diunduh hanya di /admin, sehingga HP tamu tidak ikut memuatnya
const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel }))
);

const ADMIN_PATH = '/admin';
const GUEST_PATH = '/';

function isAdminRoute(): boolean {
  return window.location.pathname.replace(/\/+$/, '').toLowerCase() === ADMIN_PATH;
}

// Koreografi pembuka selesai sekitar 4,4 detik setelah dimulai
const OPENING_SHOW_MS = 4500;

function GuestInvitation() {
  const [isInvitationOpen, setIsInvitationOpen] = useState(false);
  const [isShowStarted, setIsShowStarted] = useState(false);
  const [isShowDone, setIsShowDone] = useState(false);
  const musicRef = useRef<MusicControllerHandle | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  useOffscreenSaver(mainRef);

  // Seksi di bawah layar baru digambar setelah animasi pembuka selesai atau begitu tamu menggulir,
  // supaya seluruh tenaga HP dipakai untuk animasinya.
  useEffect(() => {
    if (!isShowStarted) return;
    const finish = () => setIsShowDone(true);
    const timer = window.setTimeout(finish, OPENING_SHOW_MS);
    const scrollIntents = ['touchmove', 'wheel', 'keydown'] as const;
    scrollIntents.forEach((type) =>
      window.addEventListener(type, finish, { passive: true, once: true })
    );
    return () => {
      window.clearTimeout(timer);
      scrollIntents.forEach((type) => window.removeEventListener(type, finish));
    };
  }, [isShowStarted]);

  const handleOpenInvitation = () => {
    // Animasi pembuka dimulai bersama bunyi pertama lagu (ditunggu maksimal 1,5 detik)
    void Promise.resolve(musicRef.current?.start()).then(() => setIsShowStarted(true));
    setIsInvitationOpen(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <>
      <OpeningCover isOpen={isInvitationOpen} onOpen={handleOpenInvitation} />

      <div className="min-h-[100svh] w-full max-w-none min-w-0 bg-[var(--theme-bg)] md:bg-[var(--theme-bg-outer)] overflow-x-clip">
        {/* Penuh 100% di HP (<768px) ujung-ke-ujung, dan terpusat max 480px di layar lebar (>=768px) */}
        <main
          ref={mainRef}
          data-opening={isShowDone ? undefined : ''}
          data-paused={isShowStarted ? undefined : ''}
          className="relative w-full max-w-none min-w-0 md:max-w-[480px] md:mx-auto bg-[var(--theme-bg)] md:shadow-[0_0_54px_rgba(72,44,32,0.14)] overflow-x-clip"
        >
          <MusicButton ref={musicRef} visible={isInvitationOpen} />
          {/* 1. Pembuka (Hero): koreografi mulai saat Sampul Depan dibuka dan lagu berbunyi */}
          <HeroSection started={isShowStarted} />
          {/* 2. Profil Mempelai */}
          <CoupleSection />
          {/* 2.5 Cinematic Prewedding 9:16 */}
          <CinematicPreweddingSection />
          {/* 3. Save The Date */}
          <SaveTheDateSection />
          {/* 4. Wedding Event (Zona A Parallax) */}
          <WeddingEventSection />
          {/* 5. Live Streaming */}
          <LiveStreamingSection />
          {/* 6. Galeri Foto */}
          <GallerySection />
          {/* 7. Love Story, 8. Wedding Gift & Gift Confirm, 9. Wedding Guide (Zona B Parallax Bersama) */}
          <FloatingScenicSections />
          {/* 10. RSVP */}
          <RsvpSection />
          {/* 11. Ucapan & Doa */}
          <WishesSection />
          {/* 12. Penutup & Footer */}
          <ClosingFooterSection />
        </main>
      </div>
    </>
  );
}

export default function App() {
  const [isAdmin, setIsAdmin] = useState(isAdminRoute);

  useEffect(() => {
    const syncRoute = () => setIsAdmin(isAdminRoute());
    window.addEventListener('popstate', syncRoute);
    return () => window.removeEventListener('popstate', syncRoute);
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    const invitationTitle = document.title;
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    document.title = 'Panel Admin Undangan Akram & Anni';
    return () => {
      document.title = invitationTitle;
      robots.remove();
    };
  }, [isAdmin]);

  const handleViewInvitation = useCallback(() => {
    window.history.pushState({}, '', GUEST_PATH);
    setIsAdmin(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <WeddingDataProvider>
      {isAdmin ? (
        <Suspense fallback={<div className="min-h-[100dvh] bg-[#f8f5f0]" />}>
          <AdminPanel onClose={handleViewInvitation} />
        </Suspense>
      ) : (
        <GuestInvitation />
      )}
    </WeddingDataProvider>
  );
}
