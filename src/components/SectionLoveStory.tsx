import { useEffect, useRef, useState } from 'react';
import { ASSET_PATHS, type WeddingData } from '../data/weddingData';
import { bugisInstrument } from '../utils/bugisInstrument';
import { SulapaEppaCrest, SulapaEppaDivider } from './BugisRevealAndOrnaments';
import { LuxuryReveal } from './LuxuryReveal';
import { RoyalGoldFrameSection } from './RoyalGoldFrameSection';

interface SectionLoveStoryProps {
  config: WeddingData;
}

const DEFAULT_STORY_FALLBACKS = [
  ASSET_PATHS.galleryCloseup,
  ASSET_PATHS.storyLamaran,
  ASSET_PATHS.galleryWide,
];

interface LoveStoryVideoPlayerProps {
  src: string;
  poster: string;
  title: string;
  coupleShort: string;
}

function LoveStoryVideoPlayer({
  src,
  poster,
  title,
  coupleShort,
}: LoveStoryVideoPlayerProps) {
  const [videoFailed, setVideoFailed] = useState(false);
  const [posterFallback, setPosterFallback] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setVideoFailed(false);
  }, [src]);

  // Automatically pause off-screen playing videos so page scroll stays lightweight and 60fps smooth
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (!entry.isIntersecting && videoRef.current && !videoRef.current.paused) {
          videoRef.current.pause();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const pauseOtherInteractiveVideos = (currentEl: HTMLVideoElement) => {
    const allVideos = document.querySelectorAll('video');
    allVideos.forEach((vid) => {
      if (vid !== currentEl && vid.controls && !vid.paused) {
        vid.pause();
      }
    });
  };

  const handlePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    pauseOtherInteractiveVideos(el);
    if (!el.muted && el.volume > 0) {
      bugisInstrument.pause();
    }
  };

  const handleVolumeChange = () => {
    const el = videoRef.current;
    if (el && !el.paused && !el.muted && el.volume > 0) {
      bugisInstrument.pause();
    }
  };

  if (videoFailed) {
    return (
      <img
        src={posterFallback ? ASSET_PATHS.storyLamaran : poster}
        alt={`${title} — ${coupleShort}`}
        loading="lazy"
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() => setPosterFallback(true)}
        className="w-full h-auto max-h-[360px] object-contain mx-auto block select-none"
      />
    );
  }

  return (
    <div ref={containerRef} className="w-full bg-[var(--theme-bg-deep)]">
      <video
        ref={videoRef}
        key={src}
        src={src}
        poster={poster}
        controls
        playsInline
        preload="none"
        onPlay={handlePlay}
        onVolumeChange={handleVolumeChange}
        onError={() => setVideoFailed(true)}
        aria-label={`Video Kisah Cinta: ${title} — ${coupleShort}`}
        className="w-full h-auto max-h-[520px] object-contain mx-auto block bg-[var(--theme-bg-deep)]"
      />
    </div>
  );
}

