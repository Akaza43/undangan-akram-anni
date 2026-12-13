interface SoftCopyOptions {
  /** Radius buram dalam px layar, setara `filter: blur(Npx)`. */
  blurPx: number;
  brightness: number;
  saturate: number;
}

const softCopyCache = new Map<string, Promise<string | null>>();

function boxBlur(data: Float32Array, w: number, h: number, radius: number): void {
  const temp = new Float32Array(data.length);
  const pass = (src: Float32Array, dst: Float32Array, len: number, lines: number, step: number, lineStep: number) => {
    const size = radius * 2 + 1;
    for (let line = 0; line < lines; line++) {
      for (let c = 0; c < 3; c++) {
        const at = (i: number) =>
          src[(line * lineStep + Math.min(len - 1, Math.max(0, i)) * step) * 3 + c];
        let sum = 0;
        for (let i = -radius; i <= radius; i++) sum += at(i);
        for (let i = 0; i < len; i++) {
          dst[(line * lineStep + i * step) * 3 + c] = sum / size;
          sum += at(i + radius + 1) - at(i - radius);
        }
      }
    }
  };
  pass(data, temp, w, h, 1, w);
  pass(temp, data, h, w, w, 1);
}

async function loadSmallBitmap(src: string, w: number, h: number): Promise<ImageBitmap> {
  const response = await fetch(src, { referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error('Foto tidak dapat dibaca');
  const blob = await response.blob();
  // Dekode & pengecilan dari Blob berjalan di luar thread utama, jadi guliran tidak tersendat
  return createImageBitmap(blob, { resizeWidth: w, resizeHeight: h, resizeQuality: 'medium' });
}

async function renderSoftCopy(
  src: string,
  ratio: number,
  displayedWidth: number,
  { blurPx, brightness, saturate }: SoftCopyOptions
): Promise<string | null> {
  // Cukup satu titik sampel per ~0,7 radius buram; lebih dari itu tidak terlihat mata
  const displayedLongSide = Math.max(displayedWidth, displayedWidth / ratio);
  const grid = Math.min(192, Math.max(56, Math.round(displayedLongSide / (blurPx * 0.7))));
  const w = Math.max(8, Math.round(ratio >= 1 ? grid : grid * ratio));
  const h = Math.max(8, Math.round(ratio >= 1 ? grid / ratio : grid));

  const bitmap = await loadSmallBitmap(src, w, h);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const frame = ctx.getImageData(0, 0, w, h);
  const px = frame.data;
  const rgb = new Float32Array(w * h * 3);
  for (let i = 0; i < w * h; i++) {
    rgb[i * 3] = px[i * 4];
    rgb[i * 3 + 1] = px[i * 4 + 1];
    rgb[i * 3 + 2] = px[i * 4 + 2];
  }

  const sigma = (blurPx / Math.max(1, displayedWidth)) * w;
  // Tiga lintasan box blur mendekati Gaussian dengan sigma yang sama
  const radius = Math.max(1, Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2));
  for (let i = 0; i < 3; i++) boxBlur(rgb, w, h, radius);

  for (let i = 0; i < w * h; i++) {
    const r = rgb[i * 3] * brightness;
    const g = rgb[i * 3 + 1] * brightness;
    const b = rgb[i * 3 + 2] * brightness;
    const luma = 0.213 * r + 0.715 * g + 0.072 * b;
    px[i * 4] = luma + (r - luma) * saturate;
    px[i * 4 + 1] = luma + (g - luma) * saturate;
    px[i * 4 + 2] = luma + (b - luma) * saturate;
    px[i * 4 + 3] = 255;
  }
  ctx.putImageData(frame, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Salinan buram mungil dari sebuah foto, pengganti `filter: blur()` dan `backdrop-filter`
 * pada bidang sebesar layar. Tampilannya sama, tetapi memori GPU-nya hampir nol.
 * Menghasilkan null bila foto dari situs lain tidak mengizinkan pembacaan piksel.
 */
export function createSoftCopy(
  src: string,
  ratio: number,
  displayedWidth: number,
  options: SoftCopyOptions
): Promise<string | null> {
  const cacheKey = `${src}|${options.blurPx}|${Math.round(displayedWidth / 40)}`;
  const cached = softCopyCache.get(cacheKey);
  if (cached) return cached;
  const pending = renderSoftCopy(src, ratio, displayedWidth, options).catch(() => null);
  softCopyCache.set(cacheKey, pending);
  return pending;
}
