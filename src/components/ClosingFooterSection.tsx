import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useWeddingSettings } from '../context/WeddingDataContext';
import { ScenicStageLayers } from './SceneryAssets';
import { computeNeedsAmbientContain, probeImageAspectRatio } from './SmartImage';

/**
 * Satu koordinat path tunggal dalam userSpaceOnUse (viewBox 0 0 360 520)
 * berbentuk bingkai klasik simetris 4-arah (ornate bracket / ogee frame).
 * Dipakai identik untuk clipPath (#closing-clip) DAN garis bingkai ganda
 * sehingga foto & kartu marun DIJAMIN 100% presisi tidak mungkin meluber.
 */
function buildUnifiedClosingFramePath(
  width = 360,
  height = 520,
  scaleX = 0.96,
  scaleY = 0.965
): string {
  const px = (x: number) => Number(((0.5 + (x - 0.5) * scaleX) * width).toFixed(2));
  const py = (y: number) => Number(((0.5 + (y - 0.5) * scaleY) * height).toFixed(2));
  const pt = (x: number, y: number) => `${px(x)} ${py(y)}`;

  return [
    `M ${pt(0.5, 0.036)}`,
    `C ${pt(0.548, 0.082)}, ${pt(0.618, 0.072)}, ${pt(0.666, 0.088)}`,
    `C ${pt(0.694, 0.098)}, ${pt(0.708, 0.112)}, ${pt(0.714, 0.126)}`,
    `C ${pt(0.778, 0.118)}, ${pt(0.828, 0.148)}, ${pt(0.83, 0.196)}`,
    `C ${pt(0.888, 0.202)}, ${pt(0.91, 0.238)}, ${pt(0.901, 0.298)}`,
    `C ${pt(0.89, 0.368)}, ${pt(0.862, 0.436)}, ${pt(0.942, 0.5)}`,
    `C ${pt(0.862, 0.564)}, ${pt(0.89, 0.632)}, ${pt(0.901, 0.702)}`,
    `C ${pt(0.91, 0.762)}, ${pt(0.888, 0.798)}, ${pt(0.83, 0.804)}`,
    `C ${pt(0.828, 0.852)}, ${pt(0.778, 0.882)}, ${pt(0.714, 0.874)}`,
    `C ${pt(0.708, 0.888)}, ${pt(0.694, 0.902)}, ${pt(0.666, 0.912)}`,
    `C ${pt(0.618, 0.928)}, ${pt(0.548, 0.918)}, ${pt(0.5, 0.964)}`,
    `C ${pt(0.452, 0.918)}, ${pt(0.382, 0.928)}, ${pt(0.334, 0.912)}`,
    `C ${pt(0.306, 0.902)}, ${pt(0.292, 0.888)}, ${pt(0.286, 0.874)}`,
    `C ${pt(0.222, 0.882)}, ${pt(0.172, 0.852)}, ${pt(0.17, 0.804)}`,
    `C ${pt(0.112, 0.798)}, ${pt(0.09, 0.762)}, ${pt(0.099, 0.702)}`,
    `C ${pt(0.11, 0.632)}, ${pt(0.138, 0.564)}, ${pt(0.058, 0.5)}`,
    `C ${pt(0.138, 0.436)}, ${pt(0.11, 0.368)}, ${pt(0.099, 0.298)}`,
    `C ${pt(0.09, 0.238)}, ${pt(0.112, 0.202)}, ${pt(0.17, 0.196)}`,
    `C ${pt(0.172, 0.148)}, ${pt(0.222, 0.118)}, ${pt(0.286, 0.126)}`,
    `C ${pt(0.292, 0.112)}, ${pt(0.306, 0.098)}, ${pt(0.334, 0.088)}`,
    `C ${pt(0.382, 0.072)}, ${pt(0.452, 0.082)}, ${pt(0.5, 0.036)} Z`,
  ].join(' ');
}

const CLOSING_FRAME_PATH = buildUnifiedClosingFramePath(360, 520, 0.96, 0.965);

