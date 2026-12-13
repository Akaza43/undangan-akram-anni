import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDown, Check } from 'lucide-react';
import {
  BugisHouse,
  FloralDividerOrnament,
  FlyingBirds,
  MarblePaperBackground,
} from './SceneryAssets';

interface DressCodeTone {
  id: string;
  label: string;
  swatchStyle: { background?: string; backgroundColor?: string };
  isLightSwatch?: boolean;
  attireNote: string;
}

const DRESS_CODE_TONES: DressCodeTone[] = [
  {
    id: 'tema',
    label: 'Nuansa Tema',
    swatchStyle: { background: 'var(--theme-gradient)' },
    attireNote: 'Baju Bodo, jas tutup, atau kebaya bernuansa serasi dengan warna tema acara.',
  },
  {
    id: 'gading',
    label: 'Krem Gading',
    swatchStyle: { backgroundColor: '#EFE4D2' },
    isLightSwatch: true,
    attireNote: 'Batik, tenun Sengkang, atau busana berwarna gading lembut yang anggun.',
  },
  {
    id: 'emas',
    label: 'Emas Sampanye',
    swatchStyle: { backgroundColor: '#D6B676' },
    attireNote: 'Sentuhan warna sampanye keemasan yang memberi kesan hangat dan khidmat.',
  },
  {
    id: 'klasik',
    label: 'Hitam Klasik',
    swatchStyle: { backgroundColor: '#231C1B' },
    attireNote: 'Jas formal, gamis, atau kebaya gelap yang rapi serta elegan sepanjang acara.',
  },
];

const GUEST_ETIQUETTE_ITEMS = [
  {
    title: 'Waktu Kehadiran',
    description:
      'Dianjurkan hadir 15 menit sebelum prosesi Akad atau Resepsi dimulai demi kelancaran acara.',
  },
  {
    title: 'Kekhusyukan Akad',
    description:
      'Mohon menjaga ketenangan serta menonaktifkan dering ponsel saat ijab kabul berlangsung.',
  },
  {
    title: 'Abadikan Momen',
    description:
      'Silakan berfoto bersama kedua mempelai tanpa menghalangi jalur prosesi keluarga dan fotografer.',
  },
] as const;

