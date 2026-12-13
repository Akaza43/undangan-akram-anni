import { doc, getDoc, setDoc } from 'firebase/firestore/lite';
import { db, isBrowserOnline, withFirestoreRetry } from './firebase';

const FSMEDIA_PREFIX = 'fsmedia://';
const CHUNK_SIZE = 500_000; // Aman jauh di bawah batas 1MB per dokumen Firestore

// Cache memori agar media yang sudah diunggah / diunduh langsung tampil tanpa tunggu jaringan
// Nilainya alamat blob: yang ringan, bukan teks base64 raksasa, supaya memori HP tidak penuh.
const memoryMediaCache = new Map<string, string>();
const blobUrlToRef = new Map<string, string>();
const inFlightMediaReads = new Map<string, Promise<string | null>>();

function rememberMedia(mediaId: string, dataUrl: string): string {
  const existing = memoryMediaCache.get(mediaId);
  if (existing) return existing;

  let displayUrl = dataUrl;
  const match = /^data:([^;,]+)[^,]*;base64,/.exec(dataUrl);
  if (match) {
    try {
      const binary = atob(dataUrl.slice(match[0].length));
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      displayUrl = URL.createObjectURL(new Blob([bytes], { type: match[1] }));
      blobUrlToRef.set(displayUrl, `${FSMEDIA_PREFIX}${mediaId}`);
    } catch {
      displayUrl = dataUrl;
    }
  }
  memoryMediaCache.set(mediaId, displayUrl);
  return displayUrl;
}

function hashContentId(value: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const step = Math.max(1, Math.floor(value.length / 4096));
  for (let i = 0; i < value.length; i += step) {
    const code = value.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const partA = (h1 >>> 0).toString(36);
  const partB = (h2 >>> 0).toString(36);
  return `m_${partA}_${partB}_${value.length.toString(36)}`;
}

export function isFirestoreMediaRef(val: unknown): val is string {
  return typeof val === 'string' && val.startsWith(FSMEDIA_PREFIX);
}

/**
 * Unggah Data URL (foto terkompresi / file lagu) ke koleksi terpisah `wedding_media`
 * secara otomatis & terpecah aman bila ukuran besar, lalu kembalikan penanda ringan `fsmedia://id`.
 */
async function uploadDataUrlToMediaDoc(dataUrl: string): Promise<string> {
  const mediaId = hashContentId(dataUrl);
  const refUri = `${FSMEDIA_PREFIX}${mediaId}`;
  rememberMedia(mediaId, dataUrl);

  const metaRef = doc(db, 'wedding_media', mediaId);

  // Cek apakah media dengan hash identik sudah pernah tersimpan agar hemat tulis
  try {
    const existing = await withFirestoreRetry(() => getDoc(metaRef), 0);
    if (existing.exists()) {
      return refUri;
    }
  } catch {
    // Lanjut simpan jika pengecekan gagal
  }

  if (dataUrl.length <= CHUNK_SIZE) {
    await withFirestoreRetry(() =>
      setDoc(metaRef, {
        data: dataUrl,
        totalParts: 1,
        updatedAtIso: new Date().toISOString(),
      })
    );
    return refUri;
  }

  // Untuk file audio besar (>500KB), pecah otomatis menjadi beberapa dokumen ringan
  const totalParts = Math.ceil(dataUrl.length / CHUNK_SIZE);
  const parts: Promise<unknown>[] = [];
  for (let idx = 0; idx < totalParts; idx++) {
    const slice = dataUrl.slice(idx * CHUNK_SIZE, (idx + 1) * CHUNK_SIZE);
    const partRef = doc(db, 'wedding_media', `${mediaId}_p${idx}`);
    parts.push(
      withFirestoreRetry(() =>
        setDoc(partRef, {
          chunk: slice,
          partIndex: idx,
        })
      )
    );
  }
  await Promise.all(parts);
  await withFirestoreRetry(() =>
    setDoc(metaRef, {
      totalParts,
      chunked: true,
      updatedAtIso: new Date().toISOString(),
    })
  );

  return refUri;
}

async function fetchMediaDocById(mediaId: string): Promise<string | null> {
  const cached = memoryMediaCache.get(mediaId);
  if (cached) return cached;

  const pending = inFlightMediaReads.get(mediaId);
  if (pending) return pending;

  const task = (async () => {
    if (!isBrowserOnline()) return null;
    try {
      const metaRef = doc(db, 'wedding_media', mediaId);
      const snap = await withFirestoreRetry(() => getDoc(metaRef));
      if (!snap.exists()) return null;

      const meta = snap.data() as {
        data?: string;
        totalParts?: number;
        chunked?: boolean;
      };

      if (typeof meta.data === 'string' && meta.data.length > 0) {
        return rememberMedia(mediaId, meta.data);
      }

      if (meta.chunked && typeof meta.totalParts === 'number' && meta.totalParts > 0) {
        const partSnaps = await Promise.all(
          Array.from({ length: meta.totalParts }, (_, idx) =>
            withFirestoreRetry(() =>
              getDoc(doc(db, 'wedding_media', `${mediaId}_p${idx}`))
            )
          )
        );
        const chunks: string[] = [];
        for (const pSnap of partSnaps) {
          if (!pSnap.exists()) return null;
          const chunk = (pSnap.data() as { chunk?: string }).chunk;
          if (typeof chunk !== 'string') return null;
          chunks.push(chunk);
        }
        return rememberMedia(mediaId, chunks.join(''));
      }

      return null;
    } catch {
      return null;
    } finally {
      inFlightMediaReads.delete(mediaId);
    }
  })();

  inFlightMediaReads.set(mediaId, task);
  return task;
}

async function transformStringLeaves<T>(
  input: T,
  mapper: (value: string) => Promise<string>
): Promise<T> {
  if (typeof input === 'string') {
    return (await mapper(input)) as unknown as T;
  }
  if (Array.isArray(input)) {
    const out = await Promise.all(
      input.map((item) => transformStringLeaves(item, mapper))
    );
    return out as unknown as T;
  }
  if (input && typeof input === 'object') {
    const entries = await Promise.all(
      Object.entries(input as Record<string, unknown>).map(async ([k, v]) => [
        k,
        await transformStringLeaves(v, mapper),
      ])
    );
    return Object.fromEntries(entries) as T;
  }
  return input;
}

/**
 * Mengganti semua Data URL (`data:...`) di objek pengaturan menjadi `fsmedia://...`
 * agar dokumen `wedding_settings` tetap sangat ringan (< 20 KB) di Firestore.
 */
export async function externalizeSettingsMedia<T>(
  settings: T,
  onProgress?: (done: number, total: number) => void
): Promise<T> {
  const uniqueDataUrls = new Set<string>();
  const collect = (node: unknown) => {
    if (typeof node === 'string' && node.startsWith('data:')) {
      uniqueDataUrls.add(node);
    } else if (Array.isArray(node)) {
      node.forEach(collect);
    } else if (node && typeof node === 'object') {
      Object.values(node).forEach(collect);
    }
  };
  collect(settings);

  const refMap = new Map<string, string>();
  const list = Array.from(uniqueDataUrls);
  let completed = 0;

  const CONCURRENCY = 4;
  for (let i = 0; i < list.length; i += CONCURRENCY) {
    const batch = list.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async (dataUrl) => {
        const refUri = await uploadDataUrlToMediaDoc(dataUrl);
        refMap.set(dataUrl, refUri);
        completed += 1;
        onProgress?.(completed, list.length);
      })
    );
  }

  return transformStringLeaves(settings, async (str) => {
    if (str.startsWith('data:')) {
      return refMap.get(str) ?? str;
    }
    // Media lama yang sudah ada di Firestore cukup ditulis kembali penandanya
    return blobUrlToRef.get(str) ?? str;
  });
}

