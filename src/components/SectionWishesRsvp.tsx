import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  Loader2,
  MessageSquareHeart,
  Send,
  XCircle,
} from 'lucide-react';
import type { Timestamp } from 'firebase/firestore';
import { type WeddingData } from '../data/weddingData';
import type { AttendanceStatus, RsvpWishRecord } from '../firebase';
import { loadFirebase } from '../context/WeddingConfigContext';
import { SulapaEppaCrest, SulapaEppaDivider } from './BugisRevealAndOrnaments';
import { LuxuryReveal } from './LuxuryReveal';
import { RoyalGoldFrameSection } from './RoyalGoldFrameSection';

interface SectionWishesRsvpProps {
  config: WeddingData;
  guestName: string;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

const FIRESTORE_WISH_LIMIT = 50;
const WISHES_PAGE_SIZE = 8;

function formatWishTimestamp(ts: Timestamp | null): string {
  if (!ts) return 'Baru saja';
  const date = ts.toDate();
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diffSec < 60) return 'Baru saja';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} menit lalu`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} jam lalu`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)} hari lalu`;

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function AttendanceBadge({ status }: { status: AttendanceStatus }) {
  if (status === 'Hadir') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-950/90 border border-emerald-400/50 text-emerald-200 text-[11px] font-semibold tracking-wide whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
        <span>Hadir</span>
      </span>
    );
  }
  if (status === 'Tidak Hadir') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-950/90 border border-rose-400/50 text-rose-200 text-[11px] font-semibold tracking-wide whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 text-rose-300 shrink-0" aria-hidden="true" />
        <span>Tidak Hadir</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-950/90 border border-amber-400/50 text-amber-200 text-[11px] font-semibold tracking-wide whitespace-nowrap">
      <HelpCircle className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
      <span>Masih Ragu</span>
    </span>
  );
}

export function SectionWishesRsvp({ config, guestName, onNotify }: SectionWishesRsvpProps) {
  const initialName = guestName && guestName !== 'Tamu Undangan' ? guestName : '';

  const [namaTamu, setNamaTamu] = useState(initialName);
  const [isiUcapan, setIsiUcapan] = useState('');
  const [statusHadir, setStatusHadir] = useState<AttendanceStatus>('Hadir');
  const [jumlahTamu, setJumlahTamu] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [wishes, setWishes] = useState<RsvpWishRecord[]>([]);
  const [isLoadingWishes, setIsLoadingWishes] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(WISHES_PAGE_SIZE);
  const [highlightedWishId, setHighlightedWishId] = useState<string | null>(null);

  const expectNewWishHighlightRef = useRef(false);
  const highlightTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const loadTimeout = window.setTimeout(() => {
      setIsLoadingWishes(false);
    }, 8000);

    let cancelled = false;
    let unsubscribe: () => void = () => {};

    loadFirebase()
      .then(({ subscribeRsvpWishes }) => {
        if (cancelled) return;
        unsubscribe = subscribeRsvpWishes(
      (items) => {
        window.clearTimeout(loadTimeout);
        setWishes(items);
        setIsLoadingWishes(false);
        setLoadError(null);

        if (expectNewWishHighlightRef.current && items.length > 0) {
          expectNewWishHighlightRef.current = false;
          setHighlightedWishId(items[0].id);
          if (highlightTimerRef.current) {
            window.clearTimeout(highlightTimerRef.current);
          }
          highlightTimerRef.current = window.setTimeout(() => {
            setHighlightedWishId(null);
          }, 2600);
        }
      },
      (err) => {
        window.clearTimeout(loadTimeout);
        setIsLoadingWishes(false);
        setLoadError(err.message || 'Gagal memuat ucapan.');
      },
      FIRESTORE_WISH_LIMIT
        );
      })
      .catch(() => {
        if (cancelled) return;
        window.clearTimeout(loadTimeout);
        setIsLoadingWishes(false);
        setLoadError('Gagal memuat ucapan. Periksa koneksi internet Anda.');
      });

    return () => {
      cancelled = true;
      window.clearTimeout(loadTimeout);
      if (highlightTimerRef.current) {
        window.clearTimeout(highlightTimerRef.current);
      }
      unsubscribe();
    };
  }, []);

  const stats = useMemo(() => {
    let hadir = 0;
    let tidakHadir = 0;
    let ragu = 0;
    for (const w of wishes) {
      if (w.statusHadir === 'Hadir') hadir += 1;
      else if (w.statusHadir === 'Tidak Hadir') tidakHadir += 1;
      else ragu += 1;
    }
    return { total: wishes.length, hadir, tidakHadir, ragu };
  }, [wishes]);

  const displayedWishes = useMemo(
    () => wishes.slice(0, visibleCount),
    [visibleCount, wishes]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanName = namaTamu.trim();
    const cleanWish = isiUcapan.trim();

    if (cleanName.length < 2) {
      onNotify('Mohon tuliskan nama Anda terlebih dahulu.', 'error');
      return;
    }
    if (cleanWish.length < 3) {
      onNotify('Mohon tuliskan ucapan & doa singkat untuk mempelai.', 'error');
      return;
    }

    setIsSubmitting(true);
    expectNewWishHighlightRef.current = true;
    try {
      const { submitRsvpWish } = await loadFirebase();
      await submitRsvpWish({
        namaTamu: cleanName,
        statusHadir,
        jumlahTamu: statusHadir === 'Tidak Hadir' ? 0 : jumlahTamu,
        isiUcapan: cleanWish,
      });

      setIsiUcapan('');
      onNotify('Terima kasih! Ucapan & konfirmasi kehadiran Anda telah tersimpan.');
    } catch {
      expectNewWishHighlightRef.current = false;
      onNotify('Gagal mengirim ucapan. Periksa koneksi internet Anda lalu coba lagi.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const darkPanelStyle = {
    backgroundColor: 'rgba(var(--theme-bg-deep-rgb), 0.9)',
    borderColor: 'rgba(var(--theme-accent-1-rgb), 0.52)',
  };

  const highContrastInputStyle = {
    backgroundColor: 'var(--theme-surface-card)',
    color: 'var(--theme-surface-text)',
    borderColor: 'var(--theme-accent-1)',
  };

  return (
    <RoyalGoldFrameSection
      id="wishes-rsvp"
      ariaLabel="Ucapan Doa dan Konfirmasi Kehadiran"
    >
      <div className="w-full space-y-6">
        {/* Header & Attendance Summary */}
        <div className="text-center space-y-2.5">
          <LuxuryReveal variant="kinetic-blur-rise">
            <SulapaEppaCrest className="mb-1.5" />
            <h2 className="font-script text-[34px] sm:text-[36px] leading-[1.15] text-[var(--theme-accent-2)] drop-shadow-[0_3px_12px_rgba(0,0,0,0.72)]">
              {config.wishesSection.heading}
            </h2>
          </LuxuryReveal>

          <LuxuryReveal variant="gold-line-draw" delayMs={80}>
            <SulapaEppaDivider />
          </LuxuryReveal>

          <div className="space-y-3">
            <LuxuryReveal variant="velvet-curtain-split" delayMs={120}>
              <p className="font-serif text-[15.5px] sm:text-[16px] leading-relaxed text-[var(--theme-text-light)]">
                {config.wishesSection.subtitle}
              </p>
            </LuxuryReveal>

            {/* Clear High-Contrast Attendance Summary */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <LuxuryReveal variant="card-flip-pop" delayMs={0} durationMs={680} className="h-full">
                <div
                  className="h-full rounded-xl border py-2.5 px-2 text-center"
                  style={darkPanelStyle}
                >
                  <p className="font-serif text-[20px] font-bold text-[var(--theme-text-light)] tabular-nums leading-none">
                    {stats.hadir}
                  </p>
                  <p className="mt-1 font-sans text-[11.5px] font-semibold text-emerald-200">
                    Hadir
                  </p>
                </div>
              </LuxuryReveal>
              <LuxuryReveal variant="card-flip-pop" delayMs={90} durationMs={680} className="h-full">
                <div
                  className="h-full rounded-xl border py-2.5 px-2 text-center"
                  style={darkPanelStyle}
                >
                  <p className="font-serif text-[20px] font-bold text-[var(--theme-text-light)] tabular-nums leading-none">
                    {stats.ragu}
                  </p>
                  <p className="mt-1 font-sans text-[11.5px] font-semibold text-amber-200">
                    Masih Ragu
                  </p>
                </div>
              </LuxuryReveal>
              <LuxuryReveal variant="card-flip-pop" delayMs={180} durationMs={680} className="h-full">
                <div
                  className="h-full rounded-xl border py-2.5 px-2 text-center"
                  style={darkPanelStyle}
                >
                  <p className="font-serif text-[20px] font-bold text-[var(--theme-text-light)] tabular-nums leading-none">
                    {stats.tidakHadir}
                  </p>
                  <p className="mt-1 font-sans text-[11.5px] font-semibold text-rose-200">
                    Tidak Hadir
                  </p>
                </div>
              </LuxuryReveal>
            </div>

            <LuxuryReveal variant="tracking-expand" delayMs={240}>
              <p className="font-sans text-[13px] font-semibold text-[var(--theme-accent-2)] tabular-nums">
                Total {stats.total} Ucapan &amp; Doa
              </p>
            </LuxuryReveal>
          </div>
        </div>

        {/* High-Contrast Readable Form */}
        <LuxuryReveal variant="royal-arch-unveil" delayMs={120} durationMs={960} className="w-full">
          <form
            onSubmit={handleSubmit}
            style={{
              backgroundColor: 'rgba(var(--theme-bg-deep-rgb), 0.92)',
              borderColor: 'rgba(var(--theme-accent-1-rgb), 0.62)',
            }}
            className="w-full rounded-2xl border p-5 space-y-4 shadow-[0_16px_38px_rgba(0,0,0,0.48)]"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="rsvp-nama"
                className="block font-sans text-[15px] font-semibold text-[var(--theme-text-light)]"
              >
                Nama
              </label>
              <input
                id="rsvp-nama"
                type="text"
                required
                maxLength={100}
                value={namaTamu}
                onChange={(e) => setNamaTamu(e.target.value)}
                placeholder="Tuliskan nama Anda..."
                style={highContrastInputStyle}
                className="w-full min-h-[48px] border rounded-xl px-4 py-3 text-base placeholder:opacity-60 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-2)] select-text transition-shadow"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="rsvp-kehadiran"
                className="block font-sans text-[15px] font-semibold text-[var(--theme-text-light)]"
              >
                Kehadiran
              </label>
              <select
                id="rsvp-kehadiran"
                value={statusHadir}
                onChange={(e) => setStatusHadir(e.target.value as AttendanceStatus)}
                style={highContrastInputStyle}
                className="w-full min-h-[48px] border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-2)] select-text transition-shadow cursor-pointer"
              >
                <option value="Hadir" style={highContrastInputStyle}>
                  Hadir
                </option>
                <option value="Tidak Hadir" style={highContrastInputStyle}>
                  Tidak Hadir
                </option>
                <option value="Masih Ragu" style={highContrastInputStyle}>
                  Masih Ragu
                </option>
              </select>
            </div>

            {statusHadir === 'Hadir' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="rsvp-jumlah"
                  className="block font-sans text-[15px] font-semibold text-[var(--theme-text-light)]"
                >
                  Jumlah Tamu
                </label>
                <select
                  id="rsvp-jumlah"
                  value={jumlahTamu}
                  onChange={(e) => setJumlahTamu(Number(e.target.value) || 1)}
                  style={highContrastInputStyle}
                  className="w-full min-h-[48px] border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-2)] select-text transition-shadow cursor-pointer"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n} style={highContrastInputStyle}>
                      {n} Orang
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="rsvp-ucapan"
                  className="block font-sans text-[15px] font-semibold text-[var(--theme-text-light)]"
                >
                  Ucapan &amp; Doa
                </label>
                <span className="text-[12.5px] text-[var(--theme-accent-2)] opacity-90 tabular-nums">
                  {isiUcapan.length}/600
                </span>
              </div>
              <textarea
                id="rsvp-ucapan"
                required
                rows={3}
                maxLength={600}
                value={isiUcapan}
                onChange={(e) => setIsiUcapan(e.target.value)}
                placeholder="Tuliskan doa dan ucapan hangat untuk kedua mempelai..."
                style={highContrastInputStyle}
                className="w-full border rounded-xl px-4 py-3 text-base leading-relaxed placeholder:opacity-60 focus:outline-none focus:ring-2 focus:ring-[var(--theme-accent-2)] select-text transition-shadow resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                background: 'var(--theme-accent-gradient)',
                color: 'var(--theme-bg-deep)',
              }}
              className="w-full min-h-[50px] py-3.5 px-6 text-base font-bold rounded-xl shadow-lg hover:brightness-105 active:scale-[0.98] disabled:opacity-60 transition-all inline-flex items-center justify-center gap-2 tracking-[0.04em] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-text-light)]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  <span>Mengirim...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{config.wishesSection.submitButtonLabel || 'Kirim Ucapan'}</span>
                </>
              )}
            </button>
          </form>
        </LuxuryReveal>

        {/* Scrollable Real-Time High-Contrast Wish Cards from Firestore */}
        <div className="w-full space-y-3">
          {isLoadingWishes ? (
            <div
              className="rounded-xl border py-8 px-4 text-center space-y-2"
              style={darkPanelStyle}
            >
              <Loader2 className="w-5 h-5 animate-spin text-[var(--theme-accent-2)] mx-auto" aria-hidden="true" />
              <p className="text-[14px] text-[var(--theme-text-light)]">Memuat doa &amp; ucapan tamu...</p>
            </div>
          ) : loadError ? (
            <div
              className="rounded-xl border border-rose-400/50 p-4 text-center text-[14px] text-rose-200"
              style={{ backgroundColor: 'rgba(var(--theme-bg-deep-rgb), 0.92)' }}
            >
              Tidak dapat memuat ucapan saat ini. Silakan muat ulang halaman.
            </div>
          ) : wishes.length === 0 ? (
            <div
              className="rounded-xl border py-8 px-5 text-center space-y-2"
              style={darkPanelStyle}
            >
              <MessageSquareHeart className="w-6 h-6 text-[var(--theme-accent-2)] mx-auto" aria-hidden="true" />
              <p className="font-serif text-[15.5px] leading-relaxed text-[var(--theme-text-light)]">
                Jadilah yang pertama menuliskan doa restu untuk kedua mempelai.
              </p>
            </div>
          ) : (
            <>
              <div className="max-h-[460px] overflow-y-auto space-y-3 pr-1">
                {displayedWishes.map((wish, idx) => {
                  const isNewlySubmitted = highlightedWishId === wish.id;
                  return (
                    <LuxuryReveal
                      key={wish.id}
                      variant={idx % 2 === 0 ? 'diagonal-left' : 'diagonal-right'}
                      delayMs={Math.min(idx, 5) * 65}
                      durationMs={680}
                    >
                      <article
                        style={darkPanelStyle}
                        className={`rounded-xl border p-4 space-y-2 shadow-[0_8px_20px_rgba(0,0,0,0.34)] transition-colors ${
                          isNewlySubmitted ? 'wish-gold-pulse' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="font-sans text-[16px] font-bold text-[var(--theme-accent-2)] leading-snug break-words">
                              {wish.namaTamu}
                            </h3>
                            <p className="mt-0.5 inline-flex items-center gap-1 text-[12px] text-[var(--theme-text-muted)] opacity-85">
                              <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>{formatWishTimestamp(wish.waktuKirim)}</span>
                            </p>
                          </div>
                          <AttendanceBadge status={wish.statusHadir} />
                        </div>

                        <p className="font-sans text-[15px] sm:text-[16px] leading-relaxed text-[var(--theme-text-light)] whitespace-pre-line break-words">
                          {wish.isiUcapan}
                        </p>
                      </article>
                    </LuxuryReveal>
                  );
                })}
              </div>

              {visibleCount < wishes.length && (
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + WISHES_PAGE_SIZE)}
                    style={{
                      backgroundColor: 'var(--theme-bg-deep)',
                      borderColor: 'rgba(var(--theme-accent-1-rgb), 0.78)',
                    }}
                    className="min-h-[46px] px-5 py-2.5 rounded-full hover:brightness-115 border text-[var(--theme-accent-2)] text-[14px] font-semibold tracking-[0.04em] transition-all cursor-pointer whitespace-nowrap"
                  >
                    Tampilkan Lebih Banyak ({wishes.length - visibleCount} lagi)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </RoyalGoldFrameSection>
  );
}
