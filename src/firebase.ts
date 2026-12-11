import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  initializeFirestore,
  getFirestore,
  memoryLocalCache,
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocFromServer,
  writeBatch,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
const firebaseConfig = {
  apiKey: 'AIzaSyBK0oZDlDCVvnF_h6WxGPNbM0mrEw7kZro',
  authDomain: 'undangan-pernikahan-9b626.firebaseapp.com',
  projectId: 'undangan-pernikahan-9b626',
  storageBucket: 'undangan-pernikahan-9b626.firebasestorage.app',
  messagingSenderId: '527617392011',
  appId: '1:527617392011:web:cb40acb1bb4ac03c90438e',
  measurementId: 'G-D54VBRLNG8',
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function initDb(): Firestore {
  try {
    return initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
      localCache: memoryLocalCache(),
      ignoreUndefinedProperties: true,
    });
  } catch {
    return getFirestore(app);
  }
}

export const db = initDb();


export type AttendanceStatus = 'Hadir' | 'Tidak Hadir' | 'Masih Ragu';

export interface RsvpWishRecord {
  id: string;
  namaTamu: string;
  statusHadir: AttendanceStatus;
  jumlahTamu: number;
  isiUcapan: string;
  waktuKirim: Timestamp | null;
}

export interface NewRsvpPayload {
  namaTamu: string;
  statusHadir: AttendanceStatus;
  jumlahTamu: number;
  isiUcapan: string;
}

export interface GiftConfirmationPayload {
  namaPengirim: string;
  metodeTujuan: string;
  nominalAtauKado: string;
  catatan: string;
}

export const UCAPAN_RSVP_COLLECTION = 'ucapan_rsvp';
export const KONFIRMASI_KADO_COLLECTION = 'konfirmasi_kado';

export async function submitRsvpWish(payload: NewRsvpPayload): Promise<string> {
  const cleanName = payload.namaTamu.trim().slice(0, 100);
  const cleanMessage = payload.isiUcapan.trim().slice(0, 600);
  const cleanGuestCount =
    payload.statusHadir === 'Tidak Hadir'
      ? 0
      : Math.max(1, Math.min(10, Number(payload.jumlahTamu) || 1));

  const docRef = await addDoc(collection(db, UCAPAN_RSVP_COLLECTION), {
    namaTamu: cleanName,
    statusHadir: payload.statusHadir,
    jumlahTamu: cleanGuestCount,
    isiUcapan: cleanMessage,
    waktuKirim: serverTimestamp(),
  });

  return docRef.id;
}

export function subscribeRsvpWishes(
  onUpdate: (items: RsvpWishRecord[]) => void,
  onError: (err: Error) => void,
  maxItems = 100
): Unsubscribe {
  const q = query(
    collection(db, UCAPAN_RSVP_COLLECTION),
    orderBy('waktuKirim', 'desc'),
    limit(maxItems)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: RsvpWishRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const rawStatus = data.statusHadir;
        const validStatus: AttendanceStatus =
          rawStatus === 'Hadir' || rawStatus === 'Tidak Hadir' || rawStatus === 'Masih Ragu'
            ? rawStatus
            : 'Hadir';

        return {
          id: docSnap.id,
          namaTamu: typeof data.namaTamu === 'string' ? data.namaTamu : 'Tamu Undangan',
          statusHadir: validStatus,
          jumlahTamu: Number(data.jumlahTamu) || (validStatus === 'Tidak Hadir' ? 0 : 1),
          isiUcapan: typeof data.isiUcapan === 'string' ? data.isiUcapan : '',
          waktuKirim: data.waktuKirim instanceof Timestamp ? data.waktuKirim : null,
        };
      });
      onUpdate(items);
    },
    (error) => {
      onError(error instanceof Error ? error : new Error(String(error)));
    }
  );
}