/**
 * Mengambil file media asli dari `fsmedia://...` agar komponen undangan mendapat Data URL siap pakai.
 */
export async function resolveSettingsMedia<T>(settings: T): Promise<T> {
  const uniqueRefs = new Set<string>();
  const collect = (node: unknown) => {
    if (isFirestoreMediaRef(node)) {
      uniqueRefs.add(node);
    } else if (Array.isArray(node)) {
      node.forEach(collect);
    } else if (node && typeof node === 'object') {
      Object.values(node).forEach(collect);
    }
  };
  collect(settings);

  if (uniqueRefs.size === 0) return settings;

  const resolvedMap = new Map<string, string>();
  await Promise.all(
    Array.from(uniqueRefs).map(async (refUri) => {
      const mediaId = refUri.slice(FSMEDIA_PREFIX.length);
      const dataUrl = await fetchMediaDocById(mediaId);
      if (dataUrl) {
        resolvedMap.set(refUri, dataUrl);
      }
    })
  );

  return transformStringLeaves(settings, async (str) => {
    if (isFirestoreMediaRef(str)) {
      return resolvedMap.get(str) ?? '';
    }
    return str;
  });
}

/** True bila masih ada media `fsmedia://` yang belum berhasil diunduh. */
export function hasMissingMedia(node: unknown): boolean {
  if (isFirestoreMediaRef(node)) {
    return !memoryMediaCache.has(node.slice(FSMEDIA_PREFIX.length));
  }
  if (Array.isArray(node)) return node.some(hasMissingMedia);
  if (node && typeof node === 'object') {
    return Object.values(node).some(hasMissingMedia);
  }
  return false;
}

/** True untuk media hasil unggahan (data: / blob:), yang tidak perlu tampil sebagai tautan. */
export function isEmbeddedMedia(value: string): boolean {
  return value.startsWith('data:') || value.startsWith('blob:');
}
