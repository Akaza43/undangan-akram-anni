import { motion } from 'motion/react';
import { Heart, MapPin } from 'lucide-react';
import { useWeddingSettings } from '../context/WeddingDataContext';
import {
  FlyingBirds,
  MarblePaperBackground,
  StickyBackdrop,
} from './SceneryAssets';

const revealEase = [0.16, 1, 0.3, 1] as const;

/**
 * Ikon inline SVG siluet tajam Masjid berkubah & menara warna marun pekat (#64181e, 56px).
 */
function MosqueSilhouetteSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width="56"
      height="56"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Bulan sabit & puncak kubah utama */}
      <path
        d="M32 4.5v5.5M30.5 7.2a2.2 2.2 0 1 0 3 0 1.7 1.7 0 1 1-3 0Z"
        fill="var(--theme-primary)"
        stroke="var(--theme-primary)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* Kubah utama bawang yang anggun */}
      <path
        d="M32 10.5C24.8 14.8 19.5 20.6 19.5 27.5h25c0-6.9-5.3-12.7-12.5-17Z"
        fill="var(--theme-primary)"
      />
      {/* Kubah samping kiri & kanan */}
      <path
        d="M17.5 24.5c-3.4 2.2-5.5 4.9-5.5 8h11c0-3.1-2.1-5.8-5.5-8Z"
        fill="var(--theme-primary)"
      />
      <path
        d="M46.5 24.5c-3.4 2.2-5.5 4.9-5.5 8h11c0-3.1-2.1-5.8-5.5-8Z"
        fill="var(--theme-primary)"
      />
      {/* Menara kiri ramping */}
      <path
        d="M8.5 14v3.2M6.2 22.8c0-2.6 1.2-4.6 2.3-5.8 1.1 1.2 2.3 3.2 2.3 5.8H6.2Z"
        fill="var(--theme-primary)"
        stroke="var(--theme-primary)"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <rect x="6.3" y="23.5" width="4.4" height="31.5" fill="var(--theme-primary)" />
      <rect x="5.3" y="23.2" width="6.4" height="2" rx="0.8" fill="var(--theme-primary)" />
      <rect x="5.3" y="34" width="6.4" height="1.8" rx="0.6" fill="var(--theme-primary)" />
      {/* Menara kanan ramping */}
      <path
        d="M55.5 14v3.2M53.2 22.8c0-2.6 1.2-4.6 2.3-5.8 1.1 1.2 2.3 3.2 2.3 5.8h-4.6Z"
        fill="var(--theme-primary)"
        stroke="var(--theme-primary)"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <rect x="53.3" y="23.5" width="4.4" height="31.5" fill="var(--theme-primary)" />
      <rect x="52.3" y="23.2" width="6.4" height="2" rx="0.8" fill="var(--theme-primary)" />
      <rect x="52.3" y="34" width="6.4" height="1.8" rx="0.6" fill="var(--theme-primary)" />
      {/* Badan utama masjid dengan lengkung pintu & jendela */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12.5 32.5h39v22.5h-39V32.5ZM32 39.2c-3.3 0-5.5 2.7-5.5 6.4V55h11v-9.4c0-3.7-2.2-6.4-5.5-6.4Zm-12.5 3.6c-1.7 0-2.8 1.4-2.8 3.3V51h5.6v-4.9c0-1.9-1.1-3.3-2.8-3.3Zm25 0c-1.7 0-2.8 1.4-2.8 3.3V51h5.6v-4.9c0-1.9-1.1-3.3-2.8-3.3Z"
        fill="var(--theme-primary)"
      />
      {/* Lis atap & tangga dasar */}
      <rect x="11.5" y="28.2" width="41" height="2.4" rx="1" fill="var(--theme-primary)" />
      <rect x="4" y="55" width="56" height="3" rx="1.2" fill="var(--theme-primary)" />
    </svg>
  );
}

/**
 * Ikon inline SVG siluet tajam Gelas Koktail dengan irisan jeruk di bibir gelas warna tema.
 */
function CocktailGlassSilhouetteSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width="54"
      height="54"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Irisan jeruk/sitrus bertengger di bibir kanan gelas */}
      <circle
        cx="46.5"
        cy="17.5"
        r="8.2"
        fill="var(--theme-primary)"
      />
      {/* Potongan segmen irisan jeruk */}
      <path
        d="M46.5 11.4v5.2m0 1.8v5.2M40.4 17.5h5.2m1.8 0h5.2M42.2 13.2l3.4 3.4m1.8 1.8 3.4 3.4M50.8 13.2l-3.4 3.4m-1.8 1.8-3.4 3.4"
        stroke="#f5efe5"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      {/* Sedotan ramping miring */}
      <path
        d="M21 8.5l8.8 17.5"
        stroke="var(--theme-primary)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Mangkuk gelas koktail segitiga/martini elegan */}
      <path
        d="M12.5 16.5h36.5c.8 0 1.2.95.65 1.55L32.8 36.2a2.5 2.5 0 0 1-3.6 0L11.85 18.05c-.55-.6-.15-1.55.65-1.55Z"
        fill="var(--theme-primary)"
      />
      {/* Garis pantulan permukaan cairan tipis elegan */}
      <path
        d="M17.5 20.5h26.5"
        stroke="#f5efe5"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.82"
      />
      {/* Tangkai gelas ramping */}
      <rect x="29.5" y="35.5" width="3" height="17.5" rx="1" fill="var(--theme-primary)" />
      {/* Alas/kaki gelas kokoh elegan */}
      <path
        d="M20.5 55.5c0-1.6 4.7-3 10.5-3s10.5 1.4 10.5 3c0 .8-.7 1.3-1.5 1.3H22c-.8 0-1.5-.5-1.5-1.3Z"
        fill="var(--theme-primary)"
      />
    </svg>
  );
}

