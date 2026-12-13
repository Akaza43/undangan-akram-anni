import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from 'firebase/firestore/lite';
import { CornerDownRight, Send } from 'lucide-react';
import { useWeddingSettings } from '../context/WeddingDataContext';
import { GuestReply, GuestWish, MediaFitMode } from '../data/weddingData';
import { db, isBrowserOnline, withFirestoreRetry } from '../lib/firebase';
import { createSoftCopy } from '../lib/softCopy';
import { useInView } from '../lib/useInView';
import { PinnedBackdrop } from './PinnedBackdrop';
import { BugisHouse, FlyingBirds } from './SceneryAssets';
import { computeNeedsAmbientContain, SmartImage } from './SmartImage';

function formatRelativeOrDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Baru saja';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function toIsoString(raw: unknown): string {
  if (raw instanceof Timestamp) {
    return raw.toDate().toISOString();
  }
  if (typeof raw === 'string' && raw.length > 0) {
    return raw;
  }
  return new Date().toISOString();
}

function WishesPhoto({
  src,
  fitMode,
  imgClassName = '',
}: {
  src: string;
  fitMode: MediaFitMode;
  imgClassName?: string;
}) {
  return (
    <>
      <SmartImage
        src={src}
        alt=""
        ariaHidden
        fitMode={fitMode}
        fallbackAspect={0.5625}
        objectPosition="object-center"
        wrapperClassName="w-full h-full relative overflow-hidden"
        imgClassName={`brightness-95 ${imgClassName}`}
      />
      <div className="absolute inset-0 z-20 bg-gradient-to-b from-black/15 via-transparent to-black/25" />
    </>
  );
}

/** Versi buram 8px dari foto latar, untuk kaca es kartu ucapan. */
function useFrostedPhoto(
  src: string,
  fitMode: MediaFitMode,
  sectionRef: RefObject<HTMLElement | null>
): string | null {
  const isNear = useInView(sectionRef, '150% 0px');
  const [frosted, setFrosted] = useState<{ from: string; url: string } | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!isNear || !section) return;
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      const ratio = img.naturalWidth / img.naturalHeight;
      const boxWidth = section.clientWidth;
      const boxHeight = window.innerHeight;
      const isContained = computeNeedsAmbientContain(
        ratio,
        boxWidth / boxHeight,
        fitMode,
        false
      );
      const displayedWidth = isContained
        ? Math.min(boxWidth, boxHeight * ratio)
        : Math.max(boxWidth, boxHeight * ratio);
      void createSoftCopy(src, ratio, displayedWidth, {
        blurPx: 8,
        brightness: 1,
        saturate: 1,
      }).then((url) => {
        if (active && url) setFrosted({ from: src, url });
      });
    };
    img.src = src;
    return () => {
      active = false;
      img.onload = null;
    };
  }, [src, fitMode, isNear, sectionRef]);

  return frosted?.from === src ? frosted.url : null;
}

