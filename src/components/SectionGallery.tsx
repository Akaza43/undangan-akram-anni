import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import {
  ASSET_PATHS,
  PUBLIC_MEDIA_ASSETS,
  resolveSectionBackgroundStyle,
  type WeddingData,
} from '../data/weddingData';
import { bugisInstrument } from '../utils/bugisInstrument';
import {
  RoyalLightFrameOverlay,
  SulapaEppaCrest,
  SulapaEppaDivider,
} from './BugisRevealAndOrnaments';
import { LuxuryReveal, type LuxuryRevealVariant } from './LuxuryReveal';

const GALLERY_GRID_VARIANTS: LuxuryRevealVariant[] = [
  'flip-3d-left',
  'flip-3d-right',
  'silk-iris-bloom',
  'diagonal-left',
  'diagonal-right',
  'curtain-unmask-x',
];

interface SectionGalleryProps {
  config: WeddingData;
}

const DEFAULT_GALLERY_FALLBACKS = [
  ASSET_PATHS.galleryWide,
  ASSET_PATHS.fotoPria,
  ASSET_PATHS.fotoWanita,
  ASSET_PATHS.galleryCloseup,
  ASSET_PATHS.storyLamaran,
  ASSET_PATHS.fotoCover,
];

export function SectionGallery({ config }: SectionGalleryProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const galleryVideoRef = useRef<HTMLVideoElement | null>(null);

  const customGalleryVideoUrl = config.weddingMedia?.galleryVideoUrl?.trim() || '';
  const preferredGalleryVideoUrl =
    customGalleryVideoUrl || PUBLIC_MEDIA_ASSETS.introVideo.primary;
  const [videoSrc, setVideoSrc] = useState<string>(preferredGalleryVideoUrl);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    setVideoFailed(false);
    setVideoSrc(preferredGalleryVideoUrl);
  }, [preferredGalleryVideoUrl]);

  const items = useMemo(() => {
    return config.gallery.map((item, idx) => {
      const fallbackSrc = DEFAULT_GALLERY_FALLBACKS[idx % DEFAULT_GALLERY_FALLBACKS.length];
      const resolvedSrc = failedIds[item.id] ? fallbackSrc : item.src || fallbackSrc;
      return {
        ...item,
        resolvedSrc,
      };
    });
  }, [config.gallery, failedIds]);

  const total = items.length;
  const isLightboxOpen = activeIndex !== null && total > 0;
  const activeItem = isLightboxOpen ? items[activeIndex % total] : null;

  const handleClose = useCallback(() => {
    setActiveIndex(null);
    setZoomLevel(1);
  }, []);

  const handlePrev = useCallback(() => {
    setZoomLevel(1);
    setActiveIndex((prev) => {
      if (prev === null || total === 0) return null;
      return (prev - 1 + total) % total;
    });
  }, [total]);

  const handleNext = useCallback(() => {
    setZoomLevel(1);
    setActiveIndex((prev) => {
      if (prev === null || total === 0) return null;
      return (prev + 1) % total;
    });
  }, [total]);

  const handleZoomIn = useCallback(() => {
    setZoomLevel((prev) => Math.min(3, Number((prev + 0.5).toFixed(1))));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoomLevel((prev) => Math.max(1, Number((prev - 0.5).toFixed(1))));
  }, []);

  const handleResetZoom = useCallback(() => {
    setZoomLevel(1);
  }, []);

  const handleToggleDoubleZoom = useCallback(() => {
    setZoomLevel((prev) => (prev > 1 ? 1 : 2));
  }, []);

  useEffect(() => {
    if (!isLightboxOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
      else if (e.key === 'ArrowLeft') handlePrev();
      else if (e.key === 'ArrowRight') handleNext();
      else if (e.key === '+' || e.key === '=') handleZoomIn();
      else if (e.key === '-' || e.key === '_') handleZoomOut();
      else if (e.key === '0') handleResetZoom();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    handleClose,
    handleNext,
    handlePrev,
    handleResetZoom,
    handleZoomIn,
    handleZoomOut,
    isLightboxOpen,
  ]);

  const videoPoster =
    items[0]?.resolvedSrc ||
    config.featurePhoto ||
    config.coverPhoto ||
    ASSET_PATHS.galleryWide;

  const handleVideoPlay = () => {
    const el = galleryVideoRef.current;
    if (!el) return;
    const allVideos = document.querySelectorAll('video');
    allVideos.forEach((vid) => {
      if (vid !== el && vid.controls && !vid.paused) {
        vid.pause();
      }
    });
    if (!el.muted && el.volume > 0) {
      bugisInstrument.pause();
    }
  };

  const handleVideoVolumeChange = () => {
    const el = galleryVideoRef.current;
    if (el && !el.paused && !el.muted && el.volume > 0) {
      bugisInstrument.pause();
    }
  };

  const handleVideoError = () => {
    if (videoSrc !== PUBLIC_MEDIA_ASSETS.introVideo.primary) {
      setVideoSrc(PUBLIC_MEDIA_ASSETS.introVideo.primary);
    } else if (videoSrc !== PUBLIC_MEDIA_ASSETS.introVideo.fallback) {
      setVideoSrc(PUBLIC_MEDIA_ASSETS.introVideo.fallback);
    } else {
      setVideoFailed(true);
    }
  };

  const hasClosingWidePhoto = items.length > 0 && items.length % 2 === 1;
  const bg = resolveSectionBackgroundStyle(config, 'light-saoraja');

  return (
    <section
      id="our-gallery"
      aria-label="Galeri Video dan Foto Mempelai"
      className="relative w-full px-6 py-16 bg-cover bg-center overflow-x-clip"
      style={{
        backgroundColor: bg.backgroundColor,
        backgroundImage: bg.backgroundImage,
      }}
    >
      {/* Royal Silk Brocade & Sulapa Eppa Geometric Lattice Veil */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bugis-gallery-brocade"
      />

      {/* Architectural Double Frame & 4 Bugis Corner Filigrees */}
      <RoyalLightFrameOverlay />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(var(--theme-accent-1-rgb), 0.8) 50%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(var(--theme-accent-1-rgb), 0.8) 50%, transparent 100%)',
        }}
      />

      <div className="relative z-10 w-full space-y-6">
        {/* Heading */}
        <div className="text-center space-y-2">
          <LuxuryReveal variant="kinetic-blur-rise">
            <SulapaEppaCrest className="mb-1.5" />
            <h2 className="font-script text-[34px] sm:text-[36px] leading-[1.15] text-[var(--theme-bg-mid)]">
              {config.gallerySection.heading}
            </h2>
          </LuxuryReveal>

          <LuxuryReveal variant="gold-line-draw" delayMs={80}>
            <SulapaEppaDivider />
          </LuxuryReveal>

          {config.gallerySection.subtitle && (
            <LuxuryReveal variant="tracking-expand" delayMs={140}>
              <p className="font-serif italic text-[15px] sm:text-[16px] text-[var(--theme-surface-text)] pt-0.5">
                {config.gallerySection.subtitle}
              </p>
            </LuxuryReveal>
          )}
        </div>

        {/* Couple Video Spotlight + Full-Width Uncropped Editorial Gallery Grid */}
        <div className="w-full space-y-3">
          <LuxuryReveal variant="royal-arch-unveil" durationMs={1080} className="w-full">
            <div
              style={{
                borderColor: 'rgba(var(--theme-accent-1-rgb), 0.8)',
                backgroundColor: 'var(--theme-bg-deep)',
                boxShadow: '0 14px 34px rgba(var(--theme-bg-deep-rgb), 0.24)',
              }}
              className="relative w-full rounded-2xl overflow-hidden border gold-sheen"
            >
              {!videoFailed ? (
                <video
                  ref={galleryVideoRef}
                  key={videoSrc}
                  src={videoSrc}
                  poster={videoPoster}
                  controls
                  playsInline
                  preload="none"
                  onPlay={handleVideoPlay}
                  onVolumeChange={handleVideoVolumeChange}
                  onError={handleVideoError}
                  aria-label={`Video momen bahagia ${config.coupleShort}`}
                  className="w-full h-auto max-h-[540px] object-contain mx-auto block bg-[var(--theme-bg-deep)]"
                />
              ) : (
                <img
                  src={videoPoster}
                  alt={`Potret ${config.coupleShort}`}
                  loading="lazy"
                  draggable={false}
                  className="w-full h-auto max-h-[460px] object-contain mx-auto block select-none"
                />
              )}

              <div
                className="border-t px-4 py-2.5 flex items-center justify-between gap-2 bg-[var(--theme-bg-deep)]"
                style={{ borderColor: 'rgba(var(--theme-accent-1-rgb), 0.32)' }}
              >
                <p className="font-serif italic text-[14px] text-[var(--theme-text-light)]">
                  Video Momen Bahagia · {config.coupleShort}
                </p>
                <span className="font-display text-[10.5px] font-semibold tracking-[0.16em] uppercase text-[var(--theme-accent-2)]">
                  {config.weddingDateShort}
                </span>
              </div>
            </div>
          </LuxuryReveal>

          {/* 2-Column Uniform Portrait Adaptive Photo Grid (Zero Empty Gaps) */}
          {items.length > 0 && (
            <div className="grid grid-cols-2 gap-3 w-full">
              {items.map((photo, idx) => {
                const isClosingWide = hasClosingWidePhoto && idx === items.length - 1;
                const gridVariant: LuxuryRevealVariant = isClosingWide
                  ? 'royal-arch-unveil'
                  : GALLERY_GRID_VARIANTS[idx % GALLERY_GRID_VARIANTS.length];

                return (
                  <LuxuryReveal
                    key={photo.id}
                    variant={gridVariant}
                    delayMs={(idx % 4) * 90}
                    durationMs={isClosingWide ? 1040 : 860}
                    className={isClosingWide ? 'col-span-2 w-full' : 'w-full'}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setZoomLevel(1);
                        setActiveIndex(idx);
                      }}
                      aria-label={`Lihat foto: ${photo.caption}`}
                      style={{
                        borderColor: 'rgba(var(--theme-accent-1-rgb), 0.75)',
                        backgroundColor: 'var(--theme-bg-deep)',
                        boxShadow: '0 10px 24px rgba(var(--theme-bg-deep-rgb), 0.18)',
                      }}
                      className={`group relative block w-full rounded-2xl overflow-hidden border active:scale-[0.98] transition-transform duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-bg-mid)] ${
                        isClosingWide ? 'aspect-[4/3]' : 'aspect-[3/4]'
                      }`}
                    >
                      <img
                        src={photo.resolvedSrc}
                        alt={photo.alt}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedIds((prev) =>
                            prev[photo.id] ? prev : { ...prev, [photo.id]: true }
                          )
                        }
                        className="w-full h-full object-cover object-[50%_28%] block transition-transform duration-500 group-hover:scale-[1.03] select-none"
                      />
                    </button>
                  </LuxuryReveal>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Full-Screen Interactive Lightbox Modal */}
      {isLightboxOpen && activeItem && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Galeri Foto"
          onClick={handleClose}
          style={{ backgroundColor: 'rgba(var(--theme-bg-deep-rgb), 0.96)' }}
          className="fixed inset-0 z-[70] lightbox-backdrop-in flex flex-col justify-between p-4 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[560px] mx-auto flex items-center justify-between gap-2"
          >
            <span className="font-display text-[13px] font-semibold tracking-[0.22em] text-[var(--theme-accent-2)] tabular-nums shrink-0">
              {activeIndex + 1} / {total}
            </span>

            {/* Zoom In / Zoom Out Controls */}
            <div
              className="flex items-center gap-1 rounded-full border p-1"
              style={{
                backgroundColor: 'var(--theme-bg-mid)',
                borderColor: 'rgba(var(--theme-accent-1-rgb), 0.72)',
              }}
            >
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoomLevel <= 1}
                aria-label="Perkecil foto (Zoom Out)"
                className="w-9 h-9 rounded-full text-[var(--theme-accent-2)] hover:text-[var(--theme-text-light)] disabled:opacity-40 inline-flex items-center justify-center transition-opacity cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleResetZoom}
                disabled={zoomLevel === 1}
                aria-label="Kembalikan ukuran normal"
                className="px-2 h-9 rounded-full font-display text-[11px] font-bold tracking-[0.08em] text-[var(--theme-text-light)] disabled:opacity-75 inline-flex items-center gap-1 cursor-pointer tabular-nums"
              >
                <span>{Math.round(zoomLevel * 100)}%</span>
                {zoomLevel > 1 && <RotateCcw className="w-3 h-3 text-[var(--theme-accent-2)]" aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoomLevel >= 3}
                aria-label="Perbesar foto (Zoom In)"
                className="w-9 h-9 rounded-full text-[var(--theme-accent-2)] hover:text-[var(--theme-text-light)] disabled:opacity-40 inline-flex items-center justify-center transition-opacity cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Tutup galeri"
              style={{
                backgroundColor: 'var(--theme-bg-mid)',
                borderColor: 'rgba(var(--theme-accent-1-rgb), 0.8)',
              }}
              className="w-11 h-11 rounded-full border text-[var(--theme-text-light)] hover:brightness-115 active:scale-95 inline-flex items-center justify-center transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--theme-accent-2)] shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="my-auto w-full max-w-[560px] mx-auto flex flex-col items-center justify-center py-3"
          >
            <div
              key={`${activeItem.id}-${activeIndex}`}
              className="lightbox-image-in flex flex-col items-center w-full"
            >
              <div
                className={`relative rounded-2xl border shadow-[0_24px_60px_rgba(0,0,0,0.75)] bg-[var(--theme-bg-deep)] touch-pan-x touch-pan-y pinch-zoom ${
                  zoomLevel > 1
                    ? 'overflow-auto max-w-[92vw] max-h-[68dvh]'
                    : 'overflow-hidden max-w-full'
                }`}
                style={{
                  borderColor: 'rgba(var(--theme-accent-1-rgb), 0.72)',
                  touchAction: 'pan-x pan-y pinch-zoom',
                }}
              >
                <img
                  src={activeItem.resolvedSrc}
                  alt={activeItem.alt}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  onDoubleClick={handleToggleDoubleZoom}
                  style={{
                    height: zoomLevel > 1 ? `${Math.round(62 * zoomLevel)}dvh` : undefined,
                    maxHeight: zoomLevel > 1 ? 'none' : '68dvh',
                    maxWidth: zoomLevel > 1 ? 'none' : '100%',
                    cursor: zoomLevel > 1 ? 'zoom-out' : 'zoom-in',
                    touchAction: 'pan-x pan-y pinch-zoom',
                  }}
                  className="w-auto object-contain block select-none transition-all duration-200"
                />
              </div>

              {activeItem.caption && (
                <p className="mt-3.5 font-serif italic text-[15px] sm:text-[16px] text-[var(--theme-text-light)] text-center max-w-[340px]">
                  {activeItem.caption}
                </p>
              )}
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[520px] mx-auto flex items-center justify-center gap-4 pb-2"
          >
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Foto sebelumnya"
              style={{
                backgroundColor: 'var(--theme-bg-mid)',
                borderColor: 'rgba(var(--theme-accent-1-rgb), 0.8)',
              }}
              className="min-w-[110px] min-h-[48px] px-5 rounded-full border text-[var(--theme-accent-2)] hover:brightness-115 hover:text-[var(--theme-text-light)] active:scale-95 transition-all inline-flex items-center justify-center gap-1.5 text-sm font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--theme-accent-2)]"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Foto berikutnya"
              style={{
                backgroundColor: 'var(--theme-bg-mid)',
                borderColor: 'rgba(var(--theme-accent-1-rgb), 0.8)',
              }}
              className="min-w-[110px] min-h-[48px] px-5 rounded-full border text-[var(--theme-accent-2)] hover:brightness-115 hover:text-[var(--theme-text-light)] active:scale-95 transition-all inline-flex items-center justify-center gap-1.5 text-sm font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--theme-accent-2)]"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
