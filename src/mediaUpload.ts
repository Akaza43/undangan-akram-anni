// Uploads admin photos & videos to the free Vercel Blob storage (see api/media.ts).
// Replaces Firebase Storage, which needs Firebase's paid Blaze plan.
// Only imported by the admin dashboard, so guests never download this code.
import { upload } from '@vercel/blob/client';
import { getAdminIdToken } from './adminAuth';

const MEDIA_ENDPOINT = '/api/media';
// Larger files are sent in parallel pieces, which is faster and survives weak signal.
const MULTIPART_FROM_BYTES = 16 * 1024 * 1024;

export const MEDIA_STORE_NOT_READY_MESSAGE =
  'Penyimpanan foto & video belum diaktifkan. Ikuti langkah "Mengaktifkan Upload Foto & Video" di README, lalu coba lagi.';

export type MediaUploadProgress = (percent: number, loadedBytes: number, totalBytes: number) => void;

/** True for files that were uploaded through the admin (so they may be deleted later). */
export function isManagedMediaUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const { hostname, pathname } = new URL(url.trim());
    return hostname.endsWith('.public.blob.vercel-storage.com') && pathname.startsWith('/wedding/');
  } catch {
    return false;
  }
}

/** Asks the server whether the Vercel Blob storage has been switched on. */
export async function isMediaStoreConfigured(): Promise<boolean> {
  try {
    const response = await fetch(MEDIA_ENDPOINT, { cache: 'no-store' });
    if (!response.ok) return false;
    const data = (await response.json()) as { configured?: boolean };
    return Boolean(data.configured);
  } catch {
    return false;
  }
}

async function adminAuthHeaders(): Promise<Record<string, string>> {
  const token = await getAdminIdToken().catch(() => null);
  if (!token) {
    throw new Error('Sesi admin sudah berakhir. Muat ulang halaman admin lalu masuk lagi dengan PIN.');
  }
  return { Authorization: `Bearer ${token}` };
}

function describeUploadError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err || '');
  const lower = message.toLowerCase();
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'Internet terputus saat mengunggah. Periksa jaringan lalu coba lagi.';
  }
  if (lower.includes('abort')) return 'Upload dibatalkan.';
  if (lower.includes('content type') || lower.includes('contenttype')) {
    return 'Jenis file tidak didukung. Gunakan foto (JPG/PNG/WEBP) atau video (MP4/MOV/WEBM).';
  }
  if (lower.includes('size') && lower.includes('exceed')) {
    return 'Ukuran file terlalu besar (maksimal 500 MB).';
  }
  if (lower.includes('suspended') || lower.includes('quota') || lower.includes('limit')) {
    return 'Kuota gratis penyimpanan Vercel bulan ini sudah habis. Coba lagi bulan depan atau hapus file lama.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Koneksi terputus saat mengunggah. Periksa internet lalu coba lagi.';
  }
  return `Gagal mengunggah file: ${message || 'coba lagi beberapa saat.'}`;
}

/**
 * Uploads one photo or video and returns its public address.
 * `pathname` is a name such as "wedding/photos/cover.webp"; a random suffix is added
 * so a replaced file never shows an old cached copy.
 */
export async function uploadWeddingMedia(
  file: Blob,
  pathname: string,
  onProgress?: MediaUploadProgress,
  abortSignal?: AbortSignal
): Promise<string> {
  if (!(await isMediaStoreConfigured())) {
    throw new Error(MEDIA_STORE_NOT_READY_MESSAGE);
  }

  try {
    const result = await upload(pathname, file, {
      access: 'public',
      handleUploadUrl: MEDIA_ENDPOINT,
      headers: await adminAuthHeaders(),
      contentType: file.type || undefined,
      multipart: file.size >= MULTIPART_FROM_BYTES,
      abortSignal,
      onUploadProgress: ({ loaded, total, percentage }) => {
        onProgress?.(Math.min(99, Math.round(percentage)), loaded, total);
      },
    });
    onProgress?.(100, file.size, file.size);
    return result.url;
  } catch (err) {
    throw new Error(describeUploadError(err));
  }
}

/** Removes an old uploaded photo/video. Never throws: a leftover file is harmless. */
export async function deleteWeddingMedia(url?: string | null): Promise<void> {
  if (!url || !isManagedMediaUrl(url)) return;
  try {
    await fetch(MEDIA_ENDPOINT, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', ...(await adminAuthHeaders()) },
      body: JSON.stringify({ url }),
    });
  } catch {
    // Ignore: the old file only uses a little free space.
  }
}

function safeName(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 48) || 'file';
}

/** Photo upload used by the admin photo slots; deletes the photo it replaces. */
export async function uploadWeddingPhoto(
  blob: Blob,
  slotKey: string,
  extension: 'webp' | 'jpg',
  previousUrl?: string | null,
  onProgress?: (percent: number) => void
): Promise<string> {
  const url = await uploadWeddingMedia(blob, `wedding/photos/${safeName(slotKey)}.${extension}`, (pct) =>
    onProgress?.(pct)
  );
  if (previousUrl && previousUrl !== url) void deleteWeddingMedia(previousUrl);
  return url;
}

function videoExtension(blob: Blob, preferred?: string): 'mp4' | 'webm' | 'mov' {
  if (preferred === 'webm' || preferred === 'mov' || preferred === 'mp4') return preferred;
  if (blob.type.includes('webm')) return 'webm';
  if (blob.type.includes('quicktime')) return 'mov';
  return 'mp4';
}

/** Video upload (intro, gallery or a love-story chapter); deletes the video it replaces. */
export async function uploadWeddingVideo(
  blob: Blob,
  name: string,
  previousUrl?: string | null,
  onProgress?: MediaUploadProgress,
  extension?: 'mp4' | 'webm' | 'mov'
): Promise<string> {
  const ext = videoExtension(blob, extension);
  const url = await uploadWeddingMedia(blob, `wedding/video/${safeName(name)}.${ext}`, onProgress);
  if (previousUrl && previousUrl !== url) void deleteWeddingMedia(previousUrl);
  return url;
}
