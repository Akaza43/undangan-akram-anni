import type { CSSProperties } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useWeddingSettings } from '../context/WeddingDataContext';
import {
  CinematicColorGrade,
  DEFAULT_WEDDING_SETTINGS,
  MediaFitMode,
} from '../data/weddingData';
import { useInView } from '../lib/useInView';
import { AutoFitText } from './AutoFitText';
import { SmartImage } from './SmartImage';

type ReelPhase = 'smooth' | 'montage' | 'landing';
type TransitionEffect =
  | 'light-leak'
  | 'shutter'
  | 'film-burn-left'
  | 'film-burn-right'
  | 'landing-shutter';

interface ReelFrame {
  id: string;
  phase: ReelPhase;
  durationMs: number;
  src: string;
  alt: string;
  objectPos: string;
  grade: CinematicColorGrade;
  fitMode: MediaFitMode;
  motionClass: string;
  transitionEffect: TransitionEffect;
}

const SMOOTH_MOTIONS = [
  'animate-cinema-glide-left',
  'animate-cinema-glide-right',
  'animate-cinema-glide-up',
] as const;

// 9 titik debu cahaya keemasan / bokeh lembut di sudut-sudut gelap layar
const GOLDEN_DUST_MOTES = [
  { id: 'd1', left: '9%', top: '18%', size: 5, blur: 1.5, duration: '11.5s', delay: '-2.1s', dx: '14px', dy: '-28px' },
  { id: 'd2', left: '84%', top: '22%', size: 6, blur: 2, duration: '13.2s', delay: '-5.4s', dx: '-12px', dy: '-32px' },
  { id: 'd3', left: '15%', top: '76%', size: 7, blur: 2.2, duration: '12.4s', delay: '-1.2s', dx: '16px', dy: '-34px' },
  { id: 'd4', left: '88%', top: '72%', size: 5.5, blur: 1.8, duration: '10.8s', delay: '-6.8s', dx: '-14px', dy: '-26px' },
  { id: 'd5', left: '7%', top: '46%', size: 4, blur: 1.2, duration: '14.5s', delay: '-3.6s', dx: '10px', dy: '-22px' },
  { id: 'd6', left: '91%', top: '48%', size: 4.5, blur: 1.4, duration: '13.8s', delay: '-8.2s', dx: '-11px', dy: '-24px' },
  { id: 'd7', left: '24%', top: '86%', size: 6, blur: 2, duration: '12.9s', delay: '-4.7s', dx: '12px', dy: '-30px' },
  { id: 'd8', left: '76%', top: '84%', size: 5, blur: 1.6, duration: '11.8s', delay: '-7.5s', dx: '-10px', dy: '-28px' },
  { id: 'd9', left: '72%', top: '14%', size: 4, blur: 1.4, duration: '15.2s', delay: '-9.1s', dx: '-9px', dy: '-20px' },
] as const;

// Tekstur bintik film 35mm klasik sangat halus (SVG fractal noise inline, ringan & tanpa file eksternal)
const FILM_GRAIN_SVG_URI = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)' opacity='1'/%3E%3C/svg%3E")`;

function getGradeFilter(grade: CinematicColorGrade): string {
  switch (grade) {
    case 'monochrome':
      return 'grayscale(100%) contrast(114%) brightness(94%)';
    case 'golden-detail':
      return 'sepia(18%) saturate(110%) contrast(106%) brightness(94%)';
    case 'serene-warm':
      return 'sepia(12%) saturate(107%) contrast(104%) brightness(96%)';
    case 'warm':
    default:
      return 'sepia(14%) saturate(108%) contrast(105%) brightness(95%)';
  }
}

function CinematicVideoLayer({ videoUrl, isPlaying }: { videoUrl: string; isPlaying: boolean }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isPlaying) {
      video.play().catch(() => {
        // Mode hemat daya di sebagian HP menolak putar otomatis; frame pertama tetap tampil
      });
    } else {
      video.pause();
    }
  }, [isPlaying, videoUrl]);

  return (
    <div className="absolute inset-0 z-[1] overflow-hidden bg-[#0c0a09]">
      <video
        key={videoUrl}
        ref={videoRef}
        src={videoUrl}
        loop
        muted
        playsInline
        preload={isPlaying ? 'auto' : 'metadata'}
        className="w-full h-full object-cover object-center block"
      />
    </div>
  );
}

