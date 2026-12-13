import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useWeddingSettings } from '../context/WeddingDataContext';
import { DEFAULT_WEDDING_SETTINGS, GalleryItem } from '../data/weddingData';
import { useInView } from '../lib/useInView';
import { GalleryKineticStrip } from './GalleryKineticStrip';
import { SmartImage } from './SmartImage';

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

export function GallerySection() {
  const settings = useWeddingSettings();

  // Pastikan array foto galeri selalu terisi penuh dari proyek (fallback aman bila Firestore kosong)
  const widePhotos: GalleryItem[] = useMemo(
    () =>
      settings.galleryWide && settings.galleryWide.length > 0
        ? settings.galleryWide
        : DEFAULT_WEDDING_SETTINGS.galleryWide,
    [settings.galleryWide]
  );

  const portraitPhotos: GalleryItem[] = useMemo(
    () =>
      settings.galleryPortraitGrid && settings.galleryPortraitGrid.length > 0
        ? settings.galleryPortraitGrid
        : DEFAULT_WEDDING_SETTINGS.galleryPortraitGrid,
    [settings.galleryPortraitGrid]
  );

  // Gabungan seluruh foto galeri untuk navigasi Lightbox Editorial
  const allItems: GalleryItem[] = useMemo(
    () => [...widePhotos, ...portraitPhotos],
    [widePhotos, portraitPhotos]
  );

  // Featured Hero Photo (berputar otomatis tiap 4 detik dengan crossfade + soft zoom 1.0 -> 1.06)
  const featuredSlides = useMemo(() => {
    const picked: Array<{ item: GalleryItem; lightboxIndex: number; posClass: string }> = [];
    const seenIds = new Set<string>();
    widePhotos.forEach((item, idx) => {
      picked.push({ item, lightboxIndex: idx, posClass: 'object-center' });
      seenIds.add(item.id);
    });

    const extraIds = ['grid-1', 'grid-4', 'grid-2'];
    extraIds.forEach((targetId) => {
      const pIdx = portraitPhotos.findIndex((g) => g.id === targetId);
      if (pIdx >= 0 && !seenIds.has(portraitPhotos[pIdx].id)) {
        seenIds.add(portraitPhotos[pIdx].id);
        picked.push({
          item: portraitPhotos[pIdx],
          lightboxIndex: widePhotos.length + pIdx,
          posClass: 'object-top',
        });
      }
    });

    return picked.length > 0
      ? picked
      : allItems.slice(0, 4).map((item, idx) => ({
          item,
          lightboxIndex: idx,
          posClass: 'object-top',
        }));
  }, [widePhotos, portraitPhotos, allItems]);

  // Pembagian 2 baris counter-scrolling (Baris 1 ke Kiri, Baris 2 ke Kanan)
  const { row1Items, row2Items } = useMemo(() => {
    const mid = Math.ceil(portraitPhotos.length / 2);
    const firstHalf = portraitPhotos.slice(0, mid).map((item, i) => ({
      item,
      lightboxIndex: widePhotos.length + i,
    }));
    const secondHalf = portraitPhotos.slice(mid).map((item, i) => ({
      item,
      lightboxIndex: widePhotos.length + mid + i,
    }));

    return {
      row1Items: firstHalf,
      row2Items: secondHalf.length > 0 ? secondHalf : firstHalf,
    };
  }, [widePhotos.length, portraitPhotos]);

  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [fadingIndex, setFadingIndex] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const touchStartXRef = useRef<number | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const isInView = useInView(sectionRef);

  // Pergantian otomatis Featured Hero Photo setiap 4 detik
  useEffect(() => {
    if (featuredSlides.length <= 1 || selectedIndex !== null || !isInView) return;
    const timer = window.setTimeout(() => {
      setFadingIndex(featuredIndex);
      setFeaturedIndex((featuredIndex + 1) % featuredSlides.length);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [featuredIndex, featuredSlides.length, selectedIndex, isInView]);

  const showNextPhoto = useCallback(() => {
    setSelectedIndex((prev) =>
      prev === null ? null : (prev + 1) % allItems.length
    );
  }, [allItems.length]);

  const showPrevPhoto = useCallback(() => {
    setSelectedIndex((prev) =>
      prev === null ? null : (prev - 1 + allItems.length) % allItems.length
    );
  }, [allItems.length]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null);
      if (e.key === 'ArrowRight') showNextPhoto();
      if (e.key === 'ArrowLeft') showPrevPhoto();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIndex, showNextPhoto, showPrevPhoto]);

  const handleLightboxTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleLightboxTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const diff = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(diff) > 40) {
      if (diff < 0) showNextPhoto();
      else showPrevPhoto();
    }
  };

  const activePhoto = selectedIndex !== null ? allItems[selectedIndex] : null;
  const activeFeatured = featuredSlides[featuredIndex] ?? featuredSlides[0];
  const isLightboxOpen = selectedIndex !== null;

  return (
    <section
      ref={sectionRef}
      aria-label="Galeri Foto"
      className="relative w-full max-w-none min-w-0 bg-white text-[var(--theme-text-dark)] pt-10 pb-16 overflow-x-clip opacity-100 visible"
    >
      {/* Judul Galeri Foto */}
      <h2 className="flex items-baseline justify-center gap-2.5 mb-6 px-4 opacity-100 visible">
        <span className="font-script text-[3.15rem] sm:text-[3.45rem] leading-none text-[var(--theme-primary)] inline-block">
          Galeri
        </span>
        <span className="font-display text-[30px] sm:text-[34px] font-semibold tracking-[0.06em] text-[var(--theme-primary)] leading-none inline-block">
          Foto
        </span>
      </h2>

      {/* 1. FEATURED HERO PHOTO — foto utuh 100% tanpa terpotong (object-contain) + latar buram ambient halus */}
      {activeFeatured && (
        <button
          type="button"
          onClick={() => setSelectedIndex(activeFeatured.lightboxIndex)}
          aria-label={`Perbesar foto unggulan ${activeFeatured.item.caption}`}
          className="group block w-[92%] mx-auto h-[260px] sm:h-[300px] relative overflow-hidden border border-[var(--theme-accent-soft)]/55 shadow-md mb-4 bg-[var(--theme-primary-dark)] opacity-100 visible focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)] cursor-pointer"
        >
          {featuredSlides.map((slide, idx) => {
            const isActive = idx === featuredIndex;
            return (
              <div
                key={slide.item.id}
                aria-hidden={!isActive}
                onTransitionEnd={(e) => {
                  if (e.target === e.currentTarget && !isActive) setFadingIndex(null);
                }}
                className={`absolute inset-0 transition-opacity duration-[900ms] ease-out ${
                  isActive ? 'opacity-100 z-[2]' : 'opacity-0 z-[1]'
                }`}
              >
                <SmartImage
                  src={slide.item.src}
                  alt={slide.item.alt}
                  fitMode={slide.item.fitMode ?? 'auto'}
                  alwaysContainInAuto
                  fallbackAspect={1.4}
                  objectPosition={slide.posClass}
                  wrapperClassName="w-full h-full relative overflow-hidden"
                  ambientClassName="opacity-75"
                  imgClassName={
                    isActive || idx === fadingIndex ? 'animate-featured-hero-zoom' : ''
                  }
                />
              </div>
            );
          })}

          {/* Kilau cahaya emas sampanye lembut melintas diagonal */}
          <div
            className="pointer-events-none absolute inset-0 z-[12] gallery-gold-shimmer"
            aria-hidden="true"
          />

          {/* Vignette tipis di tepi bawah */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[18%] z-[11] bg-gradient-to-t from-black/30 via-black/10 to-transparent"
            aria-hidden="true"
          />
        </button>
      )}

      {/* 2. DUAL-ROW COUNTER-SCROLLING GALLERY + 5-FASE MOSAIC SHATTER, VERTICAL MASONRY & ORBITAL RING */}
      <GalleryKineticStrip
        row1Items={row1Items}
        row2Items={row2Items}
        isLightboxOpen={isLightboxOpen}
        centerMonogram={`${(settings.groom?.shortName?.trim()?.[0] || 'A').toUpperCase()} & ${(
          settings.bride?.shortName?.trim()?.[0] || 'A'
        ).toUpperCase()}`}
        onSelectPhoto={setSelectedIndex}
      />

      {/* 3. MODAL LIGHTBOX EDITORIAL — latar kaca gelap buram, fade+zoom halus, swipe & crossfade mulus, nomor majalah */}
      <AnimatePresence>
        {activePhoto && selectedIndex !== null && (
          <motion.div
            key="editorial-lightbox-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
            role="dialog"
            aria-modal="true"
            aria-label="Pratinjau foto galeri editorial"
            className="fixed inset-0 z-[9999] dark-glass flex flex-col items-center justify-center px-5 py-6"
            onClick={() => setSelectedIndex(null)}
            onTouchStart={handleLightboxTouchStart}
            onTouchEnd={handleLightboxTouchEnd}
          >
            <motion.div
              key="editorial-lightbox-frame"
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
              className="relative w-full max-w-none md:max-w-[440px] flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full flex items-center justify-end mb-3">
                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  aria-label="Tutup foto"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="relative w-full h-[64svh] max-h-[560px] flex items-center justify-center overflow-hidden bg-[#120b0c]/90 border border-[var(--theme-accent-soft)]/45 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activePhoto.id}
                    src={activePhoto.src}
                    alt={activePhoto.alt}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    initial={{ opacity: 0, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.32, ease: EDITORIAL_EASE }}
                    className={`w-full h-full object-contain select-none ${
                      activePhoto.imgClass ?? ''
                    }`}
                  />
                </AnimatePresence>

                <button
                  type="button"
                  onClick={showPrevPhoto}
                  aria-label="Foto sebelumnya"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 hover:bg-[var(--theme-primary)]/90 border border-white/20 text-white flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={showNextPhoto}
                  aria-label="Foto berikutnya"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 hover:bg-[var(--theme-primary)]/90 border border-white/20 text-white flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 flex flex-col items-center text-center">
                <p className="font-serif-body italic text-[14px] text-white/85">
                  {activePhoto.caption}
                </p>
                <p className="mt-1.5 font-display font-light text-[15px] tracking-[0.28em] text-white/90 tabular-nums">
                  {padTwo(selectedIndex + 1)} / {padTwo(allItems.length)}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