export function WishesSection() {
  const settings = useWeddingSettings();
  const sectionRef = useRef<HTMLElement | null>(null);
  const photoFitMode = settings.mediaFit?.wishesPhoto ?? 'auto';
  const frostedPhoto = useFrostedPhoto(settings.media.wishesPhoto, photoFitMode, sectionRef);
  const [wishes, setWishes] = useState<GuestWish[]>([]);

  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [formError, setFormError] = useState('');

  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyName, setReplyName] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);

  const fetchLiveWishes = useCallback(async () => {
    if (!isBrowserOnline()) return;
    try {
      const wishesQuery = query(
        collection(db, 'ucapan_doa'),
        orderBy('createdAt', 'desc'),
        limit(60)
      );
      const snapshot = await withFirestoreRetry(() => getDocs(wishesQuery));
      if (snapshot.empty) {
        setWishes([]);
        return;
      }
      const liveWishes: GuestWish[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const rawReplies = Array.isArray(d.replies) ? d.replies : [];
        return {
          id: docSnap.id,
          name: typeof d.name === 'string' ? d.name : 'Tamu Undangan',
          message: typeof d.message === 'string' ? d.message : '',
          createdAt: toIsoString(d.createdAtIso ?? d.createdAt),
          replies: rawReplies.map((r: Record<string, unknown>, idx: number) => ({
            id: typeof r.id === 'string' ? r.id : `${docSnap.id}-r-${idx}`,
            name: typeof r.name === 'string' ? r.name : 'Tamu',
            message: typeof r.message === 'string' ? r.message : '',
            createdAt: toIsoString(r.createdAt),
          })),
        };
      });
      setWishes(liveWishes);
    } catch {
      // Abaikan gangguan jaringan sementara
    }
  }, []);

  useEffect(() => {
    void fetchLiveWishes();
    const handleOnline = () => {
      void fetchLiveWishes();
    };
    const handleAdminWishesUpdated = () => {
      void fetchLiveWishes();
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('akram_anni_wishes_updated', handleAdminWishesUpdated);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener(
        'akram_anni_wishes_updated',
        handleAdminWishesUpdated
      );
    };
  }, [fetchLiveWishes]);

  const handleAddWish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) {
      setFormError('Mohon isi nama dan ucapan doa Anda.');
      return;
    }
    setFormError('');
    setIsSending(true);

    const nowIso = new Date().toISOString();
    const trimmedName = name.trim();
    const trimmedMsg = message.trim();

    // Tampilkan langsung tanpa perlu muat ulang (optimistic update)
    const optimisticId = `temp-${Date.now()}`;
    const optimisticWish: GuestWish = {
      id: optimisticId,
      name: trimmedName,
      message: trimmedMsg,
      createdAt: nowIso,
      replies: [],
    };
    setWishes((prev) => [optimisticWish, ...prev]);

    setName('');
    setMessage('');

    try {
      const docRef = await Promise.race([
        addDoc(collection(db, 'ucapan_doa'), {
          name: trimmedName,
          message: trimmedMsg,
          createdAt: serverTimestamp(),
          createdAtIso: nowIso,
          replies: [],
        }),
        new Promise<never>((_, reject) =>
          window.setTimeout(() => reject(new Error('timeout')), 6000)
        ),
      ]);
      setWishes((prev) =>
        prev.map((item) =>
          item.id === optimisticId ? { ...item, id: docRef.id } : item
        )
      );
      void fetchLiveWishes();
    } catch {
      // Tetap tampil di state lokal bila jaringan lambat
    } finally {
      setIsSending(false);
    }
  };

  const handleAddReply = async (e: React.FormEvent, wishId: string) => {
    e.preventDefault();
    if (!replyName.trim() || !replyMessage.trim()) return;
    setIsSendingReply(true);

    const newReply: GuestReply = {
      id: `rep-${Date.now()}`,
      name: replyName.trim(),
      message: replyMessage.trim(),
      createdAt: new Date().toISOString(),
    };

    // Tampilkan langsung tanpa muat ulang
    setWishes((prev) =>
      prev.map((item) =>
        item.id === wishId
          ? { ...item, replies: [...item.replies, newReply] }
          : item
      )
    );

    setReplyName('');
    setReplyMessage('');
    setReplyingToId(null);

    try {
      if (!wishId.startsWith('temp-')) {
        await Promise.race([
          updateDoc(doc(db, 'ucapan_doa', wishId), {
            replies: arrayUnion(newReply),
          }),
          new Promise((_, reject) =>
            window.setTimeout(() => reject(new Error('timeout')), 6000)
          ),
        ]);
      }
    } catch {
      // Tetap tampil di state lokal
    } finally {
      setIsSendingReply(false);
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Ucapan dan Doa"
      className="relative z-10 w-full max-w-none min-w-0 min-h-[100svh] bg-[#120c0b] pinned-window py-10 flex items-center justify-center"
    >
      {/* Latar berwarna penuh TAJAM & TERANG, terkunci ke layar HP */}
      <PinnedBackdrop>
        <WishesPhoto src={settings.media.wishesPhoto} fitMode={photoFitMode} />
      </PinnedBackdrop>

      {/* Kartu kaca es bening meluncur mulus di atas foto tajam */}
      <div className="relative z-10 w-[90%] max-w-none md:max-w-[432px] mx-auto my-8 rounded-2xl border border-[var(--theme-accent-soft)]/60 shadow-[0_8px_32px_rgba(0,0,0,0.35)] px-5 py-7">
        {/* Kaca es: foto yang sama versi buram, terkunci di posisi yang sama, tanpa backdrop-filter */}
        <div className="pinned-window frosted-pane absolute inset-0 -z-10 rounded-[inherit]">
          <PinnedBackdrop>
            <WishesPhoto
              src={frostedPhoto ?? settings.media.wishesPhoto}
              fitMode={photoFitMode}
              imgClassName={frostedPhoto ? '' : 'blur-[8px]'}
            />
          </PinnedBackdrop>
          <div className="absolute inset-0 bg-black/30" aria-hidden="true" />
        </div>

        {/* Puncak kartu: ikon rumah bugis mini rapi + judul Ucapan Doa */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className="relative flex flex-col items-center justify-center">
            <div className="mb-0.5 opacity-90">
              <FlyingBirds color="var(--theme-accent-bright)" dense />
            </div>
            <BugisHouse className="w-36 h-auto mx-auto mb-2" />
          </div>

          <h2 className="flex flex-wrap items-baseline justify-center gap-x-2">
            <span className="font-script text-[2.95rem] sm:text-[3.15rem] leading-none text-white [text-shadow:0_2px_16px_rgba(0,0,0,0.45)]">
              Ucapan
            </span>
            <span className="font-display text-[28px] sm:text-[30px] font-semibold tracking-[0.06em] text-white leading-none [text-shadow:0_2px_16px_rgba(0,0,0,0.45)]">
              Doa
            </span>
          </h2>

          <p className="font-serif-body text-[14px] leading-[1.6] text-white/95 mt-2 [text-shadow:0_1px_4px_rgba(0,0,0,0.55)]">
            {settings.texts.wishesSubtitle}
          </p>
        </div>

        <form onSubmit={handleAddWish} className="space-y-3" noValidate>
          <div>
            <label htmlFor="wish-name" className="sr-only">
              Nama Anda
            </label>
            <input
              id="wish-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama Anda"
              className="w-full min-h-[44px] rounded-lg bg-black/20 border border-white/45 text-white placeholder:text-white/75 px-3.5 py-2 text-[14px] focus:outline-none focus:border-white/75 focus:ring-1 focus:ring-white/45 transition-colors"
            />
          </div>
          <div>
            <label htmlFor="wish-message" className="sr-only">
              Tulis Ucapan &amp; Doa
            </label>
            <textarea
              id="wish-message"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`Tulis ucapan dan doa untuk ${settings.coupleShort}...`}
              className="w-full rounded-lg bg-black/20 border border-white/45 text-white placeholder:text-white/75 px-3.5 py-2.5 text-[14px] resize-none focus:outline-none focus:border-white/75 focus:ring-1 focus:ring-white/45 transition-colors"
            />
          </div>

          {formError && (
            <p role="alert" className="text-[12.5px] text-[#FFB3B6] text-center">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={isSending}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg [background-image:var(--theme-gradient)] hover:brightness-110 active:scale-[0.98] disabled:opacity-65 text-white font-display text-[13px] font-semibold tracking-[0.18em] uppercase border border-[var(--theme-accent-bright)]/70 transition-all duration-200 shadow-lg focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
          >
            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">
              {isSending ? 'Mengirim...' : 'Kirim Ucapan'}
            </span>
          </button>
        </form>

        {/* Daftar ucapan real-time dari Firebase Firestore lengkap dengan waktu & tombol Reply */}
        <div className="mt-6 pt-5 border-t border-white/25 space-y-3 max-h-[380px] overflow-y-auto scroll-touch overscroll-contain pr-1">
          {wishes.length === 0 ? (
            <p className="rounded-lg bg-black/20 border border-white/35 px-4 py-4 text-center font-serif-body text-[13.5px] leading-relaxed text-white/90">
              Belum ada ucapan doa. Jadilah yang pertama memberikan doa restu untuk Akram &amp; Anni.
            </p>
          ) : (
            wishes.map((wish) => {
            const isReplying = replyingToId === wish.id;
            return (
              <article
                key={wish.id}
                className="rounded-lg bg-black/20 border border-white/45 px-4 py-3.5"
              >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-[14.5px] font-semibold text-white">
                      {wish.name}
                    </h3>
                    <time
                      dateTime={wish.createdAt}
                      className="text-[11.5px] text-white/65 shrink-0 tabular-nums"
                    >
                      {formatRelativeOrDate(wish.createdAt)}
                    </time>
                  </div>

                  <p className="font-serif-body text-[14px] leading-[1.6] text-white/90 mt-1.5">
                    {wish.message}
                  </p>

                  <div className="mt-2 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingToId(isReplying ? null : wish.id);
                        setReplyName('');
                        setReplyMessage('');
                      }}
                      className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 text-[12px] font-medium text-[var(--theme-accent-bright)] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-white rounded cursor-pointer"
                    >
                      <CornerDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isReplying ? 'Batal' : 'Reply'}</span>
                    </button>
                  </div>

                  {wish.replies.length > 0 && (
                    <div className="mt-2 pl-3 border-l border-white/25 space-y-2.5">
                      {wish.replies.map((rep) => (
                        <div key={rep.id} className="text-left">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-display text-[13px] font-semibold text-white">
                              {rep.name}
                            </span>
                            <time
                              dateTime={rep.createdAt}
                              className="text-[11px] text-white/60 shrink-0 tabular-nums"
                            >
                              {formatRelativeOrDate(rep.createdAt)}
                            </time>
                          </div>
                          <p className="font-serif-body text-[13.5px] leading-[1.55] text-white/85 mt-0.5">
                            {rep.message}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {isReplying && (
                    <form
                      onSubmit={(e) => handleAddReply(e, wish.id)}
                      className="mt-2.5 pt-2.5 border-t border-white/15 space-y-2"
                    >
                      <input
                        type="text"
                        value={replyName}
                        onChange={(e) => setReplyName(e.target.value)}
                        placeholder="Nama Anda"
                        required
                        className="w-full min-h-[40px] rounded-lg bg-black/20 border border-white/45 text-white placeholder:text-white/75 px-3 py-1.5 text-[13px] focus:outline-none focus:border-white/75 focus:ring-1 focus:ring-white/45 transition-colors"
                      />
                      <input
                        type="text"
                        value={replyMessage}
                        onChange={(e) => setReplyMessage(e.target.value)}
                        placeholder="Tulis balasan..."
                        required
                        className="w-full min-h-[40px] rounded-lg bg-black/20 border border-white/45 text-white placeholder:text-white/75 px-3 py-1.5 text-[13px] focus:outline-none focus:border-white/75 focus:ring-1 focus:ring-white/45 transition-colors"
                      />
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={isSendingReply}
                          className="min-h-[40px] px-4 py-1.5 rounded-lg [background-image:var(--theme-gradient)] hover:brightness-110 border border-[var(--theme-accent-bright)]/70 disabled:opacity-65 text-white text-[12px] font-medium transition-colors cursor-pointer"
                        >
                          {isSendingReply ? 'Mengirim...' : 'Kirim Balasan'}
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
