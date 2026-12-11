import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquareHeart,
  Search,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import {
  deleteRsvpWish,
  subscribeRsvpWishes,
  type RsvpWishRecord,
} from '../../firebase';

interface AdminWishesModerationTabProps {
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export function AdminWishesModerationTab({ onNotify }: AdminWishesModerationTabProps) {
  const [wishes, setWishes] = useState<RsvpWishRecord[]>([]);
  const [loadingWishes, setLoadingWishes] = useState(true);
  const [wishError, setWishError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Hadir' | 'Masih Ragu' | 'Tidak Hadir'>('Semua');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeRsvpWishes(
      (items) => {
        setWishes(items);
        setLoadingWishes(false);
        setWishError(null);
      },
      () => {
        setLoadingWishes(false);
        setWishError(
          'Daftar ucapan belum bisa dimuat. Periksa koneksi internet Anda lalu muat ulang halaman.'
        );
      },
      250
    );
    return () => unsub();
  }, []);

  const summary = useMemo(() => {
    let hadirCount = 0;
    let totalGuestsAttending = 0;
    let raguCount = 0;
    let tidakHadirCount = 0;

    for (const item of wishes) {
      if (item.statusHadir === 'Hadir') {
        hadirCount += 1;
        totalGuestsAttending += Math.max(1, item.jumlahTamu || 1);
      } else if (item.statusHadir === 'Tidak Hadir') {
        tidakHadirCount += 1;
      } else {
        raguCount += 1;
      }
    }

    return {
      total: wishes.length,
      hadirCount,
      totalGuestsAttending,
      raguCount,
      tidakHadirCount,
    };
  }, [wishes]);

  const filteredWishes = useMemo(() => {
    return wishes.filter((w) => {
      if (statusFilter !== 'Semua' && w.statusHadir !== statusFilter) {
        return false;
      }
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        w.namaTamu.toLowerCase().includes(q) ||
        w.isiUcapan.toLowerCase().includes(q) ||
        w.statusHadir.toLowerCase().includes(q)
      );
    });
  }, [wishes, searchTerm, statusFilter]);

  const handleDeleteWish = async (wish: RsvpWishRecord) => {
    setDeletingId(wish.id);
    try {
      await deleteRsvpWish(wish.id);
      setConfirmDeleteId(null);
      onNotify(`Ucapan dari "${wish.namaTamu}" sudah dihapus.`);
    } catch (err) {
      console.error('Delete wish error:', err);
      onNotify(
        'Ucapan belum berhasil dihapus. Periksa koneksi internet Anda lalu coba lagi.',
        'error'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Ringkasan Kehadiran Tamu */}
      <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/50 p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#154837] border border-[#C9A24B]/55 flex items-center justify-center shrink-0">
            <MessageSquareHeart className="w-5 h-5 text-[#E7C97E]" />
          </div>
          <div className="space-y-1">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#154837] border border-[#C9A24B]/40 text-[11px] font-bold text-[#E7C97E]">
              Langkah 1 · Pantau Kehadiran &amp; Doa Tamu
            </span>
            <h2 className="font-serif text-xl font-semibold text-[#F7F3EA]">
              Daftar Ucapan &amp; Konfirmasi Hadir Tamu
            </h2>
            <p className="text-sm text-[#F7F3EA]/80 leading-relaxed">
              Semua doa restu dan konfirmasi kehadiran dari halaman undangan langsung
              masuk otomatis di sini. Anda juga bisa menghapus pesan yang salah ketik.
            </p>
          </div>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#08221A] border border-[#C9A24B]/35 p-3.5 space-y-1">
            <p className="text-xs text-[#F7F3EA]/70">Total Ucapan Masuk</p>
            <p className="font-serif text-2xl font-bold text-[#E7C97E] tabular-nums">
              {summary.total}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-950/50 border border-emerald-400/40 p-3.5 space-y-1">
            <p className="text-xs text-emerald-200/85 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Konfirmasi Hadir</span>
            </p>
            <p className="font-serif text-2xl font-bold text-emerald-200 tabular-nums">
              {summary.hadirCount}{' '}
              <span className="font-sans text-xs font-medium text-emerald-200/80">
                ({summary.totalGuestsAttending} orang)
              </span>
            </p>
          </div>
          <div className="rounded-xl bg-amber-950/45 border border-amber-400/35 p-3.5 space-y-1">
            <p className="text-xs text-amber-200/85 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>Masih Ragu</span>
            </p>
            <p className="font-serif text-2xl font-bold text-amber-200 tabular-nums">
              {summary.raguCount}
            </p>
          </div>
          <div className="rounded-xl bg-rose-950/45 border border-rose-400/35 p-3.5 space-y-1">
            <p className="text-xs text-rose-200/85 flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5" />
              <span>Tidak Hadir</span>
            </p>
            <p className="font-serif text-2xl font-bold text-rose-200 tabular-nums">
              {summary.tidakHadirCount}
            </p>
          </div>
        </div>
      </section>

      {/* Daftar & Pencarian Ucapan */}
      <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/45 p-5 space-y-4">
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-[#E7C97E]">
            Langkah 2 · Cari atau Hapus Ucapan Tamu
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#E7C97E]/75 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Ketik nama tamu atau kata dalam ucapan..."
                className="w-full min-h-[48px] rounded-xl bg-[#072018] border border-[#C9A24B]/40 pl-10 pr-4 py-2.5 text-sm text-[#F7F3EA] placeholder:text-[#F7F3EA]/45 focus:outline-none focus:border-[#E7C97E]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {(['Semua', 'Hadir', 'Masih Ragu', 'Tidak Hadir'] as const).map((status) => {
                const active = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`min-h-[48px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#E7C97E] text-[#0A2E23] border-[#F7F3EA]/60'
                        : 'bg-[#08221A] text-[#F7F3EA]/80 border-[#C9A24B]/30 hover:border-[#C9A24B]/60'
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {loadingWishes ? (
          <div className="py-12 text-center text-[#E7C97E] space-y-2.5">
            <Loader2 className="w-6 h-6 animate-spin mx-auto" />
            <p className="text-sm text-[#F7F3EA]/80">Sedang membuka daftar ucapan tamu...</p>
          </div>
        ) : wishError ? (
          <div className="rounded-xl bg-red-950/60 border border-red-400/45 p-4 text-sm text-red-100">
            {wishError}
          </div>
        ) : filteredWishes.length === 0 ? (
          <div className="rounded-xl bg-[#08221A] border border-[#C9A24B]/25 py-10 px-4 text-center space-y-1">
            <p className="text-sm font-semibold text-[#F7F3EA]">
              Belum ada ucapan yang cocok
            </p>
            <p className="text-xs text-[#F7F3EA]/65">
              Jika tamu sudah mengirim doa dari halaman undangan, ucapannya otomatis tampil di sini.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredWishes.map((wish) => {
              const isConfirming = confirmDeleteId === wish.id;
              const isDeleting = deletingId === wish.id;
              return (
                <div
                  key={wish.id}
                  className="rounded-2xl bg-[#08221A] border border-[#C9A24B]/30 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-serif text-lg font-semibold text-[#F7F3EA]">
                        {wish.namaTamu}
                      </p>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          wish.statusHadir === 'Hadir'
                            ? 'bg-emerald-800/85 text-emerald-100'
                            : wish.statusHadir === 'Tidak Hadir'
                            ? 'bg-rose-900/85 text-rose-100'
                            : 'bg-amber-900/85 text-amber-100'
                        }`}
                      >
                        {wish.statusHadir}
                      </span>
                      {wish.statusHadir === 'Hadir' && wish.jumlahTamu > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#E7C97E]">
                          <Users className="w-3.5 h-3.5" /> {wish.jumlahTamu} orang
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#F7F3EA]/90 leading-relaxed whitespace-pre-line break-words">
                      {wish.isiUcapan}
                    </p>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDeleteWish(wish)}
                          className="min-h-[48px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {isDeleting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                          <span>Ya, Hapus</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[48px] px-4 py-2 rounded-xl bg-[#113D2F] hover:bg-[#195341] text-[#F7F3EA] text-xs font-semibold cursor-pointer"
                        >
                          Batal
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(wish.id)}
                        className="min-h-[48px] px-4 py-2 rounded-xl bg-red-950/65 hover:bg-red-900/80 border border-red-400/40 text-red-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Hapus Ucapan</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
