import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GalleryItem } from '../data/weddingData';
import { useInView } from '../lib/useInView';
import { BugisOrbitalMedallion } from './BugisOrbitalMedallion';

interface StripItemEntry {
  item: GalleryItem;
  lightboxIndex: number;
}

interface GalleryKineticStripProps {
  row1Items: StripItemEntry[];
  row2Items: StripItemEntry[];
  isLightboxOpen: boolean;
  centerMonogram?: string;
  onSelectPhoto: (lightboxIndex: number) => void;
}

type StripPhase =
  | 'normal'
  | 'shatterToVertical'
  | 'vertical'
  | 'shatterToOrbital'
  | 'orbital'
  | 'returnToNormal';

const PHASE_DURATION_MS: Record<StripPhase, number> = {
  normal: 9000,
  shatterToVertical: 2200,
  vertical: 9000,
  shatterToOrbital: 2150,
  orbital: 9000,
  returnToNormal: 3400,
};

const NEXT_PHASE: Record<StripPhase, StripPhase> = {
  normal: 'shatterToVertical',
  shatterToVertical: 'vertical',
  vertical: 'shatterToOrbital',
  shatterToOrbital: 'orbital',
  orbital: 'returnToNormal',
  returnToNormal: 'normal',
};

const SHIMMER_GROUPS = 4;
const SHIMMER_STEP_MS = 2125;

interface MosaicTileDescriptor {
  id: number;
  col: number;
  row: number;
  tx: number;
  ty: number;
  tz: number;
  rx: string;
  ry: string;
  rz: string;
  deg: number;
  delayOut: number;
  objectPos: string;
}

const MOSAIC_GRID_TILES: MosaicTileDescriptor[] = Array.from({ length: 24 }, (_, idx) => {
  const col = idx % 6;
  const row = Math.floor(idx / 6);
  const normX = col - 2.5;
  const normY = row - 1.5;
  const tx = Math.round(normX * 36 + Math.sin(idx * 1.7) * 16);
  const ty = Math.round(normY * 32 + Math.cos(idx * 2.1) * 14);
  const tz = ((idx % 3) - 1) * 20;
  const rx = ((idx % 2 === 0 ? 1 : -1) * (0.55 + (idx % 4) * 0.14)).toFixed(2);
  const ry = (((col + row) % 2 === 0 ? 1 : -1) * (0.62 + (idx % 3) * 0.16)).toFixed(2);
  const rz = (((idx % 5) - 2) * 0.18).toFixed(2);
  const deg = (idx % 2 === 0 ? 1 : -1) * (14 + (idx % 4) * 5);
  const delayOut = 15 + ((col * 29 + row * 47) % 12) * 15;
  const posX = col % 2 === 0 ? '25%' : '75%';
  const posY = row % 2 === 0 ? '25%' : '75%';
  return {
    id: idx,
    col,
    row,
    tx,
    ty,
    tz,
    rx,
    ry,
    rz,
    deg,
    delayOut,
    objectPos: `${posX} ${posY}`,
  };
});

function computeTileCssVars(tile: MosaicTileDescriptor): CSSProperties {
  return {
    '--tile-tx': `${tile.tx}px`,
    '--tile-ty': `${tile.ty}px`,
    '--tile-tz': `${tile.tz}px`,
    '--tile-rx': tile.rx,
    '--tile-ry': tile.ry,
    '--tile-rz': tile.rz,
    '--tile-deg': `${tile.deg}deg`,
    '--tile-delay': `${tile.delayOut}ms`,
  } as CSSProperties;
}

