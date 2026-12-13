import { useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MailOpen } from 'lucide-react';
import { useWeddingSettings } from '../context/WeddingDataContext';
import { AutoFitText } from './AutoFitText';
import { SmartImage } from './SmartImage';

function getGuestNameFromUrl(): string {
  if (typeof window === 'undefined') return 'Tamu Undangan';
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('to');
    if (!raw) return 'Tamu Undangan';
    const cleaned = raw.replace(/\+/g, ' ').trim();
    return cleaned.length > 0 ? cleaned : 'Tamu Undangan';
  } catch {
    return 'Tamu Undangan';
  }
}

export function OpeningCover({
  isOpen,
  onOpen,
}: {
  isOpen: boolean;
  onOpen: () => void;
}) {
  const settings = useWeddingSettings();
  const guestName = useMemo(() => getGuestNameFromUrl(), []);

  // Kunci guliran halaman saat sampul depan masih tertutup, lalu aktifkan kembali saat dibuka
  useEffect(() => {
    if (!isOpen) {
      document.documentElement.style.overflowY = 'hidden';
      document.body.style.overflowY = 'hidden';
    } else {
      document.documentElement.style.overflowY = '';
      document.body.style.overflowY = '';
    }
    return () => {
      document.documentElement.style.overflowY = '';
      document.body.style.overflowY = '';
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {!isOpen && (
        <motion.div
          key="opening-cover"
          initial={{ y: 0, opacity: 1 }}
          exit={{
            y: '-100%',
            opacity: 0,
            transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] },
          }}
          role="dialog"
          aria-modal="true"
          aria-label={`Sampul Undangan Pernikahan ${settings.coupleShort}`}
          className="fixed inset-0 h-[100dvh] w-full max-w-none min-w-0 z-[9998] bg-[var(--theme-bg)] md:bg-[var(--theme-bg-outer)] overflow-x-clip"
        >
          {/* Wadah sampul penuh 100% pada layar HP (<768px), terpusat max 480px pada desktop (>=768px) */}
          <div className="relative w-full max-w-none min-w-0 md:max-w-[480px] md:mx-auto h-[100dvh] overflow-hidden bg-[#1e1514] md:shadow-[0_0_54px_rgba(72,44,32,0.18)] flex flex-col justify-between">
            {/* Foto pasangan Smart Auto-Fit — wajah aman, tanpa terpotong */}
            <SmartImage
              src={settings.media.coverPhoto}
              alt={settings.coupleShort}
              fitMode={settings.mediaFit?.coverPhoto ?? 'auto'}
              fallbackAspect={0.5625}
              objectPosition="object-top"
              loading="eager"
              fetchPriority="high"
              wrapperClassName="absolute inset-0 w-full h-full overflow-hidden select-none"
              imgClassName="select-none"
            />

            {/* Gradasi gelap tipis HANYA di tepi atas & bawah agar wajah pasangan tetap terang jelas */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[28%] bg-gradient-to-b from-[#120b0c]/75 via-[#120b0c]/30 to-transparent"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-[#120b0c]/88 via-[#120b0c]/48 to-transparent"
              aria-hidden="true"
            />

            {/* Bagian Atas Layar: THE WEDDING OF & Akram & Anni */}
            <motion.header
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 px-6 pt-12 text-center flex flex-col items-center"
            >
              <p className="font-display text-[12px] font-semibold tracking-[0.32em] uppercase text-[#FAF5EB] [text-shadow:0_2px_16px_rgba(0,0,0,0.6)]">
                {settings.openingKicker}
              </p>
              <div className="w-full max-w-[400px] mt-2">
                <AutoFitText
                  as="h1"
                  text={settings.coupleShort}
                  maxFontSize={52}
                  minFontSize={26}
                  safetyPadding={10}
                  className="font-script leading-[1.12] text-white px-2 [text-shadow:0_4px_36px_rgba(0,0,0,0.65)]"
                />
              </div>
            </motion.header>

            {/* Bagian Bawah Layar: Sapaan, Nama Tamu (?to=), dan tombol marun persegi tajam bergaris tipis putih */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 px-6 pb-12 text-center flex flex-col items-center"
            >
              <p className="font-serif-body text-[14px] tracking-[0.04em] text-[#FAF5EB]/95 [text-shadow:0_2px_12px_rgba(0,0,0,0.65)]">
                {settings.openingGreeting}
              </p>

              <p className="font-playfair text-[22px] sm:text-[24px] font-semibold tracking-[0.02em] text-white mt-1.5 w-full max-w-full md:max-w-[360px] truncate [text-shadow:0_3px_28px_rgba(0,0,0,0.75)]">
                {guestName}
              </p>

              <button
                type="button"
                onClick={onOpen}
                className="mt-5 inline-flex items-center justify-center gap-2.5 min-h-[46px] px-8 py-2.5 rounded-[2px] [background-image:var(--theme-gradient)] hover:brightness-110 active:scale-[0.98] text-white font-display text-[13px] font-semibold tracking-[0.2em] uppercase border border-[var(--theme-accent-bright)]/75 shadow-[0_10px_28px_rgba(18,8,10,0.5)] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
              >
                <MailOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap">{settings.openingButtonText}</span>
              </button>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
