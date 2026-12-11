import {
  evaluateGuestPhone,
  parseIndonesianVoiceGuest,
  type ParsedGuestRow,
  type VoiceGuestParseResult,
} from './voiceGuestParser';
import { getAdminIdToken } from '../adminAuth';

/** JSON headers plus the admin's login proof, which the AI endpoints require. */
async function buildAdminJsonHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = await getAdminIdToken().catch(() => null);
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

/**
 * Off-screen canvas preprocessing for handwritten paper guest lists:
 * - Auto-orients image using createImageBitmap (respecting mobile EXIF orientation)
 * - Resizes max dimension to 1600px
 * - Gently boosts contrast & light unsharp clarity for pen/pencil ink on lined paper
 * - Immediately revokes object URLs to keep mobile memory clean
 */
export async function preprocessHandwritingImage(
  file: File
): Promise<{ base64: string; mimeType: string }> {
  const MAX_DIM = 1600;
  let objectUrl: string | null = null;

  try {
    let sourceWidth = 0;
    let sourceHeight = 0;
    let drawSource: CanvasImageSource;
    let cleanupBitmap: (() => void) | null = null;

    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(file, {
          imageOrientation: 'from-image',
        });
        sourceWidth = bitmap.width;
        sourceHeight = bitmap.height;
        drawSource = bitmap;
        cleanupBitmap = () => bitmap.close();
      } catch {
        // Fallback to HTMLImageElement if createImageBitmap options unsupported
        objectUrl = URL.createObjectURL(file);
        const img = await loadImageFromUrl(objectUrl);
        sourceWidth = img.naturalWidth || img.width;
        sourceHeight = img.naturalHeight || img.height;
        drawSource = img;
      }
    } else {
      objectUrl = URL.createObjectURL(file);
      const img = await loadImageFromUrl(objectUrl);
      sourceWidth = img.naturalWidth || img.width;
      sourceHeight = img.naturalHeight || img.height;
      drawSource = img;
    }

    const scale = Math.min(1, MAX_DIM / Math.max(sourceWidth, sourceHeight, 1));
    const targetW = Math.max(1, Math.round(sourceWidth * scale));
    const targetH = Math.max(1, Math.round(sourceHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      cleanupBitmap?.();
      throw new Error('Browser tidak mendukung pemrosesan gambar.');
    }

    // Crisp white paper base + gentle contrast enhancement
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(drawSource, 0, 0, targetW, targetH);
    cleanupBitmap?.();

    // Gently boost contrast for faint pen/pencil strokes on lined notebook paper
    const imageData = ctx.getImageData(0, 0, targetW, targetH);
    const data = imageData.data;
    const contrastFactor = 1.22; // gentle +22% contrast boost
    const intercept = 128 * (1 - contrastFactor);

    for (let i = 0; i < data.length; i += 4) {
      data[i] = clampByte(data[i] * contrastFactor + intercept);
      data[i + 1] = clampByte(data[i + 1] * contrastFactor + intercept);
      data[i + 2] = clampByte(data[i + 2] * contrastFactor + intercept);
    }
    ctx.putImageData(imageData, 0, 0);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    const commaIdx = dataUrl.indexOf(',');
    const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;

    return { base64, mimeType: 'image/jpeg' };
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

function clampByte(val: number): number {
  if (val < 0) return 0;
  if (val > 255) return 255;
  return Math.round(val);
}

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('File foto tidak dapat dibaca. Pilih foto JPG atau PNG.'));
    img.src = url;
  });
}

/**
 * Scans a handwritten guest list photo via our server-side Gemini 2.5 Flash endpoint,
 * returns strictly 1-to-1 paired rows with normalized phone numbers and 10–13 digit validation.
 */
export async function scanHandwritingGuestPhoto(file: File): Promise<ParsedGuestRow[]> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error(
      'HP sedang offline. Hubungkan ke internet terlebih dahulu untuk membaca foto catatan.'
    );
  }

  const { base64, mimeType } = await preprocessHandwritingImage(file);

  let response: Response;
  try {
    response = await fetch('/api/scan-guest-photo', {
      method: 'POST',
      headers: await buildAdminJsonHeaders(),
      body: JSON.stringify({ imageBase64: base64, mimeType }),
    });
  } catch {
    throw new Error(
      'Tidak dapat terhubung ke layanan pembaca foto. Periksa koneksi internet Anda lalu coba lagi.'
    );
  }

  const payload = (await response.json().catch(() => ({}))) as {
    rows?: { name?: string; phone?: string }[];
    error?: string;
  };

  if (!response.ok) {
    throw new Error(
      payload.error ||
        'Foto catatan belum bisa terbaca. Pastikan cahaya terang dan tulisan tidak buram.'
    );
  }

  const rawRows = Array.isArray(payload.rows) ? payload.rows : [];
  const now = Date.now();

  const normalizedRows: ParsedGuestRow[] = rawRows
    .map((item, idx) => {
      const name = typeof item.name === 'string' ? item.name.trim() : '';
      const rawPhone = typeof item.phone === 'string' ? item.phone.trim() : '';
      const { normalizedPhone, digitCount, needsPhoneCheck } = evaluateGuestPhone(rawPhone);
      return {
        id: `scan-${now}-${idx}`,
        name,
        phone: normalizedPhone,
        normalizedPhone,
        needsPhoneCheck,
        digitCount,
      };
    })
    .filter((row) => row.name.length > 0 || row.phone.length > 0);

  if (normalizedRows.length === 0) {
    throw new Error(
      'Belum ada nama atau nomor tamu yang terbaca. Coba foto ulang lebih dekat dan terang.'
    );
  }

  return normalizedRows;
}

/**
 * Fallback audio transcription for mobile browsers/WebViews where Web Speech API is unavailable.
 */
export async function transcribeGuestVoiceAudio(blob: Blob): Promise<VoiceGuestParseResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('HP sedang offline. Hubungkan internet atau ketik nama secara manual.');
  }

  const base64 = await blobToBase64(blob);
  const mimeType = blob.type || 'audio/webm';

  let response: Response;
  try {
    response = await fetch('/api/transcribe-guest-audio', {
      method: 'POST',
      headers: await buildAdminJsonHeaders(),
      body: JSON.stringify({ audioBase64: base64, mimeType }),
    });
  } catch {
    throw new Error('Gagal mengirim rekaman suara. Periksa internet Anda atau ketik manual.');
  }

  const payload = (await response.json().catch(() => ({}))) as {
    transcript?: string;
    name?: string;
    phone?: string;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(
      payload.error || 'Suara belum terbaca jelas. Coba ucapkan lebih pelan di tempat tenang.'
    );
  }

  if (payload.name || payload.phone) {
    const { normalizedPhone, digitCount, needsPhoneCheck } = evaluateGuestPhone(
      payload.phone || ''
    );
    return {
      name: (payload.name || '').trim(),
      phone: normalizedPhone,
      normalizedPhone,
      needsPhoneCheck: digitCount === 0 ? true : needsPhoneCheck,
      digitCount,
      rawTranscript: payload.transcript || `${payload.name || ''} ${payload.phone || ''}`.trim(),
    };
  }

  return parseIndonesianVoiceGuest(payload.transcript || '');
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca rekaman suara.'));
    reader.readAsDataURL(blob);
  });
}