export function ClosingFooterSection() {
  const settings = useWeddingSettings();
  const typingText =
    settings.footer.typingText ||
    `Special from Kewa The Gang · Happy Wedding ${settings.coupleShort}`;
  const footerRef = useRef<HTMLElement | null>(null);
  const closingNameRef = useRef<SVGTextElement | null>(null);
  const [closingFontSize, setClosingFontSize] = useState(34);
  const [hasEnteredFooter, setHasEnteredFooter] = useState(false);
  const [typedCount, setTypedCount] = useState(0);
  const [isFooterPhotoOpen, setIsFooterPhotoOpen] = useState(false);
  const [closingImgRatio, setClosingImgRatio] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    probeImageAspectRatio(settings.media.closingPhoto).then((ratio) => {
      if (active) setClosingImgRatio(ratio);
    });
    return () => {
      active = false;
    };
  }, [settings.media.closingPhoto]);

  const closingNeedsAmbient = computeNeedsAmbientContain(
    closingImgRatio,
    360 / 340,
    settings.mediaFit?.closingPhoto ?? 'auto',
    false
  );

  // Sistem auto-fit presisi di dalam kurva bingkai SVG Penutup (lebar aman maks 200 unit SVG)
  useLayoutEffect(() => {
    const textEl = closingNameRef.current;
    if (!textEl) return;

    let cancelled = false;
    const maxSafeWidth = 198;

    const fitSvgName = () => {
      if (cancelled) return;
      let low = 14;
      let high = 38;
      let best = 14;

      for (let i = 0; i < 12; i++) {
        const mid = (low + high) / 2;
        textEl.style.fontSize = `${mid}px`;
        const measured = textEl.getComputedTextLength();
        if (measured <= maxSafeWidth) {
          best = mid;
          low = mid;
        } else {
          high = mid;
        }
      }

      const finalSize = Math.floor(best * 2) / 2;
      textEl.style.fontSize = `${finalSize}px`;
      setClosingFontSize(finalSize);
    };

    fitSvgName();
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        fitSvgName();
      });
    }

    return () => {
      cancelled = true;
    };
  }, [settings.coupleShort]);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setHasEnteredFooter(true);
      setTypedCount(typingText.length);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEnteredFooter(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [typingText]);

  useEffect(() => {
    if (!hasEnteredFooter) return;
    if (typedCount >= typingText.length) return;

    const timer = window.setTimeout(() => {
      setTypedCount((c) => Math.min(typingText.length, c + 1));
    }, 60);
    return () => window.clearTimeout(timer);
  }, [hasEnteredFooter, typedCount, typingText]);

  const isTypingFinished = typedCount >= typingText.length;
  const visibleTypingText = typingText.slice(0, typedCount);

  return (
    <div className="w-full max-w-none min-w-0">
      {/* 12. PENUTUP — Panggung lengkap: 4 lapis botani, bingkai SVG tunggal z-20, rumah-bugis z-[30], bunga-bawah-marun z-[40] menyambung rapi ke Footer putih */}
      <section
        aria-label="Penutup Undangan"
        className="relative w-full max-w-none min-w-0 min-h-[100svh] overflow-x-clip flex flex-col items-center justify-end bg-[var(--theme-bg)] pt-10 pb-28"
      >
        {/* Panggung lukisan lengkap (rumah-bugis z-[30] hanya menyentuh ujung lancip bawah bingkai, bunga-bawah-marun z-[40] penuh selebar layar di tepi paling bawah) */}
        <ScenicStageLayers
          showBottomFlowers
          showBirds
          layerProfile="closing"
          overlayClass="from-[var(--theme-bg)]/10 via-transparent to-transparent"
        />

        {/* SATU SVG TUNGGAL (viewBox 0 0 360 520): clipPath userSpaceOnUse + foto + kartu warna tema + teks + garis bingkai ganda dari 1 path yang sama persis */}
        <svg
          viewBox="0 0 360 520"
          role="img"
          aria-label={`Terima Kasih ${settings.coupleShort}`}
          className="w-[84%] max-w-[330px] h-auto mx-auto mb-24 md:mb-36 relative z-20 drop-shadow-xl select-none"
        >
          <defs>
            <path id="closing-frame-path" d={CLOSING_FRAME_PATH} />
            <clipPath id="closing-clip" clipPathUnits="userSpaceOnUse">
              <use href="#closing-frame-path" />
            </clipPath>
            <linearGradient id="closing-photo-fade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--theme-primary-dark)" stopOpacity="0" />
              <stop offset="100%" stopColor="var(--theme-primary-dark)" stopOpacity="0.48" />
            </linearGradient>
            <linearGradient id="closing-maroon-card" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--theme-primary)" />
              <stop offset="45%" stopColor="var(--theme-primary-deep)" />
              <stop offset="100%" stopColor="var(--theme-primary-dark)" />
            </linearGradient>
            <linearGradient id="closing-gold-line" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--theme-accent)" stopOpacity="0.35" />
              <stop offset="20%" stopColor="var(--theme-accent-bright)" stopOpacity="0.95" />
              <stop offset="50%" stopColor="var(--theme-accent)" stopOpacity="1" />
              <stop offset="80%" stopColor="var(--theme-accent-bright)" stopOpacity="0.95" />
              <stop offset="100%" stopColor="var(--theme-accent)" stopOpacity="0.35" />
            </linearGradient>
            <filter id="closing-ambient-blur">
              <feGaussianBlur stdDeviation="16" />
            </filter>
          </defs>

          {/* Lapisan dasar tipis krem gading di balik garis tepi bingkai agar kontras rapi dari latar pegunungan */}
          <use
            href="#closing-frame-path"
            fill="var(--theme-bg-card)"
            stroke="var(--theme-bg-card)"
            strokeWidth="9"
            strokeLinejoin="miter"
            strokeMiterlimit="4"
          />

          {/* Seluruh isi dipotong 100% mengikuti #closing-frame-path (userSpaceOnUse) */}
          <g clipPath="url(#closing-clip)">
            {/* Latar cadangan sebelum gambar selesai dimuat */}
            <rect x="0" y="0" width="360" height="340" fill="#2b1518" />

            {closingNeedsAmbient ? (
              <>
                <image
                  href={settings.media.closingPhoto}
                  x="-24"
                  y="-24"
                  width="408"
                  height="388"
                  preserveAspectRatio="xMidYMid slice"
                  filter="url(#closing-ambient-blur)"
                  opacity="0.58"
                />
                <image
                  href={settings.media.closingPhoto}
                  x="0"
                  y="0"
                  width="360"
                  height="340"
                  preserveAspectRatio="xMidYMid meet"
                />
              </>
            ) : (
              /* Bagian Atas (y=0, height=340): Foto penuh dengan kepala aman (xMidYMin slice) */
              <image
                href={settings.media.closingPhoto}
                x="0"
                y="0"
                width="360"
                height="340"
                preserveAspectRatio="xMidYMin slice"
              />
            )}
            <rect
              x="0"
              y="302"
              width="360"
              height="38"
              fill="url(#closing-photo-fade)"
            />

            {/* Bagian Bawah (y=340, height=180): Kartu warna tema solid mengikuti lekukan bawah bingkai */}
            <rect x="0" y="340" width="360" height="180" fill="var(--theme-primary-deep)" />
            <rect
              x="0"
              y="340"
              width="360"
              height="180"
              fill="url(#closing-maroon-card)"
            />

            {/* Garis pemisah emas tipis tepat di y=340 */}
            <line
              x1="0"
              y1="340"
              x2="360"
              y2="340"
              stroke="url(#closing-gold-line)"
              strokeWidth="2"
            />

            {/* Teks "Terima Kasih" & nama mempelai dengan ukuran SVG auto-fit di area terluas marun, aman di atas atap Rumah Bugis */}
            <text
              x="180"
              y="374"
              textAnchor="middle"
              textRendering="geometricPrecision"
              fill="#f3dfc1"
              style={{
                fontFamily: '"Cormorant Garamond", "Playfair Display", Georgia, serif',
                fontSize: '15px',
                fontWeight: 600,
                letterSpacing: '0.24em',
                textTransform: 'uppercase',
              }}
            >
              {settings.texts.closingGreeting}
            </text>
            <text
              ref={closingNameRef}
              x="180"
              y="414"
              textAnchor="middle"
              textRendering="geometricPrecision"
              fill="#fff8eb"
              style={{
                fontFamily: '"Great Vibes", cursive',
                fontSize: `${closingFontSize}px`,
                fontWeight: 400,
              }}
            >
              {settings.coupleShort}
            </text>
          </g>

          {/* Garis tepi bingkai warna tema dari <path> yang 100% sama persis dengan clipPath */}
          <use
            href="#closing-frame-path"
            fill="none"
            stroke="var(--theme-primary)"
            strokeWidth="6"
            strokeLinejoin="miter"
            strokeMiterlimit="4"
          />

          {/* Garis aksen emas/champagne tipis di bagian dalam bingkai */}
          <use
            href="#closing-frame-path"
            fill="none"
            stroke="var(--theme-accent)"
            strokeWidth="1.5"
            strokeLinejoin="miter"
            strokeMiterlimit="4"
            transform="translate(180 260) scale(0.968 0.978) translate(-180 -260)"
          />
        </svg>
      </section>

      {/* FOOTER MEWAH & PREMIUM: Bingkai kartu gading-emas berornamen tenun Bugis + ornamen sudut + seluruh tipografi gradien mengikuti tema */}
      <footer
        ref={footerRef}
        className="relative z-[45] w-full bg-gradient-to-b from-[var(--theme-bg-card)] via-white to-[var(--theme-bg-card-deep)] py-3.5 px-3.5 m-0 overflow-hidden flex flex-col items-center justify-center text-center"
      >
        {/* Garis pemisah emas tipis di tepi atas & bawah footer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[var(--theme-accent-soft)]/85 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r from-transparent via-[var(--theme-accent-soft)]/85 to-transparent"
        />

        {/* Pendaran cahaya hangat champagne di tengah */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.14)_0%,transparent_72%)]"
        />

        {/* Pola tenun geometris Bugis tipis agar tidak polos */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.065]"
        >
          <defs>
            <pattern
              id="footer-royal-lattice"
              width="26"
              height="26"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M13 2L24 13L13 24L2 13Z"
                fill="none"
                stroke="var(--theme-primary)"
                strokeWidth="0.85"
              />
              <path
                d="M13 7L19 13L13 19L7 13Z"
                fill="none"
                stroke="var(--theme-accent-muted)"
                strokeWidth="0.7"
              />
              <circle cx="13" cy="13" r="1.05" fill="var(--theme-primary)" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#footer-royal-lattice)" />
        </svg>

        {/* Kartu mewah berbingkai garis emas ganda & ornamen sudut */}
        <div className="relative z-10 w-full max-w-[436px] mx-auto rounded-2xl border border-[var(--theme-accent-soft)]/65 bg-gradient-to-b from-white/85 via-[var(--theme-bg-card)]/90 to-[var(--theme-bg-card-deep)]/85 shadow-[0_8px_26px_rgba(var(--theme-shadow-rgb),0.1),inset_0_1px_0_rgba(255,255,255,0.95)] px-3.5 py-3 overflow-hidden">
          {/* Bingkai hairline dalam */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[4px] rounded-[13px] border border-[var(--theme-accent-soft)]/30"
          />

          {/* Ornamen sudut emas klasik (4 penjuru) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="pointer-events-none absolute top-1.5 left-1.5 w-4 h-4 text-[var(--theme-accent-muted)]/80"
          >
            <path d="M2 12V3.5A1.5 1.5 0 0 1 3.5 2H12" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <circle cx="5.5" cy="5.5" r="1.2" fill="var(--theme-primary)" />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="pointer-events-none absolute top-1.5 right-1.5 w-4 h-4 text-[var(--theme-accent-muted)]/80 scale-x-[-1]"
          >
            <path d="M2 12V3.5A1.5 1.5 0 0 1 3.5 2H12" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <circle cx="5.5" cy="5.5" r="1.2" fill="var(--theme-primary)" />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="pointer-events-none absolute bottom-1.5 left-1.5 w-4 h-4 text-[var(--theme-accent-muted)]/80 scale-y-[-1]"
          >
            <path d="M2 12V3.5A1.5 1.5 0 0 1 3.5 2H12" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <circle cx="5.5" cy="5.5" r="1.2" fill="var(--theme-primary)" />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="pointer-events-none absolute bottom-1.5 right-1.5 w-4 h-4 text-[var(--theme-accent-muted)]/80 scale-[-1]"
          >
            <path d="M2 12V3.5A1.5 1.5 0 0 1 3.5 2H12" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <circle cx="5.5" cy="5.5" r="1.2" fill="var(--theme-primary)" />
          </svg>

          {/* Baris atas: Foto mini berbingkai emas-tema + tulisan animasi mengetik premium */}
          <div className="relative z-10 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsFooterPhotoOpen(true)}
              aria-label="Lihat foto Kewa The Gang"
              style={{
                backgroundImage:
                  'linear-gradient(135deg, var(--theme-accent), var(--theme-accent-bright), var(--theme-accent-muted))',
              }}
              className="shrink-0 p-[2px] rounded-xl shadow-[0_3px_12px_rgba(var(--theme-shadow-rgb),0.18)] hover:scale-105 active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)] cursor-pointer"
            >
              <span
                className={`block h-10 ${
                  settings.mediaFit?.footerPhoto === 'cover' ? 'w-10' : 'w-auto'
                } rounded-[9px] overflow-hidden bg-[var(--theme-bg-card)] ring-1 ring-[var(--theme-primary)]/25`}
              >
                <img
                  src={settings.footer.photoUrl}
                  alt="Kewa The Gang"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className={
                    settings.mediaFit?.footerPhoto === 'cover'
                      ? 'h-full w-full block object-cover object-top'
                      : 'h-full w-auto block object-contain'
                  }
                />
              </span>
            </button>

            <p
              aria-label={typingText}
              style={{
                backgroundImage:
                  'linear-gradient(90deg, var(--theme-primary), var(--theme-accent-muted), var(--theme-primary))',
              }}
              className="font-playfair italic font-semibold text-[12.5px] sm:text-[13.5px] tracking-[0.03em] leading-snug text-left max-w-[265px] sm:max-w-[325px] bg-clip-text text-transparent"
            >
              <span>{visibleTypingText}</span>
              {!isTypingFinished && (
                <span
                  aria-hidden="true"
                  className="inline-block w-[1.5px] h-[1em] bg-[var(--theme-accent-muted)] align-middle ml-0.5 animate-pulse"
                />
              )}
            </p>
          </div>

          {/* Pemisah ornamen belah ketupat tipis */}
          <div
            aria-hidden="true"
            className="relative z-10 my-2 flex items-center justify-center gap-2 px-4"
          >
            <span className="flex-1 h-[1px] bg-gradient-to-r from-transparent via-[var(--theme-accent-soft)]/65 to-[var(--theme-accent-soft)]/90" />
            <span className="w-1 h-1 rotate-45 bg-[var(--theme-accent-soft)]" />
            <span className="w-1.5 h-1.5 rotate-45 bg-[var(--theme-primary)] ring-1 ring-[var(--theme-accent-soft)]" />
            <span className="w-1 h-1 rotate-45 bg-[var(--theme-accent-soft)]" />
            <span className="flex-1 h-[1px] bg-gradient-to-l from-transparent via-[var(--theme-accent-soft)]/65 to-[var(--theme-accent-soft)]/90" />
          </div>

          {/* Doa mewah & premium */}
          <div
            className={`relative z-10 flex items-center justify-center gap-2 transition-all duration-700 ease-out ${
              hasEnteredFooter
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-1.5'
            }`}
          >
            <p
              style={{
                backgroundImage:
                  'linear-gradient(90deg, var(--theme-primary), var(--theme-accent-muted), var(--theme-primary))',
              }}
              className="font-display italic font-bold text-[14.5px] sm:text-[16.5px] tracking-[0.035em] leading-tight bg-clip-text text-transparent"
            >
              {settings.footer.prayerText}
            </p>
          </div>
        </div>
      </footer>

      {isFooterPhotoOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Foto Kewa The Gang"
          onClick={() => setIsFooterPhotoOpen(false)}
          className="fixed inset-0 z-[9999] dark-glass flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[440px] bg-white rounded-xl overflow-hidden shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setIsFooterPhotoOpen(false)}
              aria-label="Tutup foto"
              className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
            <img
              src={settings.footer.photoUrl}
              alt="Kewa The Gang"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-auto block object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