export function GalleryKineticStrip({
  row1Items,
  row2Items,
  isLightboxOpen,
  centerMonogram = 'A & A',
  onSelectPhoto,
}: GalleryKineticStripProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const orbitalRingRef = useRef<HTMLDivElement>(null);

  const [phase, setPhase] = useState<StripPhase>('normal');
  const [normalLoopKey, setNormalLoopKey] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [handoffOrbitalAngleDeg, setHandoffOrbitalAngleDeg] = useState(0);
  const [containerSize, setContainerSize] = useState({ width: 390, height: 430 });
  const [isSmViewport, setIsSmViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 640px)').matches : false
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  // Simpan rasio asli tiap foto agar koordinat Phase 4 presisi sub-piksel dengan posisi strip
  const aspectRatiosRef = useRef<Record<string, number>>({});
  const remainingMsRef = useRef<number>(PHASE_DURATION_MS.normal);
  const phaseTimerStartedRef = useRef<number>(
    typeof performance !== 'undefined' ? performance.now() : 0
  );

  const isInView = useInView(containerRef, '12% 0px');
  const isPaused = isHolding || isLightboxOpen || !isInView;

  // Kilau emas bergiliran per kelompok 4 foto, sehingga hanya seperempat lapisan kilau yang hidup
  const [shimmerGroup, setShimmerGroup] = useState(0);
  useEffect(() => {
    if (isPaused || phase !== 'normal' || prefersReducedMotion) return;
    const timer = window.setInterval(
      () => setShimmerGroup((g) => (g + 1) % SHIMMER_GROUPS),
      SHIMMER_STEP_MS
    );
    return () => window.clearInterval(timer);
  }, [isPaused, phase, prefersReducedMotion]);

  const row1Track = useMemo(() => [...row1Items, ...row1Items], [row1Items]);
  const row2Track = useMemo(() => [...row2Items, ...row2Items], [row2Items]);

  const orbitalEntries = useMemo(() => {
    const merged: Array<StripItemEntry & { rowIndex: 0 | 1; indexInRow: number }> = [];
    row1Items.forEach((entry, idx) => {
      merged.push({ ...entry, rowIndex: 0, indexInRow: idx });
    });
    const r1Keys = new Set(row1Items.map((e) => `${e.item.id}-${e.lightboxIndex}`));
    row2Items.forEach((entry, idx) => {
      const key = `${entry.item.id}-${entry.lightboxIndex}`;
      if (!r1Keys.has(key) || row1Items.length !== row2Items.length) {
        merged.push({ ...entry, rowIndex: 1, indexInRow: idx });
      }
    });
    return merged;
  }, [row1Items, row2Items]);

  const { leftColumnItems, rightColumnItems } = useMemo(() => {
    const source = orbitalEntries.length > 0 ? orbitalEntries : row1Items;
    const left: StripItemEntry[] = [];
    const right: StripItemEntry[] = [];
    source.forEach((entry, idx) => {
      if (idx % 2 === 0) left.push(entry);
      else right.push(entry);
    });
    return {
      leftColumnItems: left,
      rightColumnItems: right.length > 0 ? right : left,
    };
  }, [orbitalEntries, row1Items]);

  const leftMasonryLoop = useMemo(
    () => [...leftColumnItems, ...leftColumnItems],
    [leftColumnItems]
  );
  const rightMasonryLoop = useMemo(
    () => [...rightColumnItems, ...rightColumnItems],
    [rightColumnItems]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setContainerSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => updateSize());
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const smMq = window.matchMedia('(min-width: 640px)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onSmChange = (e: MediaQueryListEvent) => setIsSmViewport(e.matches);
    const onMotionChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    smMq.addEventListener('change', onSmChange);
    motionMq.addEventListener('change', onMotionChange);
    return () => {
      smMq.removeEventListener('change', onSmChange);
      motionMq.removeEventListener('change', onMotionChange);
    };
  }, []);

  const recordAspectRatio = useCallback((src: string, img: HTMLImageElement | null) => {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    aspectRatiosRef.current[src] = img.naturalWidth / img.naturalHeight;
  }, []);

  const getReturnTiming = useCallback((count: number) => {
    const n = Math.max(1, count);
    const stepMs = n <= 12 ? 175 : Math.max(105, Math.floor(1980 / n));
    const flightDurationMs = 1250;
    const totalMs = (n - 1) * stepMs + flightDurationMs + 140;
    return { stepMs, flightDurationMs, totalMs };
  }, []);

  const advanceToNextPhase = useCallback(() => {
    setPhase((prev) => {
      const next = NEXT_PHASE[prev];
      if (prev === 'orbital' && next === 'returnToNormal') {
        let angleDeg = 135;
        if (orbitalRingRef.current) {
          try {
            const raw = window.getComputedStyle(orbitalRingRef.current).transform;
            if (raw && raw !== 'none') {
              const mat = new DOMMatrix(raw);
              angleDeg = (Math.atan2(mat.b, mat.a) * 180) / Math.PI;
            }
          } catch {
            angleDeg = 135;
          }
        }
        setHandoffOrbitalAngleDeg(angleDeg);
      }
      if (next === 'normal') {
        setNormalLoopKey((k) => k + 1);
      }
      remainingMsRef.current =
        next === 'returnToNormal'
          ? getReturnTiming(orbitalEntries.length).totalMs
          : PHASE_DURATION_MS[next];
      return next;
    });
  }, [getReturnTiming, orbitalEntries.length]);

  useEffect(() => {
    if (prefersReducedMotion) {
      setPhase('normal');
      return;
    }

    if (isPaused) {
      const elapsed = performance.now() - phaseTimerStartedRef.current;
      remainingMsRef.current = Math.max(80, remainingMsRef.current - elapsed);
      return;
    }

    phaseTimerStartedRef.current = performance.now();
    const waitMs = Math.max(80, remainingMsRef.current);
    const timer = window.setTimeout(() => {
      advanceToNextPhase();
    }, waitMs);

    return () => window.clearTimeout(timer);
  }, [phase, isPaused, prefersReducedMotion, advanceToNextPhase]);

  const orbitalGeometry = useMemo(() => {
    const count = Math.max(1, orbitalEntries.length);
    const minDim = Math.min(containerSize.width, containerSize.height);
    let cardW = 60;
    let cardH = 74;
    if (count <= 8) {
      cardW = isSmViewport ? 76 : 68;
      cardH = Math.round(cardW * 1.24);
    } else if (count <= 12) {
      cardW = isSmViewport ? 64 : 58;
      cardH = Math.round(cardW * 1.22);
    } else {
      cardW = Math.max(46, Math.floor(540 / count));
      cardH = Math.round(cardW * 1.2);
    }

    const maxSafeRadius = Math.max(92, minDim / 2 - Math.max(cardW, cardH) / 2 - 12);
    const radius = Math.min(maxSafeRadius, minDim * 0.375);
    const innerClearRadius = Math.max(68, radius - Math.max(cardW, cardH) / 2 - 8);
    const medallionSize = Math.max(136, Math.min(204, Math.round(innerClearRadius * 2)));

    return { cardW, cardH, radius, count, medallionSize };
  }, [orbitalEntries.length, containerSize.width, containerSize.height, isSmViewport]);

  const returnFlightCards = useMemo(() => {
    if (phase !== 'returnToNormal') return [];

    const stripH = isSmViewport ? 215 : 195;
    const row1CenterY = 6 + stripH / 2;
    const row2CenterY = stripH + 12 + 8 + 6 + stripH / 2;
    const halfW = containerSize.width / 2;
    const halfH = containerSize.height / 2;

    const row1Targets: Array<{ x: number; y: number; w: number }> = [];
    let accX1 = 0;
    row1Items.forEach(({ item }) => {
      const ratio = aspectRatiosRef.current[item.src] ?? 0.78;
      const w = Math.max(96, stripH * ratio);
      const cx = accX1 + 6 + w / 2;
      accX1 += w + 12;
      row1Targets.push({ x: cx - halfW, y: row1CenterY - halfH, w });
    });

    const row2Targets: Array<{ x: number; y: number; w: number }> = [];
    let accX2 = 0;
    row2Items.forEach(({ item }) => {
      const ratio = aspectRatiosRef.current[item.src] ?? 0.78;
      const w = Math.max(96, stripH * ratio);
      const cx = accX2 + 6 + w / 2;
      accX2 += w + 12;
      row2Targets.push({ x: cx - halfW, y: row2CenterY - halfH, w });
    });

    const n = Math.max(1, orbitalEntries.length);
    const { stepMs, flightDurationMs } = getReturnTiming(n);
    const angleOffsetRad = (handoffOrbitalAngleDeg * Math.PI) / 180;

    return orbitalEntries.map((entry, idx) => {
      const theta = (idx / n) * Math.PI * 2 - Math.PI / 2 + angleOffsetRad;
      const fromX = orbitalGeometry.radius * Math.cos(theta);
      const fromY = orbitalGeometry.radius * Math.sin(theta);
      const target =
        entry.rowIndex === 0
          ? row1Targets[entry.indexInRow] ?? { x: 0, y: row1CenterY - halfH, w: 145 }
          : row2Targets[entry.indexInRow] ?? { x: 0, y: row2CenterY - halfH, w: 145 };
      const fromScale = Math.min(0.65, orbitalGeometry.cardH / stripH);

      return {
        key: `${entry.item.id}-flight-${idx}`,
        entry,
        fromX: fromX.toFixed(1),
        fromY: fromY.toFixed(1),
        fromScale,
        toX: target.x.toFixed(1),
        toY: target.y.toFixed(1),
        cardW: target.w.toFixed(2),
        cardH: stripH,
        delayMs: idx * stepMs,
        durationMs: flightDurationMs,
        zIndex: 10 + idx,
      };
    });
  }, [
    phase,
    isSmViewport,
    containerSize.width,
    containerSize.height,
    row1Items,
    row2Items,
    orbitalEntries,
    orbitalGeometry.radius,
    orbitalGeometry.cardH,
    handoffOrbitalAngleDeg,
    getReturnTiming,
  ]);

  const showNormalLayer = phase === 'normal' || phase === 'shatterToVertical';
  const showVerticalLayer =
    phase === 'shatterToVertical' || phase === 'vertical' || phase === 'shatterToOrbital';
  const showOrbitalLayer = phase === 'shatterToOrbital' || phase === 'orbital';
  const showReturnLayer = phase === 'returnToNormal';

  return (
    <div
      ref={containerRef}
      onPointerEnter={(e) => {
        // Hanya kursor asli: ketukan jari tidak boleh membuat galeri berhenti selamanya
        if (e.pointerType === 'mouse') setIsHolding(true);
      }}
      onPointerLeave={() => setIsHolding(false)}
      onTouchStart={() => setIsHolding(true)}
      onTouchEnd={() => setIsHolding(false)}
      onTouchCancel={() => setIsHolding(false)}
      className={`rest-when-far relative w-full h-[430px] sm:h-[470px] overflow-hidden select-none opacity-100 visible ${
        isPaused ? 'gallery-anim-paused' : ''
      }`}
    >
      {/* FASE 1: 2 BARIS COUNTER-SCROLLING HORIZONTAL NORMAL (memudar lembut saat pecah ke vertikal) */}
      {showNormalLayer && (
        <div
          key={`normal-strips-${normalLoopKey}`}
          className={`absolute inset-0 flex flex-col justify-center space-y-2 ${
            phase === 'shatterToVertical'
              ? 'pointer-events-none animate-gallery-outgoing-fade'
              : 'z-10'
          }`}
        >
          <div className="w-full overflow-hidden relative py-1.5">
            <div
              className="pointer-events-none absolute inset-y-0 left-0 w-4 z-20 bg-gradient-to-r from-white/80 to-transparent"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-y-0 right-0 w-4 z-20 bg-gradient-to-l from-white/80 to-transparent"
              aria-hidden="true"
            />
            <div className="flex w-max animate-marquee-left">
              {row1Track.map(({ item, lightboxIndex }, idx) => {
                const isDuplicate = idx >= row1Items.length;
                return (
                  <button
                    key={`${item.id}-r1-${idx}`}
                    type="button"
                    tabIndex={isDuplicate ? -1 : 0}
                    aria-hidden={isDuplicate}
                    onClick={() => onSelectPhoto(lightboxIndex)}
                    aria-label={`Perbesar foto ${item.caption}`}
                    className="group shrink-0 h-[195px] sm:h-[215px] w-auto mx-1.5 relative overflow-hidden border border-[var(--theme-accent-soft)]/45 shadow-sm bg-[var(--theme-bg-card)] block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)]"
                  >
                    <img
                      src={item.src}
                      alt={item.alt}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      onLoad={(e) => recordAspectRatio(item.src, e.currentTarget)}
                      className="h-full w-auto max-w-none object-contain block transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                    />
                    {idx % SHIMMER_GROUPS === shimmerGroup && (
                      <span
                        className="pointer-events-none absolute inset-0 gallery-gold-shimmer-once"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="w-full overflow-hidden relative py-1.5">
            <div
              className="pointer-events-none absolute inset-y-0 left-0 w-4 z-20 bg-gradient-to-r from-white/80 to-transparent"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-y-0 right-0 w-4 z-20 bg-gradient-to-l from-white/80 to-transparent"
              aria-hidden="true"
            />
            <div className="flex w-max animate-marquee-right">
              {row2Track.map(({ item, lightboxIndex }, idx) => {
                const isDuplicate = idx >= row2Items.length;
                return (
                  <button
                    key={`${item.id}-r2-${idx}`}
                    type="button"
                    tabIndex={isDuplicate ? -1 : 0}
                    aria-hidden={isDuplicate}
                    onClick={() => onSelectPhoto(lightboxIndex)}
                    aria-label={`Perbesar foto ${item.caption}`}
                    className="group shrink-0 h-[195px] sm:h-[215px] w-auto mx-1.5 relative overflow-hidden border border-[var(--theme-accent-soft)]/45 shadow-sm bg-[var(--theme-bg-card)] block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)]"
                  >
                    <img
                      src={item.src}
                      alt={item.alt}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      onLoad={(e) => recordAspectRatio(item.src, e.currentTarget)}
                      className="h-full w-auto max-w-none object-contain block transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                    />
                    {(idx + 2) % SHIMMER_GROUPS === shimmerGroup && (
                      <span
                        className="pointer-events-none absolute inset-0 gallery-gold-shimmer-once"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* FASE 2: SUSUNAN VERTIKAL 2 KOLOM MASONRY ELEGAN */}
      {showVerticalLayer && (
        <div
          className={`absolute inset-0 overflow-hidden ${
            phase === 'shatterToVertical'
              ? 'z-10 animate-gallery-surface-reveal'
              : phase === 'shatterToOrbital'
                ? 'pointer-events-none animate-gallery-outgoing-fade'
                : 'z-10 opacity-100'
          }`}
        >
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-5 z-20 bg-gradient-to-b from-white/90 to-transparent"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-5 z-20 bg-gradient-to-t from-white/90 to-transparent"
            aria-hidden="true"
          />

          <div className="grid grid-cols-2 gap-2.5 px-3 sm:px-5 items-start">
            <div className="flex flex-col gap-2.5 animate-masonry-glide">
              {leftMasonryLoop.map(({ item, lightboxIndex }, idx) => (
                <button
                  key={`masonry-l-${item.id}-${idx}`}
                  type="button"
                  onClick={() => onSelectPhoto(lightboxIndex)}
                  aria-label={`Perbesar foto ${item.caption}`}
                  className="group relative w-full overflow-hidden border border-[var(--theme-accent-soft)]/70 bg-[var(--theme-bg-card)] shadow-sm block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)]"
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onLoad={(e) => recordAspectRatio(item.src, e.currentTarget)}
                    className="w-full h-auto max-h-[210px] object-contain mx-auto block transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                  />
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2.5 pt-6 animate-masonry-glide">
              {rightMasonryLoop.map(({ item, lightboxIndex }, idx) => (
                <button
                  key={`masonry-r-${item.id}-${idx}`}
                  type="button"
                  onClick={() => onSelectPhoto(lightboxIndex)}
                  aria-label={`Perbesar foto ${item.caption}`}
                  className="group relative w-full overflow-hidden border border-[var(--theme-accent-soft)]/70 bg-[var(--theme-bg-card)] shadow-sm block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)]"
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onLoad={(e) => recordAspectRatio(item.src, e.currentTarget)}
                    className="w-full h-auto max-h-[210px] object-contain mx-auto block transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* FASE 3: BUNDARAN FOTO KECIL BERPUTAR (Orbital Ring Carousel) */}
      {showOrbitalLayer && (
        <div
          className={`absolute inset-0 flex items-center justify-center ${
            phase === 'shatterToOrbital' ? 'z-10 animate-gallery-orbital-bloom' : 'z-10 opacity-100'
          }`}
        >
          <div
            className="pointer-events-none rounded-full border border-[var(--theme-accent-soft)]/30 flex items-center justify-center"
            style={{
              width: `${Math.round(orbitalGeometry.radius * 2)}px`,
              height: `${Math.round(orbitalGeometry.radius * 2)}px`,
            }}
            aria-hidden="true"
          >
            <BugisOrbitalMedallion
              monogram={centerMonogram}
              sizePx={orbitalGeometry.medallionSize}
            />
          </div>

          <div
            ref={orbitalRingRef}
            className="absolute inset-0 animate-orbital-ring pointer-events-none"
          >
            {orbitalEntries.map((entry, idx) => {
              const theta = (idx / orbitalGeometry.count) * Math.PI * 2 - Math.PI / 2;
              const x = Math.round(orbitalGeometry.radius * Math.cos(theta));
              const y = Math.round(orbitalGeometry.radius * Math.sin(theta));
              return (
                <div
                  key={`orbital-slot-${entry.item.id}-${idx}`}
                  className="absolute left-1/2 top-1/2 pointer-events-auto"
                  style={{
                    width: `${orbitalGeometry.cardW}px`,
                    height: `${orbitalGeometry.cardH}px`,
                    marginLeft: `${-orbitalGeometry.cardW / 2}px`,
                    marginTop: `${-orbitalGeometry.cardH / 2}px`,
                    transform: `translate3d(${x}px, ${y}px, 0)`,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onSelectPhoto(entry.lightboxIndex)}
                    aria-label={`Perbesar foto ${entry.item.caption}`}
                    className="w-full h-full animate-orbital-counter rounded-xl border border-[var(--theme-accent-soft)]/85 bg-[var(--theme-bg-card)] shadow-[0_6px_18px_rgba(38,20,18,0.14)] p-[2px] overflow-hidden block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)]"
                  >
                    <img
                      src={entry.item.src}
                      alt={entry.item.alt}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      onLoad={(e) => recordAspectRatio(entry.item.src, e.currentTarget)}
                      className="w-full h-full object-contain rounded-[10px] block"
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FASE 4: TRANSISI SATU PER SATU LEPAS DARI BUNDARAN KEMBALI KE 2 BARIS STRIP NORMAL */}
      {showReturnLayer && (
        <div className="absolute inset-0 overflow-hidden z-10">
          {/* Cincin & monogram memudar halus (tidak hilang mendadak) */}
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center animate-gallery-orbital-ring-fade"
            aria-hidden="true"
          >
            <div
              className="rounded-full border border-[var(--theme-accent-soft)]/30 flex items-center justify-center"
              style={{
                width: `${Math.round(orbitalGeometry.radius * 2)}px`,
                height: `${Math.round(orbitalGeometry.radius * 2)}px`,
              }}
            >
              <BugisOrbitalMedallion
                monogram={centerMonogram}
                sizePx={orbitalGeometry.medallionSize}
              />
            </div>
          </div>

          {returnFlightCards.map((flight) => {
            const styleVars = {
              width: `${flight.cardW}px`,
              height: `${flight.cardH}px`,
              marginLeft: `${-Number(flight.cardW) / 2}px`,
              marginTop: `${-flight.cardH / 2}px`,
              zIndex: flight.zIndex,
              '--from-x': `${flight.fromX}px`,
              '--from-y': `${flight.fromY}px`,
              '--from-scale': flight.fromScale.toFixed(4),
              '--to-x': `${flight.toX}px`,
              '--to-y': `${flight.toY}px`,
              '--flight-delay': `${flight.delayMs}ms`,
              '--flight-dur': `${flight.durationMs}ms`,
            } as CSSProperties;

            return (
              <button
                key={flight.key}
                type="button"
                onClick={() => onSelectPhoto(flight.entry.lightboxIndex)}
                aria-label={`Perbesar foto ${flight.entry.item.caption}`}
                style={styleVars}
                className="absolute left-1/2 top-1/2 animate-gallery-return-flight overflow-hidden border border-[var(--theme-accent-soft)]/55 shadow-sm bg-[var(--theme-bg-card)] block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)]"
              >
                <img
                  src={flight.entry.item.src}
                  alt={flight.entry.item.alt}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain block"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* GELOMBANG TUNGGAL 6x4 = 24 BALOK UBIN 3D GPU (tanpa lapisan ganda agar 0% bayangan) */}
      {(phase === 'shatterToVertical' || phase === 'shatterToOrbital') && (
        <div
          key={`mosaic-single-${phase}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 grid grid-cols-6 grid-rows-4 gap-[2px] p-1"
        >
          {MOSAIC_GRID_TILES.map((tile) => {
            const sourcePool =
              phase === 'shatterToVertical'
                ? tile.row < 2
                  ? row1Items
                  : row2Items
                : tile.col < 3
                  ? leftColumnItems
                  : rightColumnItems;
            const fallbackPool = row1Items.length > 0 ? row1Items : orbitalEntries;
            const pool = sourcePool.length > 0 ? sourcePool : fallbackPool;
            const entry = pool[(tile.col + tile.row * 2) % pool.length];
            if (!entry) return null;

            return (
              <div
                key={`tile-single-${tile.id}`}
                style={computeTileCssVars(tile)}
                className="animate-mosaic-scatter relative w-full h-full overflow-hidden border border-[var(--theme-accent-soft)]/50 bg-[var(--theme-bg-card)] shadow-sm"
              >
                <img
                  src={entry.item.src}
                  alt=""
                  decoding="async"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  style={{ objectPosition: tile.objectPos }}
                  className="w-full h-full object-cover scale-[1.16] block"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
