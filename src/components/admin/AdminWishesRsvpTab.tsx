import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  Timestamp,
} from 'firebase/firestore/lite';
import {
  AlertCircle,
  CalendarCheck2,
  CheckCircle2,
  Gift,
  MessageSquareHeart,
  RefreshCw,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import { db, isBrowserOnline, withFirestoreRetry } from '../../lib/firebase';

const WISHES_CACHE_KEY = 'akram_anni_ucapan_doa_cache_v2';
const WISHES_ADMIN_MANAGED_KEY = 'akram_anni_wishes_admin_managed_v1';

interface AdminRsvpItem {
  id: string;
  name: string;
  attendance: 'Hadir' | 'Tidak Hadir';
  guestCount: string;
  createdAtIso: string;
}

interface AdminWishReplyItem {
  id: string;
  name: string;
  message: string;
  createdAt: string;
}

interface AdminWishItem {
  id: string;
  name: string;
  message: string;
  createdAtIso: string;
  replies: AdminWishReplyItem[];
}

interface AdminGiftItem {
  id: string;
  name: string;
  message: string;
  createdAtIso: string;
}

type WishesFilterMode = 'all' | 'rsvp' | 'gifts' | 'wishes';

function toIsoString(raw: unknown): string {
  if (raw instanceof Timestamp) {
    return raw.toDate().toISOString();
  }
  if (typeof raw === 'string' && raw.length > 0) {
    return raw;
  }
  return '';
}

function formatIndonesianDateTime(iso: string): string {
  if (!iso) return 'Baru saja';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Baru saja';
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function parseGuestNumber(guestCountText: string): number {
  const match = guestCountText.match(/\d+/);
  if (!match) return 1;
  const parsed = Number.parseInt(match[0], 10);
  return Number.isNaN(parsed) || parsed < 1 ? 1 : parsed;
}

export function AdminWishesRsvpTab() {
  const [rsvpList, setRsvpList] = useState<AdminRsvpItem[]>([]);
  const [wishList, setWishList] = useState<AdminWishItem[]>([]);
  const [giftList, setGiftList] = useState<AdminGiftItem[]>([]);
  const [giftLoadFailed, setGiftLoadFailed] = useState(false);
  const [filterMode, setFilterMode] = useState<WishesFilterMode>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!isBrowserOnline()) {
      setErrorMsg(
        'Sedang tidak ada internet. Sambungkan internet untuk melihat data terbaru.'
      );
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      const [rsvpSnap, wishesSnap, giftSnap] = await Promise.all([
        withFirestoreRetry(() =>
          getDocs(
            query(
              collection(db, 'rsvp_submissions'),
              orderBy('createdAt', 'desc'),
              limit(200)
            )
          )
        ),
        withFirestoreRetry(() =>
          getDocs(
            query(
              collection(db, 'ucapan_doa'),
              orderBy('createdAt', 'desc'),
              limit(200)
            )
          )
        ),
        // Gagal membaca hadiah tidak boleh ikut menggagalkan daftar RSVP & ucapan
        withFirestoreRetry(() =>
          getDocs(
            query(
              collection(db, 'gift_confirmations'),
              orderBy('createdAt', 'desc'),
              limit(200)
            )
          )
        ).catch(() => null),
      ]);

      const nextRsvps: AdminRsvpItem[] = rsvpSnap.docs.map((docSnap) => {
        const d = docSnap.data();
        const rawAttendance =
          d.attendance === 'Tidak Hadir' ? 'Tidak Hadir' : 'Hadir';
        return {
          id: docSnap.id,
          name: typeof d.name === 'string' && d.name.trim() ? d.name : 'Tamu',
          attendance: rawAttendance,
          guestCount:
            typeof d.guestCount === 'string' && d.guestCount.trim()
              ? d.guestCount
              : rawAttendance === 'Hadir'
              ? '1 Orang'
              : '0 Orang',
          createdAtIso: toIsoString(d.createdAtIso ?? d.createdAt),
        };
      });

      const nextWishes: AdminWishItem[] = wishesSnap.docs.map((docSnap) => {
        const d = docSnap.data();
        const rawReplies = Array.isArray(d.replies) ? d.replies : [];
        return {
          id: docSnap.id,
          name:
            typeof d.name === 'string' && d.name.trim()
              ? d.name
              : 'Tamu Undangan',
          message: typeof d.message === 'string' ? d.message : '',
          createdAtIso: toIsoString(d.createdAtIso ?? d.createdAt),
          replies: rawReplies.map(
            (rep: Record<string, unknown>, idx: number) => ({
              id:
                typeof rep.id === 'string'
                  ? rep.id
                  : `${docSnap.id}-rep-${idx}`,
              name: typeof rep.name === 'string' ? rep.name : 'Tamu',
              message: typeof rep.message === 'string' ? rep.message : '',
              createdAt: toIsoString(rep.createdAt),
            })
          ),
        };
      });

      setRsvpList(nextRsvps);
      setWishList(nextWishes);
      setGiftLoadFailed(giftSnap === null);
      setGiftList(
        (giftSnap?.docs ?? []).map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: typeof d.name === 'string' && d.name.trim() ? d.name : 'Tamu',
            message: typeof d.message === 'string' ? d.message : '',
            createdAtIso: toIsoString(d.createdAtIso ?? d.createdAt),
          };
        })
      );
    } catch {
      setErrorMsg(
        'Gagal memuat daftar ucapan dan kehadiran. Silakan tekan Muat Ulang.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleDeleteRsvp = async (item: AdminRsvpItem) => {
    if (!isBrowserOnline()) {
      setErrorMsg('Sambungkan internet terlebih dahulu sebelum menghapus data.');
      return;
    }

    const key = `rsvp-${item.id}`;
    setDeletingKey(key);
    setErrorMsg('');

    try {
      await withFirestoreRetry(() =>
        deleteDoc(doc(db, 'rsvp_submissions', item.id))
      );
      setRsvpList((prev) => prev.filter((row) => row.id !== item.id));
      setConfirmDeleteKey(null);
      setActionNotice(`Data kehadiran "${item.name}" berhasil dihapus.`);
      window.setTimeout(() => setActionNotice(''), 3500);
    } catch {
      setErrorMsg('Gagal menghapus data kehadiran. Coba beberapa saat lagi.');
    } finally {
      setDeletingKey(null);
    }
  };

  const handleDeleteGift = async (gift: AdminGiftItem) => {
    if (!isBrowserOnline()) {
      setErrorMsg('Sambungkan internet terlebih dahulu sebelum menghapus data.');
      return;
    }

    setDeletingKey(`gift-${gift.id}`);
    setErrorMsg('');

    try {
      await withFirestoreRetry(() =>
        deleteDoc(doc(db, 'gift_confirmations', gift.id))
      );
      setGiftList((prev) => prev.filter((row) => row.id !== gift.id));
      setConfirmDeleteKey(null);
      setActionNotice(`Konfirmasi hadiah dari "${gift.name}" berhasil dihapus.`);
      window.setTimeout(() => setActionNotice(''), 3500);
    } catch {
      setErrorMsg('Gagal menghapus konfirmasi hadiah. Coba beberapa saat lagi.');
    } finally {
      setDeletingKey(null);
    }
  };

  const handleDeleteWish = async (wish: AdminWishItem) => {
    if (!isBrowserOnline()) {
      setErrorMsg(
        'Sambungkan internet terlebih dahulu sebelum menghapus ucapan.'
      );
      return;
    }

    const key = `wish-${wish.id}`;
    setDeletingKey(key);
    setErrorMsg('');

    try {
      await withFirestoreRetry(() => deleteDoc(doc(db, 'ucapan_doa', wish.id)));
      const nextWishes = wishList.filter((row) => row.id !== wish.id);
      setWishList(nextWishes);
      setConfirmDeleteKey(null);
      setActionNotice(`Ucapan dari "${wish.name}" berhasil dihapus.`);
      window.setTimeout(() => setActionNotice(''), 3500);

      // Sinkronkan juga cache browser agar langsung bersih di halaman utama
      try {
        window.localStorage.setItem(WISHES_ADMIN_MANAGED_KEY, '1');
        window.localStorage.setItem(
          WISHES_CACHE_KEY,
          JSON.stringify(
            nextWishes.map((w) => ({
              id: w.id,
              name: w.name,
              message: w.message,
              createdAt: w.createdAtIso || new Date().toISOString(),
              replies: w.replies,
            }))
          )
        );
        window.dispatchEvent(new CustomEvent('akram_anni_wishes_updated'));
      } catch {
        // Abaikan batas kuota cache
      }
    } catch {
      setErrorMsg('Gagal menghapus ucapan doa. Coba beberapa saat lagi.');
    } finally {
      setDeletingKey(null);
    }
  };

  const attendingItems = rsvpList.filter((item) => item.attendance === 'Hadir');
  const notAttendingItems = rsvpList.filter(
    (item) => item.attendance === 'Tidak Hadir'
  );
  const totalAttendingPeople = attendingItems.reduce(
    (sum, item) => sum + parseGuestNumber(item.guestCount),
    0
  );

  return (
    <div className="space-y-4">
      {/* RINGKASAN ANGKA REAL-TIME DI ATAS */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5 text-[#11693b]">
            <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="text-[11.5px] sm:text-[12.5px] font-bold leading-tight">
              Tamu Hadir
            </span>
          </div>
          <p className="font-playfair text-[24px] sm:text-[30px] font-bold text-[#142c1e] leading-none mt-2 tabular-nums">
            {isLoading ? '…' : attendingItems.length}
          </p>
          <p className="text-[11px] text-[#5e7366] mt-1">
            {isLoading ? 'Memuat...' : `Perkiraan ${totalAttendingPeople} orang`}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5 text-[#9b1c1c]">
            <UserX className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="text-[11.5px] sm:text-[12.5px] font-bold leading-tight">
              Tidak Hadir
            </span>
          </div>
          <p className="font-playfair text-[24px] sm:text-[30px] font-bold text-[#2f1616] leading-none mt-2 tabular-nums">
            {isLoading ? '…' : notAttendingItems.length}
          </p>
          <p className="text-[11px] text-[#7c6161] mt-1">Berhalangan hadir</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5 text-[#68131d]">
            <MessageSquareHeart className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="text-[11.5px] sm:text-[12.5px] font-bold leading-tight">
              Ucapan Doa
            </span>
          </div>
          <p className="font-playfair text-[24px] sm:text-[30px] font-bold text-[#241412] leading-none mt-2 tabular-nums">
            {isLoading ? '…' : wishList.length}
          </p>
          <p className="text-[11px] text-[#705e56] mt-1">Tersimpan</p>
        </div>
      </div>

      {/* BAR FILTER & TOMBOL MUAT ULANG */}
      <div className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-[12.5px] font-semibold border transition-colors cursor-pointer ${
              filterMode === 'all'
                ? 'bg-[#68131d] text-white border-[#68131d]'
                : 'bg-[#fcfaf7] text-[#4d3732] border-[#e5dbd0] hover:bg-[#f4ede4]'
            }`}
          >
            Semua ({rsvpList.length + giftList.length + wishList.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('rsvp')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-[12.5px] font-semibold border transition-colors cursor-pointer ${
              filterMode === 'rsvp'
                ? 'bg-[#68131d] text-white border-[#68131d]'
                : 'bg-[#fcfaf7] text-[#4d3732] border-[#e5dbd0] hover:bg-[#f4ede4]'
            }`}
          >
            Kehadiran ({rsvpList.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('gifts')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-[12.5px] font-semibold border transition-colors cursor-pointer ${
              filterMode === 'gifts'
                ? 'bg-[#68131d] text-white border-[#68131d]'
                : 'bg-[#fcfaf7] text-[#4d3732] border-[#e5dbd0] hover:bg-[#f4ede4]'
            }`}
          >
            Hadiah ({giftList.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('wishes')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-[12.5px] font-semibold border transition-colors cursor-pointer ${
              filterMode === 'wishes'
                ? 'bg-[#68131d] text-white border-[#68131d]'
                : 'bg-[#fcfaf7] text-[#4d3732] border-[#e5dbd0] hover:bg-[#f4ede4]'
            }`}
          >
            Ucapan Doa ({wishList.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={isLoading}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#dfd4c7] bg-[#fcfaf7] hover:bg-[#f3ebe1] text-[#3f2c27] text-[12.5px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Muat Ulang</span>
        </button>
      </div>

      {/* NOTIFIKASI BERHASIL / ERROR */}
      {actionNotice && (
        <div
          role="status"
          className="rounded-xl bg-[#ecfdf3] border border-[#abefc6] text-[#067647] px-3.5 py-2.5 text-[13px] font-semibold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{actionNotice}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] px-3.5 py-2.5 text-[13px] font-medium flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* DAFTAR KONFIRMASI KEHADIRAN (RSVP) */}
      {(filterMode === 'all' || filterMode === 'rsvp') && (
        <section className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-4 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#efe8de]">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#68131d]/10 text-[#68131d] flex items-center justify-center shrink-0">
                <CalendarCheck2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-playfair text-[17px] font-bold text-[#241412] leading-tight">
                  Daftar Konfirmasi Kehadiran (RSVP)
                </h3>
                <p className="text-[12px] text-[#705e56]">
                  Tamu yang sudah mengisi formulir kehadiran
                </p>
              </div>
            </div>
          </div>

          {isLoading ? (
            <p className="text-[13.5px] text-[#7a6962] py-6 text-center">
              Sedang memuat data kehadiran...
            </p>
          ) : rsvpList.length === 0 ? (
            <p className="text-[13.5px] text-[#7a6962] py-6 text-center bg-[#fcfaf7] rounded-xl border border-dashed border-[#e2d7ca]">
              Belum ada tamu yang mengirim konfirmasi kehadiran.
            </p>
          ) : (
            <div className="space-y-2.5">
              {rsvpList.map((item) => {
                const delKey = `rsvp-${item.id}`;
                const isConfirming = confirmDeleteKey === delKey;
                const isDeleting = deletingKey === delKey;
                const isAttending = item.attendance === 'Hadir';

                return (
                  <article
                    key={item.id}
                    className="rounded-xl bg-[#fcfaf7] border border-[#e7dfd5] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-[15px] font-bold text-[#241412] break-words">
                          {item.name}
                        </h4>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11.5px] font-bold ${
                            isAttending
                              ? 'bg-[#e7f8ef] text-[#0c6b3b] border border-[#b7ebc9]'
                              : 'bg-[#fdecec] text-[#9b1c1c] border border-[#f8c8c8]'
                          }`}
                        >
                          {item.attendance}
                        </span>
                        {isAttending && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold bg-[#f5efe6] text-[#5c463c] border border-[#e3d6c6]">
                            {item.guestCount}
                          </span>
                        )}
                      </div>
                      <p className="text-[12px] text-[#7d6c64] mt-1">
                        Dikirim: {formatIndonesianDateTime(item.createdAtIso)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleDeleteRsvp(item)}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#b42318] hover:bg-[#912018] text-white text-[12px] font-bold disabled:opacity-60 cursor-pointer"
                          >
                            {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteKey(null)}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-[#dfd4c7] text-[#4d3732] text-[12px] font-semibold cursor-pointer"
                          >
                            Batal
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(delKey)}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-[#fef2f2] border border-[#e6d7d5] text-[#9b1c1c] text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* DAFTAR GIFT CONFIRM */}
      {(filterMode === 'all' || filterMode === 'gifts') && (
        <section className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-4 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#efe8de]">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#68131d]/10 text-[#68131d] flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-playfair text-[17px] font-bold text-[#241412] leading-tight">
                  Daftar Gift Confirm
                </h3>
                <p className="text-[12px] text-[#705e56]">
                  Hanya terlihat di sini, tidak tampil di undangan
                </p>
              </div>
            </div>
          </div>

          {isLoading ? (
            <p className="text-[13.5px] text-[#7a6962] py-6 text-center">
              Sedang memuat konfirmasi hadiah...
            </p>
          ) : giftLoadFailed ? (
            <p
              role="alert"
              className="text-[13.5px] text-[#991b1b] py-6 px-3 text-center bg-[#fef2f2] rounded-xl border border-[#fecaca]"
            >
              Daftar ini belum bisa dibaca. Izinkan koleksi gift_confirmations di aturan Firestore, lalu tekan Muat Ulang.
            </p>
          ) : giftList.length === 0 ? (
            <p className="text-[13.5px] text-[#7a6962] py-6 text-center bg-[#fcfaf7] rounded-xl border border-dashed border-[#e2d7ca]">
              Belum ada tamu yang mengirim konfirmasi hadiah.
            </p>
          ) : (
            <div className="space-y-3">
              {giftList.map((gift) => {
                const delKey = `gift-${gift.id}`;
                const isConfirming = confirmDeleteKey === delKey;
                const isDeleting = deletingKey === delKey;

                return (
                  <article
                    key={gift.id}
                    className="rounded-xl bg-[#fcfaf7] border border-[#e7dfd5] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-[15px] font-bold text-[#241412] break-words">
                          {gift.name}
                        </h4>
                        <p className="text-[11.5px] text-[#7d6c64]">
                          {formatIndonesianDateTime(gift.createdAtIso)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => void handleDeleteGift(gift)}
                              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#b42318] hover:bg-[#912018] text-white text-[12px] font-bold disabled:opacity-60 cursor-pointer"
                            >
                              {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteKey(null)}
                              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-[#dfd4c7] text-[#4d3732] text-[12px] font-semibold cursor-pointer"
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(delKey)}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-[#fef2f2] border border-[#e6d7d5] text-[#9b1c1c] text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-[14px] leading-relaxed text-[#382723] bg-white rounded-lg border border-[#ede4d8] px-3 py-2.5 whitespace-pre-line break-words">
                      {gift.message}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* DAFTAR UCAPAN & DOA */}
      {(filterMode === 'all' || filterMode === 'wishes') && (
        <section className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-4 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#efe8de]">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#68131d]/10 text-[#68131d] flex items-center justify-center shrink-0">
                <MessageSquareHeart className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-playfair text-[17px] font-bold text-[#241412] leading-tight">
                  Daftar Ucapan &amp; Doa
                </h3>
                <p className="text-[12px] text-[#705e56]">
                  Hapus ucapan jika ada salah ketik atau komentar tidak pantas
                </p>
              </div>
            </div>
          </div>

          {isLoading ? (
            <p className="text-[13.5px] text-[#7a6962] py-6 text-center">
              Sedang memuat ucapan doa...
            </p>
          ) : wishList.length === 0 ? (
            <p className="text-[13.5px] text-[#7a6962] py-6 text-center bg-[#fcfaf7] rounded-xl border border-dashed border-[#e2d7ca]">
              Belum ada ucapan doa yang tersimpan di server.
            </p>
          ) : (
            <div className="space-y-3">
              {wishList.map((wish) => {
                const delKey = `wish-${wish.id}`;
                const isConfirming = confirmDeleteKey === delKey;
                const isDeleting = deletingKey === delKey;

                return (
                  <article
                    key={wish.id}
                    className="rounded-xl bg-[#fcfaf7] border border-[#e7dfd5] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-[15px] font-bold text-[#241412] break-words">
                          {wish.name}
                        </h4>
                        <p className="text-[11.5px] text-[#7d6c64]">
                          {formatIndonesianDateTime(wish.createdAtIso)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => void handleDeleteWish(wish)}
                              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#b42318] hover:bg-[#912018] text-white text-[12px] font-bold disabled:opacity-60 cursor-pointer"
                            >
                              {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteKey(null)}
                              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-[#dfd4c7] text-[#4d3732] text-[12px] font-semibold cursor-pointer"
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(delKey)}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-[#fef2f2] border border-[#e6d7d5] text-[#9b1c1c] text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-[14px] leading-relaxed text-[#382723] bg-white rounded-lg border border-[#ede4d8] px-3 py-2.5 whitespace-pre-line break-words">
                      {wish.message}
                    </p>

                    {wish.replies.length > 0 && (
                      <div className="pl-3 border-l-2 border-[#dfd2c3] space-y-1.5 pt-1">
                        <p className="text-[11.5px] font-semibold text-[#7b675e]">
                          {wish.replies.length} Balasan:
                        </p>
                        {wish.replies.map((rep) => (
                          <div
                            key={rep.id}
                            className="text-[12.5px] text-[#4b3832] bg-white/80 rounded-lg px-2.5 py-1.5 border border-[#eee5da]"
                          >
                            <span className="font-bold">{rep.name}:</span>{' '}
                            <span>{rep.message}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
