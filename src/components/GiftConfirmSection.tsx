import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Send } from 'lucide-react';
import {
  collection,
  doc,
  type DocumentReference,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore/lite';
import { useWeddingSettings } from '../context/WeddingDataContext';
import { db, isBrowserOnline } from '../lib/firebase';
import { BugisHouse, FlyingBirds, MarblePaperBackground } from './SceneryAssets';

const SAVE_TIMEOUT_MS = 12000;

const FIELD_CLASS =
  'w-full rounded-xl border border-[var(--theme-accent-soft)] bg-white/75 px-3.5 font-serif-body text-[16px] text-[var(--theme-text-dark)] placeholder:text-[var(--theme-text-body)]/70 focus:outline-none focus:border-[var(--theme-primary)] focus:ring-2 focus:ring-[var(--theme-primary)]/15 transition-colors';

const LABEL_CLASS =
  'block font-display text-[13px] font-bold tracking-[0.06em] text-[var(--theme-primary)] mb-1.5';

export function GiftConfirmSection() {
  const settings = useWeddingSettings();
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSent, setIsSent] = useState(false);
  // ID dipakai ulang saat tamu mencoba lagi, sehingga sinyal lemah tidak membuat data ganda
  const pendingRef = useRef<DocumentReference | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSent(false);

    const cleanName = name.trim();
    const cleanMessage = message.trim();
    if (!cleanName || !cleanMessage) {
      setErrorMsg(
        cleanName ? 'Mohon tulis ucapan Anda.' : 'Mohon isi nama Anda terlebih dahulu.'
      );
      return;
    }
    if (!isBrowserOnline()) {
      setErrorMsg('Tidak ada koneksi internet. Sambungkan internet lalu kirim lagi.');
      return;
    }

    setErrorMsg('');
    setIsSaving(true);
    pendingRef.current ??= doc(collection(db, 'gift_confirmations'));
    let timer = 0;
    try {
      await Promise.race([
        setDoc(pendingRef.current, {
          name: cleanName,
          message: cleanMessage,
          createdAt: serverTimestamp(),
          createdAtIso: new Date().toISOString(),
        }),
        new Promise<never>((_, reject) => {
          timer = window.setTimeout(() => reject(new Error('timeout')), SAVE_TIMEOUT_MS);
        }),
      ]);
      pendingRef.current = null;
      setName('');
      setMessage('');
      setIsSent(true);
    } catch {
      setErrorMsg('Konfirmasi belum terkirim. Silakan coba beberapa saat lagi.');
    } finally {
      window.clearTimeout(timer);
      setIsSaving(false);
    }
  };

  return (
    <section
      aria-label="Gift Confirm"
      className="relative w-full max-w-none min-w-0 pt-4 pb-6 flex flex-col items-center overflow-x-clip"
    >
      {/* Kartu kubah gading yang sama dengan Wedding Gift & Wedding Guide */}
      <motion.div
        initial={{ opacity: 0, y: 26 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-[88%] max-w-none md:max-w-[420px] rounded-t-[190px] rounded-b-[140px] border-[7px] border-[var(--theme-bg-card)]/95 ring-1 ring-[var(--theme-accent-soft)]/50 shadow-2xl p-[5px] bg-[var(--theme-bg-card-deep)]/92"
      >
        <div className="relative w-full rounded-t-[184px] rounded-b-[134px] overflow-hidden border border-[var(--theme-accent-soft)]/55 shadow-[inset_0_2px_10px_rgba(255,255,255,0.88),inset_0_-4px_12px_rgba(128,102,84,0.16)] bg-[var(--theme-bg-card)]">
          <div className="absolute inset-0 z-0 pointer-events-none select-none">
            <MarblePaperBackground />
          </div>

          <div className="relative z-10 px-7 pt-14 pb-20 text-center flex flex-col items-center">
            <div className="relative w-44 h-24 flex items-end justify-center mb-2">
              <div className="absolute top-0 inset-x-0 flex justify-center">
                <FlyingBirds color="var(--theme-primary)" dense />
              </div>
              <BugisHouse className="w-28 h-auto relative z-10" />
            </div>

            <h2 className="flex flex-wrap items-baseline justify-center gap-x-2 mt-2 px-1">
              <motion.span
                initial={{ opacity: 0, x: -52 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="font-script text-[3rem] sm:text-[3.2rem] leading-[1.1] text-[var(--theme-text-heading)] inline-block"
              >
                Gift
              </motion.span>
              <motion.span
                initial={{ opacity: 0, x: 52 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-[28px] sm:text-[31px] font-semibold tracking-[0.06em] text-[var(--theme-text-heading)] leading-none inline-block"
              >
                Confirm
              </motion.span>
            </h2>

            <p className="font-serif-body italic text-[14.5px] leading-[1.65] text-[var(--theme-text-body)] mt-2.5 max-w-[270px]">
              {settings.texts.giftConfirmIntro}
            </p>

            <form
              onSubmit={handleSubmit}
              className="w-full mt-6 space-y-4 text-left"
              noValidate
            >
              <div>
                <label htmlFor="gift-name" className={LABEL_CLASS}>
                  Nama
                </label>
                <input
                  id="gift-name"
                  type="text"
                  autoComplete="name"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama Anda"
                  className={`${FIELD_CLASS} min-h-[46px] py-2`}
                />
              </div>

              <div>
                <label htmlFor="gift-message" className={LABEL_CLASS}>
                  Ucapan
                </label>
                <textarea
                  id="gift-message"
                  rows={3}
                  maxLength={500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tulis ucapan Anda"
                  className={`${FIELD_CLASS} py-2.5 resize-none`}
                />
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="font-serif-body text-[14px] font-semibold text-[#9b1c1c] text-center"
                >
                  {errorMsg}
                </p>
              )}
              {isSent && (
                <p
                  role="status"
                  className="font-serif-body text-[14px] font-semibold text-[#0c6b3b] flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Konfirmasi Anda sudah diterima.</span>
                </p>
              )}

              <div className="flex justify-center pt-1">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-7 py-2 rounded-full [background-image:var(--theme-gradient)] hover:brightness-110 active:scale-[0.98] disabled:opacity-70 text-white font-display text-[12.5px] font-semibold tracking-[0.08em] border border-[var(--theme-accent-bright)]/55 transition-all duration-200 shadow-[0_6px_16px_rgba(var(--theme-shadow-rgb),0.26)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)] cursor-pointer"
                >
                  <span className="whitespace-nowrap">
                    {isSaving ? 'Mengirim...' : 'Kirim Konfirmasi'}
                  </span>
                  <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