export async function submitGiftConfirmation(payload: GiftConfirmationPayload): Promise<string> {
  const docRef = await addDoc(collection(db, KONFIRMASI_KADO_COLLECTION), {
    namaPengirim: payload.namaPengirim.trim().slice(0, 100),
    metodeTujuan: payload.metodeTujuan.trim().slice(0, 80),
    nominalAtauKado: payload.nominalAtauKado.trim().slice(0, 120),
    catatan: payload.catatan.trim().slice(0, 300),
    waktuKirim: serverTimestamp(),
  });
  return docRef.id;
}

// ============================================================================
// ANTI-BLOAT FIRESTORE ARCHITECTURE:
// 1. Document 1: pengaturan_undangan/akram_anni       (Lightweight text < 15 KB)
// 2. Document 2: pengaturan_undangan/akram_anni_media (Compressed photos 640px)
// 3. Subcollection: pengaturan_undangan/akram_anni/daftar_tamu (Guest list)
// ============================================================================

export const PENGATURAN_COLLECTION = 'pengaturan_undangan';
export const PENGATURAN_DOC_ID = 'akram_anni';
export const PENGATURAN_MEDIA_DOC_ID = 'akram_anni_media';
export const DAFTAR_TAMU_SUBCOLLECTION = 'daftar_tamu';

export function subscribeWeddingSettings(
  onUpdate: (data: Record<string, unknown> | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const ref = doc(db, PENGATURAN_COLLECTION, PENGATURAN_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onUpdate(snap.data() as Record<string, unknown>);
      } else {
        onUpdate(null);
      }
    },
    (error) => {
      onError(error instanceof Error ? error : new Error(String(error)));
    }
  );
}

export function subscribeWeddingMedia(
  onUpdate: (data: Record<string, unknown> | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const ref = doc(db, PENGATURAN_COLLECTION, PENGATURAN_MEDIA_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onUpdate(snap.data() as Record<string, unknown>);
      } else {
        onUpdate(null);
      }
    },
    (error) => {
      onError(error instanceof Error ? error : new Error(String(error)));
    }
  );
}

