export type ImageOptimizationTier = 'high' | 'portrait';

export interface OptimizeImageOptions {
  tier?: ImageOptimizationTier;
  brightenDarkPhoto?: boolean;
}

export interface OptimizedImageResult {
  blob: Blob;
  previewDataUrl: string;
  width: number;
  height: number;
  sizeKB: number;
  originalSizeKB: number;
  mimeType: string;
  extension: 'webp' | 'jpg';
}

const MAX_BYTES_BEFORE_STEP_DOWN = 650 * 1024; // 650 KB

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca hasil gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal menyiapkan pratinjau gambar.'));
    reader.readAsDataURL(blob);
  });
}

async function loadImageSource(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  // Prefer createImageBitmap with EXIF orientation support when available
  if (typeof window !== 'undefined' && typeof window.createImageBitmap === 'function') {
    try {
      const bitmap = await window.createImageBitmap(file, {
        imageOrientation: 'from-image',
      });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => {
          try {
            bitmap.close();
          } catch {
            // Ignore already-closed bitmap
          }
        },
      };
    } catch {
      // Fall back to HTMLImageElement below
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error('Format foto tidak dikenali. Pilih foto JPG, PNG, atau WebP.'));
      el.src = objectUrl;
    });

    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      cleanup: () => {
        URL.revokeObjectURL(objectUrl);
      },
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

/**
 * Smart 4K-to-WebP image optimizer:
 * - High tier (Cover/Closing/Feature/Gallery/Bg): max 2160px long edge
 * - Portrait tier (Groom/Bride/Story): max 1440px long edge
 * - Crisp WebP at quality 0.88, stepping gently to 0.80 ONLY if > 650 KB
 * - Preserves original photographer color grading unless `brightenDarkPhoto` is explicitly enabled
 * - Immediately revokes object URLs and closes bitmaps to keep mobile memory clean
 */
export async function optimizeWeddingImage(
  file: File,
  options: OptimizeImageOptions = {}
): Promise<OptimizedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File yang dipilih bukan gambar. Mohon pilih foto dari galeri HP.');
  }

  const tier: ImageOptimizationTier = options.tier || 'high';
  const maxLongEdge = tier === 'high' ? 2160 : 1440;
  const brightenDarkPhoto = Boolean(options.brightenDarkPhoto);

  const loaded = await loadImageSource(file);

  try {
    const srcW = Math.max(1, loaded.width);
    const srcH = Math.max(1, loaded.height);
    const longEdge = Math.max(srcW, srcH);
    const scale = longEdge > maxLongEdge ? maxLongEdge / longEdge : 1;

    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Perangkat gagal memproses foto. Coba lagi dengan foto lain.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Default OFF so original photographer color grading stays 100% untouched
    if (brightenDarkPhoto && 'filter' in ctx) {
      ctx.filter = 'brightness(1.14) contrast(1.04)';
    }

    ctx.drawImage(loaded.source, 0, 0, targetW, targetH);

    // Prefer sharp WebP at 0.88; step down to 0.80 only if > 650 KB
    let chosenMime = 'image/webp';
    let chosenExt: 'webp' | 'jpg' = 'webp';

    let blob = await canvasToBlob(canvas, 'image/webp', 0.88);
    if (!blob || blob.type !== 'image/webp') {
      chosenMime = 'image/jpeg';
      chosenExt = 'jpg';
      blob = await canvasToBlob(canvas, 'image/jpeg', 0.88);
    }

    if (blob && blob.size > MAX_BYTES_BEFORE_STEP_DOWN) {
      const stepped = await canvasToBlob(canvas, chosenMime, 0.8);
      if (stepped && stepped.size < blob.size) {
        blob = stepped;
      }
    }

    if (!blob) {
      throw new Error('Gagal mengecilkan ukuran foto di perangkat ini.');
    }

    const previewDataUrl = await blobToDataUrl(blob);

    return {
      blob,
      previewDataUrl,
      width: targetW,
      height: targetH,
      sizeKB: Math.max(1, Math.round(blob.size / 1024)),
      originalSizeKB: Math.max(1, Math.round(file.size / 1024)),
      mimeType: chosenMime,
      extension: chosenExt,
    };
  } finally {
    loaded.cleanup();
  }
}
