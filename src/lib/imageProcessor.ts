interface OptimizedWebPResult {
  dataUrl: string;
  sizeKb: number;
  width: number;
  height: number;
  format: 'webp' | 'jpeg';
}

function encodeCanvasSafe(
  canvas: HTMLCanvasElement,
  quality: number
): { dataUrl: string; format: 'webp' | 'jpeg' } {
  const webpUrl = canvas.toDataURL('image/webp', quality);
  if (webpUrl.startsWith('data:image/webp')) {
    return { dataUrl: webpUrl, format: 'webp' };
  }
  return {
    dataUrl: canvas.toDataURL('image/jpeg', quality),
    format: 'jpeg',
  };
}

/**
 * Mesin upload gambar pintar di browser:
 * Konversi otomatis ke WebP HiDPI (1920px layar penuh / 1440px galeri & profil, kualitas 0.88)
 * dengan imageSmoothingQuality = 'high' agar super tajam namun ringan.
 */
export function optimizeImageToWebP(
  file: File,
  options: { maxDimension?: number; quality?: number } = {}
): Promise<OptimizedWebPResult> {
  const maxDimension = options.maxDimension ?? 1440;
  const initialQuality = options.quality ?? 0.88;

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Foto rusak atau format belum didukung browser.'));
    };
    img.onload = () => {
      try {
        const naturalW = img.naturalWidth || maxDimension;
        const naturalH = img.naturalHeight || maxDimension;
        const longestSide = Math.max(naturalW, naturalH);
        const scale = longestSide > maxDimension ? maxDimension / longestSide : 1;
        const width = Math.max(1, Math.round(naturalW * scale));
        const height = Math.max(1, Math.round(naturalH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser gagal memproses foto.'));
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let encoded = encodeCanvasSafe(canvas, initialQuality);
        // Jika hasil di atas batas dokumen tunggal Firestore (~700 KB), turunkan bertahap secara halus
        if (encoded.dataUrl.length > 720_000) {
          encoded = encodeCanvasSafe(canvas, 0.8);
        }
        if (encoded.dataUrl.length > 720_000) {
          encoded = encodeCanvasSafe(canvas, 0.7);
        }

        const approxBytes = Math.round((encoded.dataUrl.length * 3) / 4);
        resolve({
          dataUrl: encoded.dataUrl,
          sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
          width,
          height,
          format: encoded.format,
        });
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.src = objectUrl;
  });
}

/**
 * Kompresi foto otomatis di browser (menggunakan mesin WebP Super HD).
 */
export async function compressAdminImage(
  file: File,
  maxDimension = 1440,
  quality = 0.88
): Promise<{ dataUrl: string; sizeKb: number }> {
  const res = await optimizeImageToWebP(file, { maxDimension, quality });
  return { dataUrl: res.dataUrl, sizeKb: res.sizeKb };
}

/**
 * Baca file musik latar (.mp3 / .aac / .m4a / .ogg) menjadi Data URL siap simpan.
 */
export function readAudioFileAsDataUrl(
  file: File,
  maxBytes = 8 * 1024 * 1024
): Promise<{ dataUrl: string; sizeMb: string }> {
  return new Promise((resolve, reject) => {
    if (file.size > maxBytes) {
      reject(
        new Error(
          'Ukuran file musik terlalu besar (maksimal 8 MB agar undangan tetap cepat dibuka di HP).'
        )
      );
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file musik.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Format musik tidak valid.'));
        return;
      }
      resolve({
        dataUrl: reader.result,
        sizeMb: (file.size / (1024 * 1024)).toFixed(2),
      });
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Baca file video MP4/WebM untuk mode Video Cinematic 9:16.
 */
export function readVideoFileAsDataUrl(
  file: File,
  maxBytes = 12 * 1024 * 1024
): Promise<{ dataUrl: string; sizeMb: string }> {
  return new Promise((resolve, reject) => {
    if (file.size > maxBytes) {
      reject(
        new Error(
          'Ukuran video terlalu besar (maksimal 12 MB agar undangan cepat diputar di HP).'
        )
      );
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file video.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Format video tidak valid.'));
        return;
      }
      resolve({
        dataUrl: reader.result,
        sizeMb: (file.size / (1024 * 1024)).toFixed(2),
      });
    };
    reader.readAsDataURL(file);
  });
}

