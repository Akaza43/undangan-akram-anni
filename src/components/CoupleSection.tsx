import { motion } from 'motion/react';
import { Instagram } from 'lucide-react';
import { useWeddingSettings } from '../context/WeddingDataContext';
import { SmartImage } from './SmartImage';

const revealEase = [0.16, 1, 0.3, 1] as const;

export function CoupleSection() {
  const settings = useWeddingSettings();

  return (
    <section aria-label="Profil Mempelai" className="relative w-full max-w-none min-w-0 bg-white overflow-x-clip">
      {/* Mempelai Pria (Akram) di atas — Smart Auto-Fit tanpa memotong wajah */}
      <div className="relative w-full min-h-[82svh] overflow-hidden bg-[#1e1514]">
        <SmartImage
          src={settings.groom.portrait}
          alt={settings.groom.fullName}
          fitMode={settings.mediaFit?.groomPortrait ?? 'auto'}
          fallbackAspect={0.62}
          objectPosition="object-top"
          loading="lazy"
          wrapperClassName="absolute inset-0 w-full h-full overflow-hidden"
        />

        {/* Gradasi hitam halus HANYA di 36% bagian paling bawah foto */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-t from-black/85 via-black/48 to-transparent"
          aria-hidden="true"
        />

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.75, ease: revealEase }}
          className="relative z-10 min-h-[82svh] flex flex-col justify-end items-start text-left px-6 pb-8 pt-16"
        >
          <h2 className="font-playfair text-[clamp(1.35rem,5.8vw,1.6875rem)] font-bold leading-[1.2] text-white max-w-full break-words [text-shadow:0_2px_20px_rgba(0,0,0,0.55)]">
            {settings.groom.fullName}
          </h2>
          <p className="font-serif-body text-[15px] leading-[1.55] text-white mt-2 max-w-[330px] [text-shadow:0_1px_12px_rgba(0,0,0,0.55)]">
            {settings.groom.parents}
          </p>

          <a
            href={settings.groom.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 rounded-none [background-image:var(--theme-gradient)] hover:brightness-110 active:scale-[0.98] text-white font-display text-[12px] font-semibold tracking-[0.22em] uppercase border-t-2 border-b-2 border-white border-x-0 shadow-[0_6px_18px_rgba(0,0,0,0.35)] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <Instagram className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">INSTAGRAM</span>
          </a>
        </motion.div>
      </div>

      {/* Pemisah elegan berpola tenun halus dengan bingkai simbol "&" & tanggal mikro */}
      <div className="relative w-full bg-[var(--theme-bg-card)] py-7 px-6 overflow-hidden text-center flex flex-col items-center justify-center">
        {/* Garis pemisah emas tipis di tepi atas & bawah blok */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[var(--theme-accent-soft)]/70 to-transparent"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-[var(--theme-accent-soft)]/70 to-transparent"
          aria-hidden="true"
        />

        {/* Pola SVG geometris/tenun tipis super samar */}
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.06]"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id="couple-tenun-lattice"
              width="28"
              height="28"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M14 2L26 14L14 26L2 14Z"
                fill="none"
                stroke="var(--theme-primary)"
                strokeWidth="0.9"
              />
              <path
                d="M14 7L21 14L14 21L7 14Z"
                fill="none"
                stroke="var(--theme-primary)"
                strokeWidth="0.7"
              />
              <circle cx="14" cy="14" r="1.1" fill="var(--theme-primary)" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#couple-tenun-lattice)" />
        </svg>

        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.65, ease: revealEase }}
          className="relative z-10 w-full max-w-[320px] flex flex-col items-center"
        >
          <div className="w-full flex items-center justify-center gap-3">
            {/* Garis aksen kiri + ornamen belah ketupat kecil */}
            <div className="flex-1 flex items-center gap-2" aria-hidden="true">
              <span className="flex-1 h-[1px] bg-gradient-to-r from-transparent to-[var(--theme-accent-soft)]" />
              <span className="w-1.5 h-1.5 rotate-45 bg-[var(--theme-primary)] ring-1 ring-[var(--theme-accent-soft)]/85 shrink-0" />
            </div>

            {/* Bingkai tipis lingkaran/belah ketupat ganda halus membungkus "&" */}
            <div className="relative w-16 h-16 rounded-full border border-[var(--theme-accent-soft)]/60 bg-[var(--theme-bg-card)]/90 shadow-[0_6px_18px_rgba(var(--theme-shadow-rgb),0.1)] flex items-center justify-center shrink-0">
              <span
                className="pointer-events-none absolute inset-1.5 rounded-full border border-[var(--theme-accent-soft)]/35"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute inset-[9px] rotate-45 border border-[var(--theme-accent-soft)]/35"
                aria-hidden="true"
              />
              <span
                aria-hidden="true"
                className="relative z-10 font-display italic text-4xl font-medium leading-none text-[var(--theme-primary)] select-none pr-0.5"
              >
                &amp;
              </span>
            </div>

            {/* Ornamen belah ketupat kecil + garis aksen kanan */}
            <div className="flex-1 flex items-center gap-2" aria-hidden="true">
              <span className="w-1.5 h-1.5 rotate-45 bg-[var(--theme-primary)] ring-1 ring-[var(--theme-accent-soft)]/85 shrink-0" />
              <span className="flex-1 h-[1px] bg-gradient-to-l from-transparent to-[var(--theme-accent-soft)]" />
            </div>
          </div>

          <p className="mt-3 font-display text-[10px] font-semibold tracking-[0.35em] text-[var(--theme-accent-muted)] tabular-nums select-none">
            {settings.texts.coupleDividerDate}
          </p>
        </motion.div>
      </div>

      {/* Mempelai Wanita (Anni) di bawah — Smart Auto-Fit tanpa memotong wajah */}
      <div className="relative w-full min-h-[82svh] overflow-hidden bg-[#1e1514]">
        <SmartImage
          src={settings.bride.portrait}
          alt={settings.bride.fullName}
          fitMode={settings.mediaFit?.bridePortrait ?? 'auto'}
          fallbackAspect={0.62}
          objectPosition="object-top"
          loading="lazy"
          wrapperClassName="absolute inset-0 w-full h-full overflow-hidden"
        />

        {/* Gradasi hitam halus HANYA di 36% bagian paling bawah foto */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-t from-black/85 via-black/48 to-transparent"
          aria-hidden="true"
        />

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.75, ease: revealEase }}
          className="relative z-10 min-h-[82svh] flex flex-col justify-end items-start text-left px-6 pb-8 pt-16"
        >
          <h2 className="font-playfair text-[clamp(1.35rem,5.8vw,1.6875rem)] font-bold leading-[1.2] text-white max-w-full break-words [text-shadow:0_2px_20px_rgba(0,0,0,0.55)]">
            {settings.bride.fullName}
          </h2>
          <p className="font-serif-body text-[15px] leading-[1.55] text-white mt-2 max-w-[330px] [text-shadow:0_1px_12px_rgba(0,0,0,0.55)]">
            {settings.bride.parents}
          </p>

          <a
            href={settings.bride.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 rounded-none [background-image:var(--theme-gradient)] hover:brightness-110 active:scale-[0.98] text-white font-display text-[12px] font-semibold tracking-[0.22em] uppercase border-t-2 border-b-2 border-white border-x-0 shadow-[0_6px_18px_rgba(0,0,0,0.35)] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <Instagram className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">INSTAGRAM</span>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