export function SectionLoveStory({ config }: SectionLoveStoryProps) {
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  return (
    <RoyalGoldFrameSection id="love-story" ariaLabel="Kisah Cinta Mempelai">
      <div className="w-full space-y-7">
        {/* Header */}
        <div className="text-center space-y-2.5">
          <LuxuryReveal variant="kinetic-blur-rise">
            <SulapaEppaCrest className="mb-1.5" />
            <h2 className="font-script text-[34px] sm:text-[36px] leading-[1.15] text-[var(--theme-accent-2)] drop-shadow-[0_3px_12px_rgba(0,0,0,0.72)]">
              {config.loveStorySection.heading}
            </h2>
          </LuxuryReveal>
          <LuxuryReveal variant="gold-line-draw" delayMs={80}>
            <SulapaEppaDivider />
          </LuxuryReveal>
        </div>

        {/* Chronological Timeline with Animated Vertical Metallic Connector */}
        <div className="relative pl-5 space-y-6 w-full">
          {/* Vertical Metallic Timeline Rail */}
          <LuxuryReveal
            variant="timeline-draw"
            durationMs={1200}
            className="pointer-events-none absolute left-[6px] top-3 bottom-3 w-[2px]"
          >
            <div
              aria-hidden="true"
              className="w-full h-full rounded-full"
              style={{
                background:
                  'linear-gradient(180deg, var(--theme-accent-2) 0%, rgba(var(--theme-accent-1-rgb), 0.8) 65%, rgba(var(--theme-accent-1-rgb), 0.2) 100%)',
              }}
            />
          </LuxuryReveal>

          {config.loveStory.map((story, idx) => {
            const fallbackPhoto = DEFAULT_STORY_FALLBACKS[idx % DEFAULT_STORY_FALLBACKS.length];
            const photoSrc = failedIds[story.id]
              ? fallbackPhoto
              : story.photo || fallbackPhoto;
            const storyVideoUrl = story.videoUrl?.trim() || '';
            const hasVideo = storyVideoUrl.length > 0;
            const cardVariant = idx % 2 === 0 ? 'flip-3d-left' : 'flip-3d-right';
            const mediaVariant = idx % 2 === 0 ? 'silk-iris-bloom' : 'royal-arch-unveil';

            return (
              <div key={story.id} className="relative w-full">
                {/* Sulapa Eppa Diamond Timeline Node */}
                <LuxuryReveal
                  variant="monogram-bloom"
                  delayMs={idx * 70}
                  className="pointer-events-none absolute -left-[20px] top-5 z-10"
                >
                  <span
                    aria-hidden="true"
                    className="block w-[13px] h-[13px] rotate-45 border-[1.5px]"
                    style={{
                      borderColor: 'var(--theme-accent-2)',
                      backgroundColor: 'var(--theme-bg-mid)',
                      boxShadow: '0 0 10px rgba(var(--theme-accent-2-rgb), 0.55)',
                    }}
                  />
                </LuxuryReveal>

                <LuxuryReveal variant={cardVariant} durationMs={860} className="w-full">
                  <article
                    className="w-full rounded-2xl border p-4 sm:p-5 shadow-[0_14px_30px_rgba(0,0,0,0.45)] space-y-3.5 overflow-hidden"
                    style={{
                      backgroundColor: 'rgba(var(--theme-bg-deep-rgb), 0.88)',
                      borderColor: 'rgba(var(--theme-accent-1-rgb), 0.48)',
                    }}
                  >
                    {/* Chapter Media: Lightweight High-Res Streaming Video or Full Uncropped Photo */}
                    <LuxuryReveal
                      variant={mediaVariant}
                      durationMs={1080}
                      className="relative w-full rounded-xl overflow-hidden border bg-[var(--theme-bg-deep)]"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-xl border z-10"
                        style={{ borderColor: 'rgba(var(--theme-accent-1-rgb), 0.5)' }}
                      />
                      {hasVideo ? (
                        <LoveStoryVideoPlayer
                          src={storyVideoUrl}
                          poster={photoSrc}
                          title={story.title}
                          coupleShort={config.coupleShort}
                        />
                      ) : (
                        <img
                          src={photoSrc}
                          alt={`${story.title} — ${config.coupleShort}`}
                          loading="lazy"
                          draggable={false}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedIds((prev) =>
                              prev[story.id] ? prev : { ...prev, [story.id]: true }
                            )
                          }
                          decoding="async"
                          style={{ aspectRatio: 'auto 3 / 4' }}
                          className="w-full h-auto max-h-[360px] object-contain mx-auto block select-none"
                        />
                      )}
                    </LuxuryReveal>

                    {/* Story Text Cascade */}
                    <div className="space-y-2">
                      <LuxuryReveal variant="tracking-expand" delayMs={80}>
                        <div className="flex items-center justify-between gap-2 text-[12px] font-display tracking-[0.18em] uppercase text-[var(--theme-accent-2)]">
                          <span>Bab {story.chapter}</span>
                          <span className="font-bold text-[var(--theme-accent-2)]">{story.year}</span>
                        </div>
                      </LuxuryReveal>

                      <LuxuryReveal variant="kinetic-blur-rise" delayMs={130}>
                        <h3 className="font-script text-[24px] sm:text-[26px] leading-[1.2] text-[var(--theme-accent-2)] drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]">
                          {story.title}
                        </h3>
                      </LuxuryReveal>

                      <LuxuryReveal variant="velvet-curtain-split" delayMs={190}>
                        <p className="font-serif text-[15px] sm:text-[16px] leading-relaxed text-[var(--theme-text-light)]">
                          {story.body}
                        </p>
                      </LuxuryReveal>
                    </div>
                  </article>
                </LuxuryReveal>
              </div>
            );
          })}
        </div>
      </div>
    </RoyalGoldFrameSection>
  );
}
