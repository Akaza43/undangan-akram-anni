import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useWeddingSettings } from '../context/WeddingDataContext';
import { useInView } from '../lib/useInView';
import { SmartImage } from './SmartImage';

export function LoveStorySection() {
  const settings = useWeddingSettings();
  const slides = settings.loveStorySlides;
  const [activeIndex, setActiveIndex] = useState(0);
  const safeActiveIndex = slides.length > 0 ? activeIndex % slides.length : 0;

  const dragStartX = useRef<number | null>(null);
  const pauseUntilRef = useRef<number>(0);

  // Bergeser otomatis mulus setiap 3 detik selama terlihat di layar
  const sectionRef = useRef<HTMLElement | null>(null);
  const isInView = useInView(sectionRef);

  useEffect(() => {
    if (slides.length <= 1 || !isInView) return;
    const timer = window.setInterval(() => {
      if (Date.now() < pauseUntilRef.current) return;
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [slides.length, isInView]);

  const goTo = (idx: number) => {
    pauseUntilRef.current = Date.now() + 4500;
    setActiveIndex((idx + slides.length) % slides.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    dragStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (dragStartX.current === null) return;
    const diff = e.changedTouches[0].clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(diff) > 32) {
      if (diff < 0) goTo(activeIndex + 1);
      else goTo(activeIndex - 1);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    dragStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch' || dragStartX.current === null) return;
    const diff = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(diff) > 36) {
      if (diff < 0) goTo(activeIndex + 1);
      else goTo(activeIndex - 1);
    }
  };

  const leftIndex =
    slides.length > 0 ? (safeActiveIndex - 1 + slides.length) % slides.length : 0;
  const rightIndex =
    slides.length > 0 ? (safeActiveIndex + 1) % slides.length : 0;

  const getCoverflowStyle = (idx: number) => {
    if (idx === safeActiveIndex) {
      return {
        transform: 'translate3d(0%, 0, 40px) rotateY(0deg) scale(1)',
        zIndex: 30,
        opacity: 1,
        shade: 0,
      };
    }
    if (idx === leftIndex) {
      return {
        transform: 'translate3d(-68%, 0, -80px) rotateY(42deg) scale(0.84)',
        zIndex: 20,
        opacity: 0.96,
        shade: 0.1,
      };
    }
    if (idx === rightIndex) {
      return {
        transform: 'translate3d(68%, 0, -80px) rotateY(-42deg) scale(0.84)',
        zIndex: 20,
        opacity: 0.96,
        shade: 0.1,
      };
    }
    return {
      transform: 'translate3d(0%, 0, -160px) rotateY(0deg) scale(0.7)',
      zIndex: 5,
      opacity: 0,
      shade: 0.2,
    };
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Love Story"
      className="relative w-full max-w-none min-w-0 pt-10 pb-6 flex flex-col items-center overflow-x-clip"
    >
      {/* Header "LOVE STORY" marun pekat #68131d dengan efek glow krem tipis (sama gaya & ketegasannya dengan Wedding Event) */}
      <motion.header
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-[88%] max-w-none md:max-w-[420px] mx-auto text-center px-3 py-2 mb-5"
      >
        <div
          className="pointer-events-none absolute -inset-x-4 -inset-y-2 rounded-full opacity-85"
          style={{
            background:
              'radial-gradient(ellipse 75% 70% at 50% 50%, rgba(250, 245, 237, 0.88) 0%, rgba(250, 245, 237, 0.38) 60%, transparent 100%)',
          }}
          aria-hidden="true"
        />
        <h2 className="relative z-10 font-display text-[28px] sm:text-[32px] font-semibold tracking-[0.22em] text-[var(--theme-primary)] uppercase leading-tight [text-shadow:0_0_16px_rgba(250,245,237,0.95),0_1px_6px_rgba(250,245,237,0.9)]">
          LOVE STORY
        </h2>
      </motion.header>

      {/* 3 Foto Melayang 3D Coverflow 1:1 — sudut tajam (rounded-none), rasio 3:4, bersih 100% tanpa caption/pita */}
      <div
        className="relative w-full max-w-none md:max-w-[440px] h-[270px] sm:h-[296px] flex items-center justify-center touch-pan-y select-none cursor-grab active:cursor-grabbing"
        style={{
          perspective: '1000px',
          perspectiveOrigin: '50% 50%',
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        <div
          className="relative w-full h-full flex items-center justify-center"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {slides.map((slide, idx) => {
            const slot = getCoverflowStyle(idx);
            const isCenter = idx === safeActiveIndex;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`Lihat foto Love Story ${idx + 1}`}
                style={{
                  transform: slot.transform,
                  zIndex: slot.zIndex,
                  opacity: slot.opacity,
                  // Kartu bergeser tiap 3 detik: lapisannya dipertahankan hanya selama seksi terlihat
                  willChange: isInView ? 'transform' : undefined,
                  transition:
                    'transform 750ms cubic-bezier(0.22, 1, 0.36, 1), opacity 600ms ease',
                }}
                className={`absolute w-[184px] sm:w-[198px] aspect-[3/4] rounded-none overflow-hidden bg-[#1e1514] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer ${
                  isCenter
                    ? 'shadow-[0_24px_48px_-8px_rgba(12,4,6,0.58)]'
                    : 'shadow-[0_16px_32px_-8px_rgba(12,4,6,0.42)]'
                }`}
              >
                <SmartImage
                  src={slide.src}
                  alt={slide.alt}
                  fitMode={slide.fitMode ?? 'auto'}
                  fallbackAspect={0.75}
                  objectPosition="object-top"
                  wrapperClassName="w-full h-full relative overflow-hidden pointer-events-none"
                />
                {/* Foto samping sedikit lebih gelap: opacity murni GPU, pengganti filter brightness */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 bg-black transition-opacity duration-[600ms]"
                  style={{ opacity: slot.shade }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Titik penanda halus di bawah 3 foto */}
      <div
        className="flex items-center justify-center gap-0.5 mt-2"
        role="tablist"
        aria-label="Pilih foto Love Story"
      >
        {slides.map((slide, idx) => {
          const active = idx === safeActiveIndex;
          return (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`Slide ${idx + 1}`}
              onClick={() => goTo(idx)}
              className="w-10 h-10 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-white rounded-full cursor-pointer"
            >
              <span
                className={`block rounded-full transition-all duration-300 ${
                  active
                    ? 'w-5 h-1.5 bg-[var(--theme-primary)] ring-1 ring-white/90'
                    : 'w-1.5 h-1.5 bg-white/80'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* 3 Kartu cerita kaca bening semi-transparan 1:1 (siluet rumah adat & pohon terlihat samar di balik kartu) */}
      <div className="w-[88%] max-w-none md:max-w-[420px] space-y-4 mt-3">
        {settings.loveStoryChapters.map((chapter, idx) => (
          <motion.article
            key={chapter.id}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{
              duration: 0.65,
              delay: idx * 0.08,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="rounded-2xl soft-glass border border-[var(--theme-accent-soft)]/45 shadow-lg px-5 py-5 text-center"
          >
            <h3 className="font-display text-[17px] font-bold tracking-[0.16em] text-[var(--theme-primary)] uppercase">
              {chapter.title}
            </h3>
            <p className="font-serif-body text-[14.5px] leading-[1.68] text-[var(--theme-text-dark)] mt-2">
              {chapter.story}
            </p>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