export function WeddingGuideSection() {
  const [selectedToneId, setSelectedToneId] = useState<string>(DRESS_CODE_TONES[0].id);
  const activeTone =
    DRESS_CODE_TONES.find((tone) => tone.id === selectedToneId) ?? DRESS_CODE_TONES[0];

  const handleScrollToRsvp = () => {
    const rsvpEl = document.getElementById('rsvp');
    if (rsvpEl) {
      rsvpEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      aria-label="Wedding Guide"
      className="relative w-full max-w-none min-w-0 pt-2 pb-12 flex flex-col items-center overflow-x-clip"
    >
      {/* Kartu kubah/kapsul bevel gading klasik selaras dengan Wedding Gift */}
      <motion.div
        initial={{ opacity: 0, y: 26 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-[88%] max-w-none md:max-w-[420px] rounded-t-[190px] rounded-b-[130px] border-[7px] border-[var(--theme-bg-card)]/95 ring-1 ring-[var(--theme-accent-soft)]/50 shadow-2xl p-[5px] bg-[var(--theme-bg-card-deep)]/92"
      >
        <div className="relative w-full rounded-t-[184px] rounded-b-[124px] overflow-hidden border border-[var(--theme-accent-soft)]/55 shadow-[inset_0_2px_10px_rgba(255,255,255,0.88),inset_0_-4px_12px_rgba(128,102,84,0.16)] bg-[var(--theme-bg-card)]">
          <div className="absolute inset-0 z-0 pointer-events-none select-none">
            <MarblePaperBackground />
          </div>

          <div className="relative z-10 px-7 pt-12 pb-14 text-center flex flex-col items-center">
            {/* Puncak kartu: mini rumah-bugis + burung kecil beterbangan */}
            <div className="relative w-44 h-24 flex items-end justify-center mb-2">
              <div className="absolute top-0 inset-x-0 flex justify-center">
                <FlyingBirds color="var(--theme-primary)" dense />
              </div>
              <BugisHouse className="w-28 h-auto relative z-10" />
            </div>

            {/* Judul "Wedding" + "Guide" mengikuti warna tema */}
            <h2 className="flex flex-wrap items-baseline justify-center gap-x-2 mt-1">
              <span className="font-script text-[3rem] sm:text-[3.2rem] leading-[1.08] text-[var(--theme-text-heading)]">
                Wedding
              </span>
              <span className="font-display text-[28px] sm:text-[30px] font-semibold tracking-[0.06em] text-[var(--theme-text-heading)] leading-none">
                Guide
              </span>
            </h2>

            <p className="font-serif-body italic text-[14px] leading-[1.6] text-[var(--theme-text-body)] mt-2 max-w-[270px]">
              Panduan busana dan adab kehadiran agar momen bahagia terasa hangat serta berkesan.
            </p>

            {/* Bagian 1: Pilihan Swatch Nuansa Busana (Dress Code) */}
            <div className="w-full mt-6 flex flex-col items-center">
              <h3 className="font-display text-[13.5px] font-bold tracking-[0.16em] text-[var(--theme-primary)] uppercase">
                Nuansa Busana
              </h3>

              <div
                className="mt-3.5 flex items-center justify-center gap-3.5"
                role="radiogroup"
                aria-label="Pilih pratinjau nuansa busana"
              >
                {DRESS_CODE_TONES.map((tone) => {
                  const isSelected = tone.id === activeTone.id;
                  return (
                    <button
                      key={tone.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={tone.label}
                      onClick={() => setSelectedToneId(tone.id)}
                      className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)] cursor-pointer ${
                        isSelected
                          ? 'scale-110 ring-2 ring-[var(--theme-primary)] ring-offset-2 ring-offset-[var(--theme-bg-card)]'
                          : 'hover:scale-105 opacity-90 hover:opacity-100'
                      }`}
                      style={tone.swatchStyle}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border border-black/15 pointer-events-none"
                      />
                      {isSelected && (
                        <Check
                          className={`w-4 h-4 relative z-10 ${
                            tone.isLightSwatch ? 'text-[var(--theme-text-dark)]' : 'text-white'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 min-h-[60px] max-w-[265px]" aria-live="polite">
                <p className="font-display text-[13.5px] font-bold tracking-[0.08em] text-[var(--theme-text-dark)] uppercase">
                  {activeTone.label}
                </p>
                <p className="font-serif-body text-[13.5px] leading-[1.58] text-[var(--theme-text-body)] mt-1">
                  {activeTone.attireNote}
                </p>
              </div>
            </div>

            {/* Pembatas bunga garis tinta tema */}
            <div className="w-full flex items-center justify-center my-5" aria-hidden="true">
              <FloralDividerOrnament className="w-[78%] max-w-[225px] h-auto" />
            </div>

            {/* Bagian 2: 3 Adab & Kenyamanan Tamu tanpa kotak bertumpuk */}
            <div className="w-full max-w-[275px] divide-y divide-[var(--theme-primary)]/15">
              {GUEST_ETIQUETTE_ITEMS.map((item) => (
                <div key={item.title} className="py-3 first:pt-0 last:pb-0">
                  <h3 className="font-display text-[13.5px] font-bold tracking-[0.14em] text-[var(--theme-primary)] uppercase">
                    {item.title}
                  </h3>
                  <p className="font-serif-body text-[13.5px] leading-[1.6] text-[var(--theme-text-body)] mt-1">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Tombol CTA langsung menuju RSVP di bawah */}
            <button
              type="button"
              onClick={handleScrollToRsvp}
              className="mt-6 inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full [background-image:var(--theme-gradient)] hover:brightness-110 active:scale-[0.98] text-white font-display text-[12.5px] font-semibold tracking-[0.12em] uppercase border border-[var(--theme-accent-bright)]/60 transition-all duration-200 shadow-[0_8px_20px_rgba(var(--theme-shadow-rgb),0.26)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)] cursor-pointer"
            >
              <span className="whitespace-nowrap">Konfirmasi Kehadiran</span>
              <ArrowDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
