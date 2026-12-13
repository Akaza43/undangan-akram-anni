import { Fragment, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Calendar } from 'lucide-react';
import { useWeddingSettings } from '../context/WeddingDataContext';
import type { WeddingSettings } from '../data/weddingData';
import { SmartImage } from './SmartImage';

const TARGET_EVENT_ISO = '2027-04-19T08:00:00+08:00';
const BASMALAH_ARABIC = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function calculateTimeLeft(targetIso: string): TimeLeft {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / 1000 / 60) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

function padTwo(val: number): string {
  return String(val).padStart(2, '0');
}

/** Dipisah agar detak tiap detik hanya menggambar ulang angka, bukan seluruh seksi. */
function CountdownDigits({ targetIso }: { targetIso: string }) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => calculateTimeLeft(targetIso));

  useEffect(() => {
    setTimeLeft(calculateTimeLeft(targetIso));
    const interval = window.setInterval(() => {
      setTimeLeft(calculateTimeLeft(targetIso));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [targetIso]);

  const countdownItems = [
    { label: 'Day', value: padTwo(timeLeft.days) },
    { label: 'Hrs', value: padTwo(timeLeft.hours) },
    { label: 'Min', value: padTwo(timeLeft.minutes) },
    { label: 'Sec', value: padTwo(timeLeft.seconds) },
  ];

  return (
    <>
      {countdownItems.map((item, idx) => (
        <Fragment key={item.label}>
          <div className="flex flex-col items-center min-w-[44px]">
            <span className="font-display text-[32px] sm:text-[36px] font-semibold leading-none text-white tabular-nums tracking-[0.02em] [text-shadow:0_2px_20px_rgba(0,0,0,0.75)]">
              {item.value}
            </span>
            <span className="font-display text-[12px] tracking-[0.1em] text-white/90 mt-1.5">
              {item.label}
            </span>
          </div>
          {idx < countdownItems.length - 1 && (
            <span
              aria-hidden="true"
              className="font-display text-[26px] sm:text-[30px] leading-none text-white/80 pt-0.5 select-none"
            >
              :
            </span>
          )}
        </Fragment>
      ))}
    </>
  );
}

const EVENT_DURATION_HOURS = 7;

/** Tanggal & lokasi diambil dari Panel Admin agar kalender tamu selalu sama dengan undangan. */
function buildGoogleCalendarUrl(settings: WeddingSettings, startIso: string): string {
  const parsed = new Date(startIso);
  const start = Number.isNaN(parsed.getTime()) ? new Date(TARGET_EVENT_ISO) : parsed;
  const end = new Date(start.getTime() + EVENT_DURATION_HOURS * 60 * 60 * 1000);
  const toCalendarStamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const venues = settings.events.map((evt) => evt.venue.trim()).filter(Boolean);
  const address = settings.events.find((evt) => evt.address.trim())?.address.trim();
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Pernikahan ${settings.coupleShort}`,
    dates: `${toCalendarStamp(start)}/${toCalendarStamp(end)}`,
    details: `Akad Nikah & Resepsi Pernikahan Adat Bugis ${settings.coupleShort}`,
    location: [[...new Set(venues)].join(' & '), address].filter(Boolean).join(', '),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function SaveTheDateSection() {
  const settings = useWeddingSettings();
  const targetIso = settings.eventIsoDate || TARGET_EVENT_ISO;
  const googleCalendarUrl = buildGoogleCalendarUrl(settings, targetIso);

  return (
    <section
      aria-label="Save The Date"
      className="relative w-full max-w-none min-w-0 min-h-[86svh] overflow-hidden bg-[#120c0d] flex flex-col justify-end"
    >
      {/* Foto pasangan Smart Auto-Fit — bagian atas terang jelas tanpa memotong wajah */}
      <SmartImage
        src={settings.media.saveTheDatePhoto}
        alt={settings.coupleShort}
        fitMode={settings.mediaFit?.saveTheDatePhoto ?? 'auto'}
        fallbackAspect={0.5625}
        objectPosition="object-top"
        loading="lazy"
        wrapperClassName="absolute inset-0 w-full h-full overflow-hidden"
      />

      {/* Gradasi gelap bertingkat (scrim): atas tetap terang agar wajah & mahkota jelas, bawah gelap pekat lembut agar teks sangat tajam */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/15 via-black/55 to-black/85"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-black/85 via-black/45 to-transparent"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full min-w-0 px-6 py-10 pt-48 sm:pt-52 text-left flex flex-col items-start">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-start w-full"
        >
          <h2 className="font-display text-[30px] sm:text-[34px] font-semibold tracking-[0.18em] text-white uppercase leading-tight [text-shadow:0_2px_20px_rgba(0,0,0,0.65)]">
            SAVE THE DATE
          </h2>
          {/* Garis tipis marun di bawah judul */}
          <span
            className="block w-16 h-[2px] bg-[var(--theme-accent)] mt-2.5 shadow-[0_0_8px_rgba(var(--theme-shadow-rgb),0.65)]"
            aria-hidden="true"
          />
        </motion.div>

        {/* Basmalah & Kutipan QS. Ar-Rum Ayat 21 — UTF-8 RTL Amiri putih bersih cerah dengan ruang harakat lega */}
        <motion.blockquote
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 w-full min-w-0 text-left"
        >
          <div className="w-full space-y-3">
            <p
              dir="rtl"
              lang="ar"
              className="arabic-script text-[22px] sm:text-[24px] leading-[2.15] text-white text-right [text-shadow:0_2px_16px_rgba(0,0,0,0.85)]"
            >
              {BASMALAH_ARABIC}
            </p>
            <p
              dir="rtl"
              lang="ar"
              className="arabic-script text-[18px] sm:text-[19.5px] leading-[2.15] text-white text-right [text-shadow:0_2px_16px_rgba(0,0,0,0.85)]"
            >
              {settings.quranQuote.arabic}
            </p>
          </div>

          <p className="font-serif-body text-[13.5px] leading-relaxed text-white/95 mt-4 text-left [text-shadow:0_1px_12px_rgba(0,0,0,0.75)]">
            {settings.quranQuote.translation}
          </p>
          <footer className="font-display text-[13.5px] font-semibold tracking-[0.06em] text-white/95 mt-2.5 text-left [text-shadow:0_1px_12px_rgba(0,0,0,0.75)]">
            {settings.quranQuote.surah}
          </footer>
        </motion.blockquote>

        {/* Hitung Mundur Polos Elegan menuju 19 April 2027 (DD : HH : MM : SS) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.65, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="my-6 inline-flex items-start gap-2.5 sm:gap-3.5 text-left"
          role="timer"
          aria-live="off"
          aria-label={`Hitung mundur menuju ${settings.dateDisplay}`}
        >
          <CountdownDigits targetIso={targetIso} />
        </motion.div>

        {/* Tombol kotak marun dengan garis putih tegas di atas dan bawah saja — langsung ke Google Calendar */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.65, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
          <a
            href={googleCalendarUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2.5 min-h-[44px] px-5 py-2 rounded-none [background-image:var(--theme-gradient)] hover:brightness-110 active:scale-[0.98] text-white font-display text-[12px] font-semibold tracking-[0.2em] uppercase border-t-2 border-b-2 border-white border-x-0 shadow-[0_8px_22px_rgba(0,0,0,0.45)] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">SAVE THE DATE</span>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
