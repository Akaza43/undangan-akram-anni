import { useEffect, useRef, useState, type RefObject } from 'react';

type BackdropMedia = HTMLImageElement | HTMLVideoElement;

/** Softly fades the top and bottom edge of the sharp media into the blurred backdrop. */
export const SOFT_EDGE_MASK =
  'linear-gradient(180deg, transparent 0%, #000 6%, #000 94%, transparent 100%)';

interface BlurredMediaBackdropProps {
  /** The sharp photo or video shown in front; the backdrop copies its colours. */
  mediaRef: RefObject<BackdropMedia | null>;
  /** Changes whenever the photo/video source changes, so the backdrop redraws. */
  sourceKey: string;
  /** How dark the blurred layer is made (0 = untouched, 1 = black). */
  dim?: number;
}

// The media is sampled into a tiny canvas and then stretched to fill the screen.
// Stretching a 12px-wide picture is what makes it look blurred, so no costly CSS
// blur filter is needed: this stays smooth on low-end phones.
const SAMPLE_WIDTH = 12;
const OUTPUT_SCALE = 4;
// Video backdrops refresh about 8 times a second, which is plenty for a blurred glow.
const LIVE_REFRESH_MS = 125;
// If copying a frame is this slow a few times, the phone is struggling:
// freeze the backdrop on the current frame instead of following the video.
const SLOW_DRAW_MS = 8;
const SLOW_DRAWS_BEFORE_FREEZE = 3;

export function BlurredMediaBackdrop({ mediaRef, sourceKey, dim = 0.5 }: BlurredMediaBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasPainted, setHasPainted] = useState(false);

  useEffect(() => {
    const media = mediaRef.current;
    const canvas = canvasRef.current;
    const outputContext = canvas?.getContext('2d');
    const sample = document.createElement('canvas');
    const sampleContext = sample.getContext('2d');
    if (!media || !canvas || !outputContext || !sampleContext) return;

    setHasPainted(false);
    let painted = false;
    let disposed = false;
    let slowDraws = 0;
    let followVideo = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const paint = () => {
      const isVideo = media instanceof HTMLVideoElement;
      const width = isVideo ? media.videoWidth : media.naturalWidth;
      const height = isVideo ? media.videoHeight : media.naturalHeight;
      if (!width || !height || (isVideo && media.readyState < 2)) return;

      const sampleHeight = Math.max(1, Math.round((SAMPLE_WIDTH * height) / width));
      if (sample.width !== SAMPLE_WIDTH || sample.height !== sampleHeight) {
        sample.width = SAMPLE_WIDTH;
        sample.height = sampleHeight;
        canvas.width = SAMPLE_WIDTH * OUTPUT_SCALE;
        canvas.height = sampleHeight * OUTPUT_SCALE;
      }

      const startedAt = performance.now();
      try {
        sampleContext.drawImage(media, 0, 0, sample.width, sample.height);
        outputContext.imageSmoothingEnabled = true;
        outputContext.imageSmoothingQuality = 'high';
        outputContext.drawImage(sample, 0, 0, canvas.width, canvas.height);
      } catch {
        return;
      }
      if (performance.now() - startedAt > SLOW_DRAW_MS) {
        slowDraws += 1;
        if (slowDraws >= SLOW_DRAWS_BEFORE_FREEZE) followVideo = false;
      }
      if (!painted) {
        painted = true;
        setHasPainted(true);
      }
    };

    if (media instanceof HTMLImageElement) {
      if (media.complete) paint();
      media.addEventListener('load', paint);
      return () => {
        disposed = true;
        media.removeEventListener('load', paint);
      };
    }

    const video = media;
    let frameRequest = 0;
    let timer = 0;
    let lastPaintAt = 0;

    const stopFollowing = () => {
      if (frameRequest && 'cancelVideoFrameCallback' in video) video.cancelVideoFrameCallback(frameRequest);
      window.clearTimeout(timer);
      frameRequest = 0;
      timer = 0;
    };

    const onFrame = () => {
      frameRequest = 0;
      timer = 0;
      if (disposed) return;
      const now = performance.now();
      if (!document.hidden && now - lastPaintAt >= LIVE_REFRESH_MS) {
        lastPaintAt = now;
        paint();
      }
      followNextFrame();
    };

    const followNextFrame = () => {
      if (disposed || !followVideo || video.paused || video.ended || frameRequest || timer) return;
      if ('requestVideoFrameCallback' in video) {
        frameRequest = video.requestVideoFrameCallback(onFrame);
      } else {
        timer = window.setTimeout(onFrame, LIVE_REFRESH_MS);
      }
    };

    const onStill = () => paint();
    const onPlay = () => followNextFrame();
    const onStop = () => {
      stopFollowing();
      paint();
    };

    video.addEventListener('loadeddata', onStill);
    video.addEventListener('seeked', onStill);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onStop);
    video.addEventListener('ended', onStop);
    paint();
    followNextFrame();

    return () => {
      disposed = true;
      stopFollowing();
      video.removeEventListener('loadeddata', onStill);
      video.removeEventListener('seeked', onStill);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onStop);
      video.removeEventListener('ended', onStop);
    };
  }, [mediaRef, sourceKey]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-out ${
          hasPainted ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at center, rgba(var(--theme-bg-deep-rgb), ${dim * 0.75}) 0%, rgba(var(--theme-bg-deep-rgb), ${Math.min(1, dim * 1.35)}) 100%)`,
        }}
      />
    </div>
  );
}
