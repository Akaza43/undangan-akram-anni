import type { CSSProperties } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { MediaFitMode } from '../data/weddingData';
import { createSoftCopy } from '../lib/softCopy';

// Cache rasio alami foto di memori agar pergantian slide berikutnya langsung 0ms tanpa kedipan
const naturalAspectCache = new Map<string, number>();

export function computeNeedsAmbientContain(
  imgRatio: number | null,
  boxRatio: number,
  fitMode: MediaFitMode = 'auto',
  alwaysContainInAuto = false
): boolean {
  if (fitMode === 'cover') return false;
  if (alwaysContainInAuto) return true;
  if (!imgRatio || !Number.isFinite(imgRatio) || imgRatio <= 0) return false;
  if (!Number.isFinite(boxRatio) || boxRatio <= 0) return false;
  const divergence = Math.max(imgRatio / boxRatio, boxRatio / imgRatio);
  return divergence > 1.38;
}

export function probeImageAspectRatio(src: string): Promise<number | null> {
  if (!src) return Promise.resolve(null);
  const cached = naturalAspectCache.get(src);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        const ratio = img.naturalWidth / img.naturalHeight;
        naturalAspectCache.set(src, ratio);
        resolve(ratio);
      } else {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

interface SmartImageProps {
  src: string;
  alt: string;
  fitMode?: MediaFitMode;
  fallbackAspect?: number;
  alwaysContainInAuto?: boolean;
  objectPosition?: string;
  wrapperClassName?: string;
  imgClassName?: string;
  ambientClassName?: string;
  imgStyle?: CSSProperties;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  ariaHidden?: boolean;
  /** Matikan bila induk sudah punya transisi sendiri (mis. crossfade Cinematic). */
  fadeIn?: boolean;
}

const CINEMA_AMBIENT = { blurPx: 60, brightness: 0.18, saturate: 1.25 };
const PLAIN_AMBIENT = { blurPx: 24, brightness: 0.5, saturate: 1 };

const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1200;
const MAX_DECODE_WAIT_MS = 500;

/**
 * Penampil foto Smart Auto-Fit (0% terpotong & 0% celah kosong):
 * - Jika mode 'auto' dan rasio foto berbeda jauh dari wadah (misal foto landscape di wadah 9:16),
 *   menampilkan foto UTUH (object-contain) di atas lapisan buram gelap foto yang sama.
 * - Jika rasio foto sesuai atau mode 'cover', mengisi penuh wadah dengan fokus wajah aman (object-top).
 */
export function SmartImage({
  src,
  alt,
  fitMode = 'auto',
  fallbackAspect = 0.62,
  alwaysContainInAuto = false,
  objectPosition = 'object-top',
  wrapperClassName = 'w-full h-full relative overflow-hidden',
  imgClassName = '',
  ambientClassName = '',
  imgStyle,
  loading = 'lazy',
  fetchPriority,
  ariaHidden = false,
  fadeIn = true,
}: SmartImageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgRatio, setImgRatio] = useState<number | null>(
    () => naturalAspectCache.get(src) ?? null
  );
  const [boxRatio, setBoxRatio] = useState<number>(fallbackAspect);
  const [isRevealed, setIsRevealed] = useState(false);
  const [softCopy, setSoftCopy] = useState<string | null>(null);
  const [needsCssBlur, setNeedsCssBlur] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const useContainAmbient = computeNeedsAmbientContain(
    imgRatio,
    boxRatio,
    fitMode,
    alwaysContainInAuto
  );
  const useCinemaBackdrop = useContainAmbient && !alwaysContainInAuto;
  const isWiderThanBox = imgRatio !== null ? imgRatio >= boxRatio : true;

  const syncLoadedImage = useCallback(() => {
    const img = imgRef.current;
    if (!img?.complete || img.naturalWidth === 0 || img.naturalHeight === 0) return;
    const ratio = img.naturalWidth / img.naturalHeight;
    naturalAspectCache.set(src, ratio);
    setImgRatio(ratio);
    // Dekode dulu, baru dimunculkan, supaya tidak ada bidang kosong di tengah transisi
    const reveal = () => {
      if (imgRef.current === img) setIsRevealed(true);
    };
    // Foto layar pertama (sampul) tidak boleh menunggu apa pun
    if (fetchPriority === 'high') {
      reveal();
      return;
    }
    // Antrean dekode di HP lemah bisa panjang, jadi menunggunya dibatasi
    window.setTimeout(reveal, MAX_DECODE_WAIT_MS);
    img.decode().then(reveal, reveal);
  }, [src, fetchPriority]);

  useEffect(() => {
    setImgRatio(naturalAspectCache.get(src) ?? null);
    setIsRevealed(false);
    setRetryCount(0);
    setHasFailed(false);
    syncLoadedImage();
  }, [src, syncLoadedImage]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        setBoxRatio(el.clientWidth / el.clientHeight);
      }
    };
    measure();

    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const box = containerRef.current;
    if (!useContainAmbient || imgRatio === null || !isRevealed || !box) return;
    let active = true;
    const displayedWidth = Math.max(box.clientWidth, box.clientHeight * imgRatio);
    void createSoftCopy(
      src,
      imgRatio,
      displayedWidth,
      useCinemaBackdrop ? CINEMA_AMBIENT : PLAIN_AMBIENT
    ).then((copy) => {
      if (!active) return;
      setSoftCopy(copy);
      setNeedsCssBlur(copy === null);
    });
    return () => {
      active = false;
    };
  }, [useContainAmbient, useCinemaBackdrop, imgRatio, isRevealed, src]);

  // Jaringan HP sempat putus: coba muat ulang, lalu tampilkan apa adanya bila tetap gagal
  const [hasFailed, setHasFailed] = useState(false);
  useEffect(() => {
    if (!hasFailed) return;
    const isEmbedded = src.startsWith('data:') || src.startsWith('blob:');
    if (isEmbedded || retryCount >= MAX_RETRIES) {
      setIsRevealed(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setHasFailed(false);
      setRetryCount((n) => n + 1);
    }, RETRY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [hasFailed, retryCount, src]);

  const ambientSrc = softCopy ?? (needsCssBlur ? src : null);
  const cssBlurClass = useCinemaBackdrop
    ? 'blur-[60px] brightness-[0.18] saturate-125'
    : 'blur-xl brightness-50';

  return (
    <div
      ref={containerRef}
      className={`${wrapperClassName}${
        useCinemaBackdrop ? ' bg-[#0c0a09] flex items-center justify-center' : ''
      }`}
      aria-hidden={ariaHidden || undefined}
    >
      {useContainAmbient && ambientSrc && (
        <img
          src={ambientSrc}
          alt=""
          aria-hidden="true"
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          className={`absolute inset-0 w-full h-full object-cover pointer-events-none select-none ${
            useCinemaBackdrop ? 'scale-125' : 'scale-110'
          } ${softCopy ? '' : cssBlurClass} ${ambientClassName}`}
        />
      )}

      {useCinemaBackdrop && (
        <div
          className="pointer-events-none absolute inset-0 z-[5] bg-gradient-to-b from-black/75 via-transparent to-black/75"
          aria-hidden="true"
        />
      )}

      <div
        className={`${fadeIn ? 'smart-image-reveal' : ''} ${isRevealed ? 'is-revealed' : ''} ${
          useCinemaBackdrop
            ? 'relative z-10 w-full h-full flex items-center justify-center'
            : 'relative w-full h-full'
        }`}
      >
        <img
          key={retryCount}
          ref={imgRef}
          src={src}
          alt={ariaHidden ? '' : alt}
          onLoad={syncLoadedImage}
          onError={() => setHasFailed(true)}
          loading={loading}
          fetchPriority={fetchPriority}
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          style={imgStyle}
          className={
            useCinemaBackdrop
              ? `object-contain ${
                  isWiderThanBox ? 'w-full h-auto' : 'h-full w-auto'
                } max-w-full max-h-full block shadow-[0_12px_40px_rgba(0,0,0,0.65)] ${imgClassName}`
              : useContainAmbient
                ? `w-full h-full object-contain block ${imgClassName}`
                : `w-full h-full object-cover ${objectPosition} block ${imgClassName}`
          }
        />
      </div>
    </div>
  );
}