export async function saveWeddingSettings(
  textDoc: Record<string, unknown>,
  mediaDoc?: Record<string, unknown>
): Promise<void> {
  const textRef = doc(db, PENGATURAN_COLLECTION, PENGATURAN_DOC_ID);
  const writes: Promise<void>[] = [
    setDoc(
      textRef,
      {
        ...textDoc,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    ),
  ];

  if (mediaDoc) {
    const mediaRef = doc(db, PENGATURAN_COLLECTION, PENGATURAN_MEDIA_DOC_ID);
    writes.push(
      setDoc(
        mediaRef,
        {
          ...mediaDoc,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      )
    );
  }

  await Promise.all(writes);
}

export async function deleteRsvpWish(wishId: string): Promise<void> {
  if (!wishId) return;
  const ref = doc(db, UCAPAN_RSVP_COLLECTION, wishId);
  await deleteDoc(ref);
}

export async function saveIntroVideoUrl(introVideoUrl: string): Promise<void> {
  const cleanUrl = introVideoUrl.trim();
  const mediaRef = doc(db, PENGATURAN_COLLECTION, PENGATURAN_MEDIA_DOC_ID);
  await setDoc(
    mediaRef,
    {
      introVideoUrl: cleanUrl,
      weddingMedia: {
        introVideoUrl: cleanUrl,
      },
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function resetIntroVideoToDefault(): Promise<void> {
  // The old uploaded file is removed separately by the admin page (src/mediaUpload.ts).
  await saveIntroVideoUrl('');
}

export async function saveGalleryVideoUrl(galleryVideoUrl: string): Promise<void> {
  const cleanUrl = galleryVideoUrl.trim();
  const mediaRef = doc(db, PENGATURAN_COLLECTION, PENGATURAN_MEDIA_DOC_ID);
  await setDoc(
    mediaRef,
    {
      galleryVideoUrl: cleanUrl,
      weddingMedia: {
        galleryVideoUrl: cleanUrl,
      },
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function resetGalleryVideoToDefault(): Promise<void> {
  // The old uploaded file is removed separately by the admin page (src/mediaUpload.ts).
  await saveGalleryVideoUrl('');
}

export async function saveWeddingMediaMap(
  mediaDoc: Record<string, unknown>
): Promise<void> {
  const mediaRef = doc(db, PENGATURAN_COLLECTION, PENGATURAN_MEDIA_DOC_ID);
  await setDoc(
    mediaRef,
    {
      ...mediaDoc,
      weddingMedia: {
        ...mediaDoc,
      },
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

// ============================================================================
// SUBCOLLECTION TAMU: pengaturan_undangan/akram_anni/daftar_tamu
// ============================================================================

export type GuestCategory = 'personal' | 'keluarga' | 'alumni';
export type GuestSendStatus = 'belum' | 'terkirim';

export interface GuestRecord {
  id: string;
  nama: string;
  nomorWa: string;
  kategori: GuestCategory;
  statusKirim: GuestSendStatus;
  dibuatPada: Timestamp | null;
  createdAtMs: number;
}

export interface NewGuestPayload {
  id?: string;
  nama: string;
  nomorWa: string;
  kategori: GuestCategory;
}

function getGuestCollectionRef() {
  return collection(db, PENGATURAN_COLLECTION, PENGATURAN_DOC_ID, DAFTAR_TAMU_SUBCOLLECTION);
}

export function createGuestDocId(): string {
  return doc(getGuestCollectionRef()).id;
}

export function formatFirestoreErrorIndonesian(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '').toLowerCase()
      : '';
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();

  if (code.includes('permission-denied') || msg.includes('missing or insufficient permissions')) {
    return 'Izin simpan Firebase Firestore ditolak (permission-denied). Periksa aturan (Firestore Rules) untuk koleksi "pengaturan_undangan" di Firebase Console Anda.';
  }
  if (code.includes('resource-exhausted') || msg.includes('quota')) {
    return 'Kuota harian Firebase Firestore sedang penuh. Perubahan tetap aman tersimpan di perangkat ini dan akan tersinkron kembali setelah kuota direset.';
  }
  if (
    code.includes('unavailable') ||
    msg.includes('offline') ||
    msg.includes('network') ||
    msg.includes('could not reach')
  ) {
    return 'Koneksi ke server Firebase sedang terhambat. Perubahan sudah diamankan di perangkat ini; coba tekan Simpan lagi saat internet stabil.';
  }
  return 'Tersimpan di perangkat ini, namun sinkronisasi ke Firebase gagal. Periksa internet & aturan Firestore lalu coba Simpan lagi.';
}

export function subscribeGuestList(
  onUpdate: (items: GuestRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(getGuestCollectionRef(), orderBy('dibuatPada', 'desc'), limit(600));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: GuestRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const rawKat = data.kategori;
        const kategori: GuestCategory =
          rawKat === 'personal' || rawKat === 'keluarga' || rawKat === 'alumni'
            ? rawKat
            : 'personal';
        const rawStatus = data.statusKirim;
        const statusKirim: GuestSendStatus = rawStatus === 'terkirim' ? 'terkirim' : 'belum';
        const ts = data.dibuatPada instanceof Timestamp ? data.dibuatPada : null;

        return {
          id: docSnap.id,
          nama: typeof data.nama === 'string' ? data.nama : 'Tamu Undangan',
          nomorWa: typeof data.nomorWa === 'string' ? data.nomorWa : '',
          kategori,
          statusKirim,
          dibuatPada: ts,
          createdAtMs: ts ? ts.toMillis() : Number(data.createdAtMs) || Date.now(),
        };
      });
      onUpdate(items);
    },
    (error) => {
      onError(error instanceof Error ? error : new Error(String(error)));
    }
  );
}

export async function addGuestToFirestore(payload: NewGuestPayload): Promise<string> {
  const colRef = getGuestCollectionRef();
  const targetRef = payload.id ? doc(colRef, payload.id) : doc(colRef);
  await setDoc(targetRef, {
    nama: payload.nama.trim().slice(0, 140),
    nomorWa: payload.nomorWa.trim().slice(0, 30),
    kategori: payload.kategori,
    statusKirim: 'belum',
    dibuatPada: serverTimestamp(),
    createdAtMs: Date.now(),
  });
  return targetRef.id;
}

export async function addBulkGuestsToFirestore(items: NewGuestPayload[]): Promise<void> {
  if (items.length === 0) return;
  const colRef = getGuestCollectionRef();
  const batch = writeBatch(db);
  const now = Date.now();

  items.forEach((item, idx) => {
    const newDocRef = item.id ? doc(colRef, item.id) : doc(colRef);
    batch.set(newDocRef, {
      nama: item.nama.trim().slice(0, 140),
      nomorWa: item.nomorWa.trim().slice(0, 30),
      kategori: item.kategori,
      statusKirim: 'belum',
      dibuatPada: serverTimestamp(),
      createdAtMs: now + idx,
    });
  });

  await batch.commit();
}

export async function updateGuestStatusInFirestore(
  guestId: string,
  statusKirim: GuestSendStatus
): Promise<void> {
  if (!guestId) return;
  const ref = doc(db, PENGATURAN_COLLECTION, PENGATURAN_DOC_ID, DAFTAR_TAMU_SUBCOLLECTION, guestId);
  await updateDoc(ref, {
    statusKirim,
  });
}

export async function updateGuestInFirestore(
  guestId: string,
  patch: { nama?: string; nomorWa?: string; statusKirim?: GuestSendStatus }
): Promise<void> {
  if (!guestId) return;
  const ref = doc(db, PENGATURAN_COLLECTION, PENGATURAN_DOC_ID, DAFTAR_TAMU_SUBCOLLECTION, guestId);
  const updatePayload: Record<string, unknown> = {};
  if (typeof patch.nama === 'string') {
    updatePayload.nama = patch.nama.trim().slice(0, 140);
  }
  if (typeof patch.nomorWa === 'string') {
    updatePayload.nomorWa = patch.nomorWa.trim().slice(0, 30);
  }
  if (patch.statusKirim) {
    updatePayload.statusKirim = patch.statusKirim;
  }
  if (Object.keys(updatePayload).length === 0) return;
  await setDoc(ref, updatePayload, { merge: true });
}

export async function deleteGuestFromFirestore(guestId: string): Promise<void> {
  if (!guestId) return;
  const ref = doc(db, PENGATURAN_COLLECTION, PENGATURAN_DOC_ID, DAFTAR_TAMU_SUBCOLLECTION, guestId);
  await deleteDoc(ref);
}

export interface FirebaseReadinessResult {
  ok: boolean;
  firestoreOk: boolean;
  detail: string;
}

export async function checkFirebaseReadiness(): Promise<FirebaseReadinessResult> {
  const settingsRef = doc(db, PENGATURAN_COLLECTION, PENGATURAN_DOC_ID);

  try {
    const snap = await getDocFromServer(settingsRef);
    const hasDoc = snap.exists();
    return {
      ok: true,
      firestoreOk: true,
      detail: hasDoc
        ? `Terhubung langsung ke server Firebase (${firebaseConfig.projectId}). Data teks & media siap dibaca dan disimpan permanen.`
        : `Terhubung ke server Firebase (${firebaseConfig.projectId}). Tekan "Simpan Semua Perubahan" sekali agar dokumen awal tersimpan permanen di server.`,
    };
  } catch (err) {
    return {
      ok: false,
      firestoreOk: false,
      detail: formatFirestoreErrorIndonesian(err),
    };
  }
}