const MAX_WAIT_FOR_NEXT_PHOTO_MS = 4000;

export function CinematicPreweddingSection() {
  const settings = useWeddingSettings();
  const isVideoMode =
    settings.cinematic.mode === 'video' &&
    Boolean(settings.cinematic.videoUrl?.trim());
  const videoUrl = settings.cinematic.videoUrl?.trim() || '';

  const timeline: ReelFrame[] = useMemo(() => {
    const sourceSlides =
      settings.cinematic.slides && settings.cinematic.slides.length > 0
        ? settings.cinematic.slides
        : DEFAULT_WEDDING_SETTINGS.cinematic.slides ?? [];

    let smoothCounter = 0;
    let montageCounter = 0;

    return sourceSlides
      .filter((s) => Boolean(s.src))
      .map((slide, idx, arr) => {
        const isLastLanding =
          arr.length > 1 && idx === arr.length - 1 && slide.phase === 'montage';

        if (isLastLanding) {
          return {
            id: slide.id,
            phase: 'landing' as const,
            durationMs: 2600,
            src: slide.src,
            alt: slide.alt || settings.coupleShort,
            objectPos: slide.objectPos || 'object-top',
            grade: slide.grade ?? 'serene-warm',
            fitMode: slide.fitMode ?? 'auto',
            motionClass: 'animate-cinema-glide-settle',
            transitionEffect: 'landing-shutter' as const,
          };
        }

        if (slide.phase === 'smooth') {
          const motionClass =
            SMOOTH_MOTIONS[smoothCounter % SMOOTH_MOTIONS.length];
          smoothCounter += 1;
          return {
            id: slide.id,
            phase: 'smooth' as const,
            durationMs: 2400,
            src: slide.src,
            alt: slide.alt || settings.coupleShort,
            objectPos: slide.objectPos || 'object-top',
            grade: slide.grade ?? 'warm',
            fitMode: slide.fitMode ?? 'auto',
            motionClass,
            transitionEffect: 'light-leak' as const,
          };
        }

        const mIdx = montageCounter;
        montageCounter += 1;
        const transitionEffect: TransitionEffect =
          mIdx % 2 === 0
            ? 'shutter'
            : mIdx % 4 === 1
            ? 'film-burn-right'
            : 'film-burn-left';

        return {
          id: slide.id,
          phase: 'montage' as const,
          durationMs: mIdx % 2 === 0 ? 420 : 380,
          src: slide.src,
          alt: slide.alt || settings.coupleShort,
          objectPos: slide.objectPos || 'object-top',
          grade: slide.grade ?? 'warm',
          fitMode: slide.fitMode ?? 'auto',
          motionClass: 'animate-cinema-zoom-punch',
          transitionEffect,
        };
      });
  }, [settings.cinematic.slides, settings.coupleShort]);

  const sectionRef = useRef<HTMLElement | null>(null);
  const isInView = useInView(sectionRef, '12% 0px');
  const isNear = useInView(sectionRef, '120% 0px');
  const photoReadyRef = useRef(new Map<string, Promise<void>>());
  const [tick, setTick] = useState(0);

  // Unduh & dekode foto saat seksi mendekat agar pergantian frame tidak pernah kosong
  useEffect(() => {
    if (isVideoMode || !isNear) return;
    for (const { src } of timeline) {
      if (photoReadyRef.current.has(src)) continue;
      const img = new Image();
      img.src = src;
      photoReadyRef.current.set(src, img.decode().catch(() => undefined));
    }
  }, [isVideoMode, isNear, timeline]);

  // Penjadwal 2 fase: hanya berjalan saat terlihat, dan menunggu foto berikutnya siap
  useEffect(() => {
    if (isVideoMode || !isInView || timeline.length <= 1) return;
    let active = true;
    let waitTimer = 0;
    const advance = () => {
      if (!active) return;
      active = false;
      setTick((t) => t + 1);
    };
    const timer = window.setTimeout(() => {
      const nextSrc = timeline[(tick + 1) % timeline.length].src;
      waitTimer = window.setTimeout(advance, MAX_WAIT_FOR_NEXT_PHOTO_MS);
      void Promise.resolve(photoReadyRef.current.get(nextSrc)).then(advance);
    }, timeline[tick % timeline.length].durationMs);

    return () => {
      active = false;
      window.clearTimeout(timer);
      window.clearTimeout(waitTimer);
    };
  }, [isVideoMode, isInView, tick, timeline]);

  const activeFrame: ReelFrame | undefined = timeline[tick % Math.max(1, timeline.length)];
  const isCrossfade = activeFrame?.phase === 'smooth' && tick > 0 && timeline.length > 1;
  const showLightLeak = activeFrame?.transitionEffect === 'light-leak' && tick > 0;

  // Tiga lapis dengan key tetap: sebelumnya, aktif, dan berikutnya (sudah terpasang di bawah).
  // Elemen <img> tidak pernah dibuat ulang saat berganti peran, sehingga tidak ada kedipan hitam.
  const reelLayers = (
    timeline.length > 1 ? [tick - 1, tick, tick + 1] : timeline.length === 1 ? [tick] : []
  ).filter((t) => t >= 0);

  return (
    <section
      ref={sectionRef}
      aria-label={`Cinematic Prewedding ${settings.coupleShort}`}
      className="rest-when-far relative w-full max-w-none min-w-0 aspect-[9/16] min-h-[92svh] bg-[#0d0a08] isolate overflow-hidden select-none"
    >
      {isVideoMode ? (
        <CinematicVideoLayer videoUrl={videoUrl} isPlaying={isInView} />
      ) : (
        <>
          {reelLayers.map((layerTick) => {
            const frame = timeline[layerTick % timeline.length];
            const isActive = layerTick === tick;
            const isUpcoming = layerTick > tick;
            return (
              <div
                key={layerTick}
                aria-hidden={!isActive || undefined}
                className={`absolute inset-0 overflow-hidden ${
                  isActive ? 'z-[2]' : isUpcoming ? 'z-0' : 'z-[1]'
                } ${isActive && isCrossfade ? 'animate-cinema-crossfade-in' : ''}`}
              >
                <div className={`w-full h-full ${isUpcoming ? '' : frame.motionClass}`}>
                  <SmartImage
                    src={frame.src}
                    alt={frame.alt}
                    fitMode="cover"
                    fallbackAspect={0.5625}
                    objectPosition={frame.objectPos}
                    fadeIn={false}
                    imgStyle={{ filter: getGradeFilter(frame.grade) }}
                  />
                </div>
              </div>
            );
          })}

          {/* Fase 1: Sapuan cahaya emas tipis (Soft Golden Light Leak) saat crossfade */}
          {showLightLeak && (
            <div
              key={`leak-${tick}`}
              className="pointer-events-none absolute -inset-x-[24%] -inset-y-[6%] z-[5] mix-blend-screen animate-cinema-soft-leak"
              style={{
                background:
                  'linear-gradient(112deg, rgba(255, 168, 68, 0) 14%, rgba(255, 168, 68, 0.34) 38%, rgba(255, 238, 198, 0.56) 50%, rgba(255, 158, 56, 0.28) 64%, rgba(255, 168, 68, 0) 86%)',
              }}
              aria-hidden="true"
            />
          )}

          {/* Fase 2: Subtle Camera Shutter / Flash Putih-Krem hangat singkat */}
          {activeFrame?.transitionEffect === 'shutter' && (
            <div
              key={`shutter-${tick}`}
              className="pointer-events-none absolute inset-0 z-[6] mix-blend-screen animate-cinema-shutter-soft"
              style={{
                background:
                  'radial-gradient(ellipse 95% 90% at 50% 46%, rgba(255, 246, 228, 0.96) 0%, rgba(255, 232, 192, 0.72) 55%, rgba(255, 192, 118, 0.32) 100%)',
              }}
              aria-hidden="true"
            />
          )}

          {/* Penutup Klimaks: Sentuhan shutter lembut saat mendarat tenang di foto pasangan terbaik */}
          {activeFrame?.transitionEffect === 'landing-shutter' && (
            <div
              key={`landing-shutter-${tick}`}
              className="pointer-events-none absolute inset-0 z-[6] mix-blend-screen animate-cinema-shutter-landing"
              style={{
                background:
                  'radial-gradient(ellipse 92% 88% at 50% 45%, rgba(255, 245, 224, 0.92) 0%, rgba(255, 224, 174, 0.58) 58%, rgba(255, 178, 92, 0.16) 100%)',
              }}
              aria-hidden="true"
            />
          )}

          {/* Fase 2: Sapuan kilat Film Burn oranye-emas tipis di pinggir kiri atau kanan layar */}
          {activeFrame?.transitionEffect === 'film-burn-left' && (
            <div
              key={`burn-left-${tick}`}
              className="pointer-events-none absolute inset-y-0 left-0 w-[44%] z-[6] mix-blend-screen animate-cinema-film-burn-left"
              style={{
                background:
                  'radial-gradient(ellipse 90% 72% at 0% 48%, rgba(255, 138, 38, 0.84) 0%, rgba(255, 198, 108, 0.48) 38%, rgba(255, 128, 28, 0) 82%)',
              }}
              aria-hidden="true"
            />
          )}

          {activeFrame?.transitionEffect === 'film-burn-right' && (
            <div
              key={`burn-right-${tick}`}
              className="pointer-events-none absolute inset-y-0 right-0 w-[44%] z-[6] mix-blend-screen animate-cinema-film-burn-right"
              style={{
                background:
                  'radial-gradient(ellipse 90% 72% at 100% 52%, rgba(255, 138, 38, 0.84) 0%, rgba(255, 198, 108, 0.48) 38%, rgba(255, 128, 28, 0) 82%)',
              }}
              aria-hidden="true"
            />
          )}

          {/* Subtle 35mm Film Grain untuk tekstur analog bioskop */}
          <div
            className="pointer-events-none absolute -inset-[4%] z-[8] opacity-[0.055] mix-blend-overlay animate-cinema-grain-drift"
            style={{
              backgroundImage: FILM_GRAIN_SVG_URI,
              backgroundRepeat: 'repeat',
              backgroundSize: '180px 180px',
            }}
            aria-hidden="true"
          />
        </>
      )}

      {/* Warm cinematic color wash tipis untuk menyatukan nuansa film hangat */}
      <div
        className="pointer-events-none absolute inset-0 z-[3] mix-blend-soft-light opacity-35"
        style={{
          background:
            'linear-gradient(155deg, rgba(255, 224, 174, 0.28) 0%, rgba(168, 108, 62, 0.08) 52%, rgba(36, 18, 12, 0.26) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Floating Golden Dust / Bokeh */}
      <div
        className="pointer-events-none absolute inset-0 z-[7] overflow-hidden"
        aria-hidden="true"
      >
        {GOLDEN_DUST_MOTES.map((mote) => (
          <span
            key={mote.id}
            className="absolute rounded-full animate-cinema-bokeh-float"
            style={
              {
                left: mote.left,
                top: mote.top,
                width: `${mote.size}px`,
                height: `${mote.size}px`,
                filter: `blur(${mote.blur}px)`,
                background:
                  'radial-gradient(circle, rgba(255, 236, 184, 0.92) 0%, rgba(255, 192, 92, 0.48) 52%, rgba(255, 174, 68, 0) 100%)',
                animationDuration: mote.duration,
                animationDelay: mote.delay,
                '--dust-x': mote.dx,
                '--dust-y': mote.dy,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Vignette lembut di sekeliling tepi layar */}
      <div
        className="pointer-events-none absolute inset-0 z-[9]"
        style={{
          background:
            'radial-gradient(ellipse 76% 74% at 50% 48%, rgba(0, 0, 0, 0) 46%, rgba(0, 0, 0, 0.34) 78%, rgba(0, 0, 0, 0.72) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Gradasi gelap halus 15% tepi paling atas */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[15%] z-[10] bg-gradient-to-b from-black/86 via-black/38 to-transparent"
        aria-hidden="true"
      />

      {/* Gradasi gelap halus 18% tepi paling bawah */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[18%] z-[10] bg-gradient-to-t from-black/92 via-black/48 to-transparent"
        aria-hidden="true"
      />

      {/* Teks minimalis bersih, tajam, dan elegan di bawah-tengah */}
      <div className="pointer-events-none absolute inset-x-0 bottom-7 sm:bottom-8 z-[11] px-5 text-center">
        <AutoFitText
          as="p"
          text={settings.cinematic.bottomCaption}
          maxFontSize={12}
          minFontSize={8.5}
          safetyPadding={8}
          className="font-display text-white/85 tracking-[0.2em] uppercase [text-shadow:0_2px_20px_rgba(0,0,0,0.75)]"
        />
      </div>
    </section>
  );
}

