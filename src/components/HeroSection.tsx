import type { CSSProperties } from 'react';
import { useWeddingSettings } from '../context/WeddingDataContext';
import { SCENERY_ASSETS } from '../data/weddingData';
import { AutoFitText } from './AutoFitText';
import { ScenicStageLayers } from './SceneryAssets';

export function HeroSection({ started }: { started: boolean }) {
  const settings = useWeddingSettings();
  const kickerText = (settings.openingKicker || 'THE WEDDING OF').toUpperCase();
  const kickerChars = Array.from(kickerText);
  const kickerMid = (kickerChars.length - 1) / 2;
  const choreoMode = started ? 'active' : 'waiting';

  const frameClass = started ? 'animate-hero-frame-bloom' : 'hero-choreo-waiting';
  const kickerCharClass = started ? 'animate-hero-kicker-char' : 'hero-choreo-waiting';
  const name1Class = started ? 'animate-hero-name-1' : 'hero-choreo-waiting';
  const nameAmpClass = started ? 'animate-hero-name-amp' : 'hero-choreo-waiting';
  const name2Class = started ? 'animate-hero-name-2' : 'hero-choreo-waiting';
  const dividerClass = started ? 'animate-hero-divider' : 'hero-choreo-waiting';
  const dateClass = started ? 'animate-hero-date' : 'hero-choreo-waiting';

  return (
    <section
      aria-label="Pembuka Undangan"
      className="relative w-full max-w-none min-w-0 h-[100svh] overflow-x-clip flex flex-col items-center justify-start bg-[var(--theme-bg)]"
    >
      {/* Panggung 7 lapisan koreografi teatrikal (0.0s -> 0.5s -> 0.9s -> 1.3s -> 1.8s -> 3.1s) */}
      <ScenicStageLayers
        showBottomFlowers
        choreoMode={choreoMode}
        showBirds
        overlayClass="from-[var(--theme-bg)]/10 via-transparent to-transparent"
      />

      {/* 2.3s — Lapisan 5 (Atas-Tengah, di belakang puncak atap rumah adat z-[6]):
          Bingkai Ornamen Marun Asli (rasio 3:4 presisi) mekar halus dengan cahaya krem lembut */}
      <div
        className={`relative z-[5] mt-[6.5svh] aspect-[3/4] h-[54svh] sm:h-[58svh] min-h-[340px] max-h-[500px] w-auto max-w-[84%] flex items-center justify-center ${frameClass}`}
      >
        {/* Cahaya krem lembut memudar hanya di dalam rongga bingkai */}
        <div
          className="absolute inset-[11%] pointer-events-none select-none z-0 rounded-[40%]"
          style={{
            background:
              'radial-gradient(ellipse 68% 68% at 50% 50%, rgba(250, 245, 237, 0.85) 0%, rgba(250, 245, 237, 0.45) 55%, transparent 100%)',
          }}
          aria-hidden="true"
        />

        {/* Gambar bingkai ornamen marun asli */}
        <img
          src={SCENERY_ASSETS.mainFrame}
          alt=""
          aria-hidden="true"
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none z-10"
        />

        {/* 2.8s - 3.5s: Isi bingkai di dalam zona aman 72% agar nama panjang otomatis mengecil presisi & tidak keluar bingkai */}
        <div className="relative z-20 w-[72%] h-[72%] flex flex-col items-center justify-center text-center px-1.5">
          <p
            aria-label={kickerText}
            className="font-display text-[10.5px] sm:text-[12px] font-semibold tracking-[0.22em] sm:tracking-[0.25em] uppercase text-[var(--theme-primary)] whitespace-nowrap"
          >
            {kickerChars.map((char, idx) => (
              <span
                key={`${idx}-${char}`}
                aria-hidden="true"
                className={`inline-block ${kickerCharClass}`}
                style={
                  {
                    '--char-spread': `${((idx - kickerMid) * 1.4).toFixed(2)}px`,
                  } as CSSProperties
                }
              >
                {char === ' ' ? '\u00A0' : char}
              </span>
            ))}
          </p>

          <h1
            className="w-full mt-2.5 sm:mt-3 flex flex-col items-center text-[var(--theme-primary)]"
            aria-label={settings.coupleShort}
          >
            <div className={`w-full ${name1Class}`}>
              <AutoFitText
                text={settings.groom.shortName}
                maxFontSize={54}
                minFontSize={22}
                safetyPadding={10}
                className="font-script leading-[0.98] px-1"
              />
            </div>
            <span
              className={`font-script text-[1.9rem] sm:text-[2.15rem] leading-[0.82] my-0.5 block opacity-90 ${nameAmpClass}`}
            >
              &amp;
            </span>
            <div className={`w-full ${name2Class}`}>
              <AutoFitText
                text={settings.bride.shortName}
                maxFontSize={48}
                minFontSize={20}
                safetyPadding={12}
                className="font-script leading-[1.02] px-1"
              />
            </div>
          </h1>

          <div
            className={`w-12 h-[1px] bg-[var(--theme-primary)]/35 my-2.5 sm:my-3 ${dividerClass}`}
            aria-hidden="true"
          />

          <div className={`w-full ${dateClass}`}>
            <AutoFitText
              as="p"
              text={settings.dateDisplay.toUpperCase()}
              maxFontSize={12.5}
              minFontSize={9}
              safetyPadding={8}
              className="font-display font-semibold tracking-[0.18em] text-[var(--theme-primary)]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