export function WeddingEventSection() {
  const settings = useWeddingSettings();

  return (
    <section
      id="wedding-event"
      aria-label="Wedding Event"
      className="relative w-full max-w-none min-w-0 bg-[var(--theme-bg)] overflow-x-clip"
    >
      {/* ZONA A: Latar diam melayang (True Fixed Parallax) */}
      <StickyBackdrop overlayClass="from-transparent via-transparent to-transparent" />

      {/* Wadah kartu melayang rapat (-mt-[100lvh], z-10) */}
      <div className="relative z-10 -mt-[100lvh] pt-12 pb-16 px-4 space-y-10">
        {/* Header "Wedding Event" warna tema dengan cahaya krem sangat tipis */}
        <motion.header
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7, ease: revealEase }}
          className="relative w-[88%] max-w-none md:max-w-[420px] mx-auto text-center px-3 py-2"
        >
          <div
            className="pointer-events-none absolute -inset-x-4 -inset-y-2 rounded-full opacity-80"
            style={{
              background:
                'radial-gradient(ellipse 75% 70% at 50% 50%, rgba(250, 245, 237, 0.78) 0%, rgba(250, 245, 237, 0.28) 60%, transparent 100%)',
            }}
            aria-hidden="true"
          />
          <h2 className="relative z-10 font-playfair text-[34px] sm:text-[38px] font-semibold tracking-[0.03em] text-[var(--theme-primary)] leading-tight [text-shadow:0_0_16px_rgba(250,245,237,0.92),0_1px_6px_rgba(250,245,237,0.85)]">
            {settings.texts.eventHeading}
          </h2>
          <p className="relative z-10 font-serif-body text-[14.5px] sm:text-[15.5px] font-medium leading-[1.6] text-[var(--theme-primary-dark)] mt-2 [text-shadow:0_0_12px_rgba(250,245,237,0.95)]">
            {settings.texts.eventIntro}
          </p>
        </motion.header>

        {/* 2 Kartu Kapsul Luxury Bevel (Akad Nikah & Resepsi Pernikahan), lebar ~88% layar */}
        <div className="w-full space-y-10">
          {settings.events.map((evt, index) => {
            const isAkad = index === 0;
            return (
              <motion.article
                key={evt.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.14 }}
                transition={{ duration: 0.75, delay: index * 0.08, ease: revealEase }}
                className="relative w-[88%] max-w-none md:max-w-[420px] mx-auto rounded-[999px] overflow-hidden border-[7px] border-[var(--theme-bg-card)]/95 shadow-[0_20px_50px_rgba(var(--theme-shadow-rgb),0.22)] ring-1 ring-[var(--theme-accent-soft)]/55 bg-[var(--theme-bg-card)]"
              >
                {/* Latar tekstur kertas asli */}
                <div className="absolute inset-0 z-0 pointer-events-none select-none">
                  <MarblePaperBackground />
                </div>

                {/* Garis tipis bagian dalam */}
                <div
                  className="pointer-events-none absolute inset-3 rounded-[999px] border border-[var(--theme-accent-soft)]/60 shadow-[inset_0_2px_10px_rgba(255,255,255,0.85),inset_0_-4px_12px_rgba(128,102,84,0.14)] z-10"
                  aria-hidden="true"
                />

                {/* Isi dalam kartu kapsul (rata tengah, padding lega py-14 px-8) */}
                <div className="relative z-20 px-8 py-14 min-h-[468px] text-center flex flex-col items-center justify-center">
                  {/* Puncak kartu: Ikon SVG siluet warna tema + 6 siluet burung kecil */}
                  <div className="relative w-44 h-24 flex items-end justify-center mb-3">
                    <div className="absolute top-0 inset-x-0 flex justify-center">
                      <FlyingBirds color="var(--theme-primary-deep)" dense />
                    </div>
                    {isAkad ? (
                      <MosqueSilhouetteSvg className="w-[56px] h-[56px] relative z-10" />
                    ) : (
                      <CocktailGlassSilhouetteSvg className="w-[54px] h-[54px] relative z-10" />
                    )}
                  </div>

                  <h3 className="font-display text-[22px] sm:text-[24px] font-bold tracking-[0.14em] text-[var(--theme-primary)] uppercase">
                    {evt.title}
                  </h3>

                  {/* Pemisah garis tipis warna tema + hati */}
                  <div
                    className="flex items-center justify-center gap-2.5 w-36 my-3.5"
                    aria-hidden="true"
                  >
                    <span className="flex-1 h-[1px] bg-[var(--theme-primary)]/50" />
                    <Heart className="w-3.5 h-3.5 text-[var(--theme-primary)] fill-[var(--theme-primary)] shrink-0" />
                    <span className="flex-1 h-[1px] bg-[var(--theme-primary)]/50" />
                  </div>

                  <p className="font-display text-[15px] font-bold tracking-[0.12em] uppercase text-[var(--theme-text-dark)]">
                    {evt.dayDate}
                  </p>
                  <p className="font-serif-body text-[14.5px] font-semibold text-[var(--theme-primary)] mt-1 tabular-nums">
                    {evt.time}
                  </p>

                  <div className="mt-4 flex flex-col items-center max-w-[250px]">
                    <MapPin
                      className="w-4 h-4 text-[var(--theme-primary)] mb-1.5 shrink-0"
                      aria-hidden="true"
                    />
                    <p className="font-display text-[14px] font-bold tracking-[0.06em] text-[var(--theme-text-dark)] uppercase leading-snug">
                      {evt.venue}
                    </p>
                    <p className="font-serif-body text-[13.5px] leading-[1.55] text-[var(--theme-text-body)] mt-1">
                      {evt.address}
                    </p>
                  </div>

                  <a
                    href={evt.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full [background-image:var(--theme-gradient)] hover:brightness-110 active:scale-[0.98] text-white font-display text-[13px] font-semibold tracking-[0.1em] border border-[var(--theme-accent-bright)]/60 transition-all duration-200 shadow-[0_8px_20px_rgba(var(--theme-shadow-rgb),0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)]"
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">Google Map</span>
                  </a>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
