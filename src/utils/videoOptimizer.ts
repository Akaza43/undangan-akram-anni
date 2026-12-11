export interface VideoOptimizeProgress {
  percent: number;
  stageLabel: string;
}

export interface VideoOptimizeResult {
  blob: Blob;
  previewUrl: string;
  originalSizeBytes: number;
  compressedSizeBytes: number;
  originalSizeText: string;
  compressedSizeText: string;
  width: number;
  height: number;
  fps: number;
  durationSec: number;
  mimeType: string;
  extension: 'mp4' | 'webm';
  reductionPercent: number;
}

export interface VideoOptimizeOptions {
  preserveAudio?: boolean;
  allowAnyDuration?: boolean;
}

const TARGET_VIDEO_BITRATE = 9_500_000; // 9.5 Mbps for ultra-sharp HD/2K playback without macroblocking
const MAX_SHORT_SIDE = 1440;
const MAX_LONG_SIDE = 2560;

export function formatVideoSizeText(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) {
    return `${mb.toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function makeEven(value: number): number {
  const rounded = Math.max(2, Math.round(value));
  return rounded % 2 === 0 ? rounded : rounded - 1;
}

function computeTargetDimensions(srcWidth: number, srcHeight: number): { width: number; height: number } {
  const isPortrait = srcHeight >= srcWidth;

  if (isPortrait) {
    // Portrait 9:16 -> keep up to 1080x1920
    const scaleW = srcWidth > MAX_SHORT_SIDE ? MAX_SHORT_SIDE / srcWidth : 1;
    const scaleH = srcHeight > MAX_LONG_SIDE ? MAX_LONG_SIDE / srcHeight : 1;
    const scale = Math.min(scaleW, scaleH);
    return {
      width: makeEven(srcWidth * scale),
      height: makeEven(srcHeight * scale),
    };
  }

  // Landscape -> cap height at 1080p
  const scaleH = srcHeight > MAX_SHORT_SIDE ? MAX_SHORT_SIDE / srcHeight : 1;
  const scaleW = srcWidth > MAX_LONG_SIDE ? MAX_LONG_SIDE / srcWidth : 1;
  const scale = Math.min(scaleW, scaleH);
  return {
    width: makeEven(srcWidth * scale),
    height: makeEven(srcHeight * scale),
  };
}

function selectSupportedVideoMimeType(): { mimeType: string; extension: 'mp4' | 'webm' } | null {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return null;
  }

  const candidates: { mimeType: string; extension: 'mp4' | 'webm' }[] = [
    { mimeType: 'video/mp4;codecs=avc1.640028', extension: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1.4D4028', extension: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1.42E01E', extension: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1', extension: 'mp4' },
    { mimeType: 'video/mp4', extension: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
  ];

  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
      return candidate;
    }
  }

  return null;
}

async function detectHardwareFpsCapability(width: number, height: number): Promise<number> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoEncoder.isConfigSupported !== 'function') {
    return 60;
  }

  try {
    const check = await VideoEncoder.isConfigSupported({
      codec: 'avc1.640028',
      width,
      height,
      bitrate: TARGET_VIDEO_BITRATE,
      framerate: 60,
      hardwareAcceleration: 'prefer-hardware',
    });
    return check.supported ? 60 : 30;
  } catch {
    return 60;
  }
}

export async function prepareDirectHighResVideo(
  file: File,
  onProgress?: (progress: VideoOptimizeProgress) => void
): Promise<VideoOptimizeResult> {
  if (!file || (!file.type.startsWith('video/') && !/\.(mp4|mov|webm|m4v|mkv)$/i.test(file.name))) {
    throw new Error('File yang dipilih bukan format video yang valid (pilih .mp4, .mov, atau .webm).');
  }

  onProgress?.({ percent: 40, stageLabel: 'Menyiapkan video resolusi tinggi...' });
  const previewUrl = URL.createObjectURL(file);
  let width = 1080;
  let height = 1920;
  let durationSec = 0;

  try {
    const metaVideo = document.createElement('video');
    metaVideo.muted = true;
    metaVideo.playsInline = true;
    metaVideo.preload = 'metadata';
    metaVideo.src = previewUrl;

    await Promise.race([
      new Promise<void>((resolve) => {
        const done = () => {
          metaVideo.removeEventListener('loadedmetadata', done);
          metaVideo.removeEventListener('error', done);
          resolve();
        };
        metaVideo.addEventListener('loadedmetadata', done);
        metaVideo.addEventListener('error', done);
        metaVideo.load();
      }),
      new Promise<void>((resolve) => window.setTimeout(resolve, 2500)),
    ]);

    if (metaVideo.videoWidth > 0) width = metaVideo.videoWidth;
    if (metaVideo.videoHeight > 0) height = metaVideo.videoHeight;
    if (Number.isFinite(metaVideo.duration) && metaVideo.duration > 0) {
      durationSec = metaVideo.duration;
    }
  } catch {
    // Keep safe defaults so large files never fail metadata probing
  }

  const ext: 'mp4' | 'webm' =
    file.type.includes('webm') || /\.webm$/i.test(file.name) ? 'webm' : 'mp4';

  onProgress?.({ percent: 100, stageLabel: 'Video resolusi tinggi siap disimpan!' });

  return {
    blob: file,
    previewUrl,
    originalSizeBytes: file.size,
    compressedSizeBytes: file.size,
    originalSizeText: formatVideoSizeText(file.size),
    compressedSizeText: formatVideoSizeText(file.size),
    width,
    height,
    fps: 60,
    durationSec,
    mimeType: file.type || (ext === 'webm' ? 'video/webm' : 'video/mp4'),
    extension: ext,
    reductionPercent: 0,
  };
}

export async function optimizeIntroVideoInBrowser(
  file: File,
  onProgress?: (progress: VideoOptimizeProgress) => void,
  signal?: AbortSignal,
  options?: VideoOptimizeOptions
): Promise<VideoOptimizeResult> {
  const preserveAudio = Boolean(options?.preserveAudio);
  const allowAnyDuration = Boolean(options?.allowAnyDuration);

  if (!file || !file.type.startsWith('video/')) {
    throw new Error('File yang dipilih bukan format video yang valid (pilih .mp4, .mov, atau .webm).');
  }

  const isWebFriendlyDirectVideo =
    file.type === 'video/mp4' ||
    file.type === 'video/webm' ||
    /\.(mp4|webm)$/i.test(file.name);

  if (preserveAudio && isWebFriendlyDirectVideo && file.size <= 25 * 1024 * 1024) {
    onProgress?.({ percent: 35, stageLabel: 'Memeriksa video & audio asli mempelai...' });
    const tempUrl = URL.createObjectURL(file);
    try {
      const metaVideo = document.createElement('video');
      metaVideo.muted = true;
      metaVideo.playsInline = true;
      metaVideo.preload = 'metadata';
      metaVideo.src = tempUrl;
      await new Promise<void>((resolve, reject) => {
        const done = () => {
          metaVideo.removeEventListener('loadedmetadata', done);
          metaVideo.removeEventListener('error', fail);
          resolve();
        };
        const fail = () => {
          metaVideo.removeEventListener('loadedmetadata', done);
          metaVideo.removeEventListener('error', fail);
          reject(new Error('Format video tidak terbaca oleh browser.'));
        };
        metaVideo.addEventListener('loadedmetadata', done);
        metaVideo.addEventListener('error', fail);
        metaVideo.load();
      });

      const directDuration =
        Number.isFinite(metaVideo.duration) && metaVideo.duration > 0 ? metaVideo.duration : 0;
      if (directDuration > 0 && directDuration <= 240) {
        onProgress?.({ percent: 100, stageLabel: 'Video & audio asli siap disimpan!' });
        const ext: 'mp4' | 'webm' =
          file.type.includes('webm') || /\.webm$/i.test(file.name) ? 'webm' : 'mp4';
        return {
          blob: file,
          previewUrl: tempUrl,
          originalSizeBytes: file.size,
          compressedSizeBytes: file.size,
          originalSizeText: formatVideoSizeText(file.size),
          compressedSizeText: formatVideoSizeText(file.size),
          width: metaVideo.videoWidth || 1080,
          height: metaVideo.videoHeight || 1920,
          fps: 30,
          durationSec: directDuration,
          mimeType: file.type || (ext === 'webm' ? 'video/webm' : 'video/mp4'),
          extension: ext,
          reductionPercent: 0,
        };
      }
      URL.revokeObjectURL(tempUrl);
    } catch {
      URL.revokeObjectURL(tempUrl);
    }
  }

  if (typeof HTMLCanvasElement === 'undefined' || !('captureStream' in HTMLCanvasElement.prototype)) {
    throw new Error(
      'Browser ini belum mendukung perekaman stream HD (captureStream). Gunakan Google Chrome, Edge, atau Safari terbaru.'
    );
  }

  const codecInfo = selectSupportedVideoMimeType();
  if (!codecInfo) {
    throw new Error(
      'Browser ini belum mendukung kompresi video MP4/WebM (MediaRecorder). Gunakan Chrome/Edge/Safari versi terbaru atau jalankan "npm run compress-video".'
    );
  }

  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = !preserveAudio;
  video.playsInline = true;
  video.preload = 'auto';
  video.crossOrigin = 'anonymous';
  video.src = objectUrl;

  const cleanupDomResources = () => {
    try {
      video.pause();
      video.removeAttribute('src');
      video.load();
    } catch {
      // Ignore cleanup errors
    }
    URL.revokeObjectURL(objectUrl);
  };

  try {
    onProgress?.({ percent: 2, stageLabel: 'Membaca metadata video HD...' });

    await new Promise<void>((resolve, reject) => {
      const onLoaded = () => {
        cleanupListeners();
        resolve();
      };
      const onErr = () => {
        cleanupListeners();
        reject(new Error('Format video tidak terbaca oleh browser. Pastikan file video tidak rusak.'));
      };
      const onAbort = () => {
        cleanupListeners();
        reject(new Error('Proses kompresi video dibatalkan.'));
      };
      const cleanupListeners = () => {
        video.removeEventListener('loadeddata', onLoaded);
        video.removeEventListener('error', onErr);
        signal?.removeEventListener('abort', onAbort);
      };

      if (signal?.aborted) {
        onAbort();
        return;
      }

      video.addEventListener('loadeddata', onLoaded);
      video.addEventListener('error', onErr);
      signal?.addEventListener('abort', onAbort);
      video.load();
    });

    const durationSec = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    if (durationSec <= 0) {
      throw new Error('Durasi video tidak valid. Pilih file video lain yang memiliki durasi jelas.');
    }

    if (!allowAnyDuration && durationSec > 180) {
      throw new Error(
        `Durasi video terlalu panjang (${Math.round(durationSec)} detik). Maksimal durasi video intro yang disarankan adalah 3 menit.`
      );
    }

    const srcWidth = video.videoWidth || 1080;
    const srcHeight = video.videoHeight || 1920;
    const { width, height } = computeTargetDimensions(srcWidth, srcHeight);
    const targetFps = await detectHardwareFpsCapability(width, height);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Memori grafis Canvas 2D tidak mencukupi di perangkat ini. Tutup beberapa tab lalu coba lagi.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#26060B';
    ctx.fillRect(0, 0, width, height);

    // Capture video canvas stream (+ optional audio track if preserveAudio is true)
    const stream = canvas.captureStream(targetFps);
    let audioCtx: AudioContext | null = null;
    if (preserveAudio && typeof AudioContext !== 'undefined') {
      try {
        audioCtx = new AudioContext();
        const sourceNode = audioCtx.createMediaElementSource(video);
        const destNode = audioCtx.createMediaStreamDestination();
        sourceNode.connect(destNode);
        destNode.stream.getAudioTracks().forEach((track) => {
          stream.addTrack(track);
        });
      } catch {
        video.muted = true;
        audioCtx = null;
      }
    }

    const chunks: BlobPart[] = [];

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, {
        mimeType: codecInfo.mimeType,
        videoBitsPerSecond: TARGET_VIDEO_BITRATE,
      });
    } catch {
      recorder = new MediaRecorder(stream, {
        videoBitsPerSecond: TARGET_VIDEO_BITRATE,
      });
    }

    const blobPromise = new Promise<Blob>((resolve, reject) => {
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };
      recorder.onerror = () => {
        reject(new Error('Terjadi gangguan pada encoder perangkat saat mengompres video HD.'));
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        if (audioCtx && audioCtx.state !== 'closed') {
          void audioCtx.close().catch(() => {});
        }
        const finalType = recorder.mimeType || codecInfo.mimeType;
        const outputBlob = new Blob(chunks, { type: finalType });
        if (outputBlob.size === 0) {
          reject(new Error('Hasil kompresi kosong (0 byte). Silakan coba video atau browser lain.'));
          return;
        }
        resolve(outputBlob);
      };
    });

    video.currentTime = 0;
    await new Promise<void>((resolve) => {
      const onSeeked = () => {
        video.removeEventListener('seeked', onSeeked);
        resolve();
      };
      video.addEventListener('seeked', onSeeked);
      window.setTimeout(resolve, 250);
    });

    ctx.drawImage(video, 0, 0, width, height);
    recorder.start(500);

    let rafId = 0;
    let rvfcId = 0;
    let isStopping = false;

    const videoWithRvfc = video as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: () => void) => number;
      cancelVideoFrameCallback?: (handle: number) => void;
    };

    const drawCurrentFrame = () => {
      if (isStopping) return;
      ctx.drawImage(video, 0, 0, width, height);
      const pct = Math.min(98, Math.max(3, Math.round((video.currentTime / durationSec) * 100)));
      onProgress?.({
        percent: pct,
        stageLabel: `Mengompres video HD... ${pct}%`,
      });
    };

    const scheduleNextFrame = () => {
      if (isStopping) return;
      if (typeof videoWithRvfc.requestVideoFrameCallback === 'function') {
        rvfcId = videoWithRvfc.requestVideoFrameCallback(() => {
          drawCurrentFrame();
          scheduleNextFrame();
        });
      } else {
        rafId = window.requestAnimationFrame(() => {
          drawCurrentFrame();
          scheduleNextFrame();
        });
      }
    };

    const cancelFrameLoop = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (rvfcId && typeof videoWithRvfc.cancelVideoFrameCallback === 'function') {
        videoWithRvfc.cancelVideoFrameCallback(rvfcId);
      }
    };

    await new Promise<void>((resolve, reject) => {
      const finishRecording = () => {
        if (isStopping) return;
        isStopping = true;
        cancelFrameLoop();
        ctx.drawImage(video, 0, 0, width, height);
        onProgress?.({ percent: 99, stageLabel: 'Menyelesaikan berkas video HD...' });
        window.setTimeout(() => {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
          resolve();
        }, 120);
      };

      const onAbort = () => {
        isStopping = true;
        cancelFrameLoop();
        if (recorder.state !== 'inactive') {
          try {
            recorder.stop();
          } catch {
            // Ignore stop error on abort
          }
        }
        reject(new Error('Proses kompresi video dibatalkan.'));
      };

      const onVideoError = () => {
        isStopping = true;
        cancelFrameLoop();
        if (recorder.state !== 'inactive') {
          try {
            recorder.stop();
          } catch {
            // Ignore
          }
        }
        reject(new Error('Pemutaran sumber video terhenti karena memori browser penuh.'));
      };

      if (signal?.aborted) {
        onAbort();
        return;
      }

      video.addEventListener('ended', finishRecording, { once: true });
      video.addEventListener('error', onVideoError, { once: true });
      signal?.addEventListener('abort', onAbort, { once: true });

      scheduleNextFrame();
      video.play().catch((err) => {
        isStopping = true;
        cancelFrameLoop();
        if (recorder.state !== 'inactive') {
          try {
            recorder.stop();
          } catch {
            // Ignore
          }
        }
        reject(
          new Error(
            err instanceof Error
              ? `Browser gagal memutar sumber video untuk kompresi: ${err.message}`
              : 'Browser gagal memulai pemrosesan video.'
          )
        );
      });
    });

    const finalBlob = await blobPromise;
    const actualMime = finalBlob.type || codecInfo.mimeType;
    const extension: 'mp4' | 'webm' = actualMime.includes('mp4') ? 'mp4' : 'webm';
    const previewUrl = URL.createObjectURL(finalBlob);
    const reductionPercent = Math.max(
      0,
      Math.round((1 - finalBlob.size / Math.max(1, file.size)) * 100)
    );

    onProgress?.({ percent: 100, stageLabel: 'Kompresi HD selesai!' });

    return {
      blob: finalBlob,
      previewUrl,
      originalSizeBytes: file.size,
      compressedSizeBytes: finalBlob.size,
      originalSizeText: formatVideoSizeText(file.size),
      compressedSizeText: formatVideoSizeText(finalBlob.size),
      width,
      height,
      fps: targetFps,
      durationSec,
      mimeType: actualMime,
      extension,
      reductionPercent,
    };
  } finally {
    cleanupDomResources();
  }
}
