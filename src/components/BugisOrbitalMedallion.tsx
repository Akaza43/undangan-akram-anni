import { useId } from 'react';

interface BugisOrbitalMedallionProps {
  monogram: string;
  sizePx: number;
}

const BUGIS_WEAVE_ANGLES = Array.from({ length: 36 }, (_, i) => i * 10);
const BATIK_FLORAL_ANGLES = Array.from({ length: 8 }, (_, i) => i * 45);
const INNER_WEAVE_ANGLES = Array.from({ length: 24 }, (_, i) => i * 15);

/**
 * Medali Tengah Orbital Ring (HiDPI SVG inline):
 * 1. Bingkai luar corak geometris wajik / belah ketupat khas Tenun Bugis Sengkang (marun + emas)
 * 2. Lingkaran dalam krem gading dengan ukiran sulur & kelopak bunga batik emas-cokelat
 * 3. Cincin ganda tengah bertekstur tenun samar dengan inisial kaligrafi "A & A" & sulur atas-bawah
 */
export function BugisOrbitalMedallion({
  monogram,
  sizePx,
}: BugisOrbitalMedallionProps) {
  const uid = useId().replace(/:/g, '');
  const creamGradId = `bugis-cream-${uid}`;
  const goldGradId = `bugis-gold-${uid}`;
  const innerCreamId = `bugis-inner-${uid}`;
  const textShadowId = `bugis-text-shadow-${uid}`;

  return (
    <div
      className="pointer-events-none select-none flex items-center justify-center rounded-full shadow-[0_10px_28px_rgba(38,20,18,0.18)]"
      style={{ width: `${sizePx}px`, height: `${sizePx}px` }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 400 400"
        width={sizePx}
        height={sizePx}
        className="w-full h-full block overflow-visible"
        shapeRendering="geometricPrecision"
      >
        <defs>
          <radialGradient id={creamGradId} cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor="#fffdf7" />
            <stop offset="68%" stopColor="#faf4eb" />
            <stop offset="100%" stopColor="#efe2cc" />
          </radialGradient>

          <radialGradient id={innerCreamId} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#fffef9" />
            <stop offset="75%" stopColor="#faf4eb" />
            <stop offset="100%" stopColor="#f3e6d1" />
          </radialGradient>

          <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ebd39a" />
            <stop offset="45%" stopColor="#c9a96e" />
            <stop offset="100%" stopColor="#9c7532" />
          </linearGradient>

          <filter id={textShadowId} x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow
              dx="0.8"
              dy="1.8"
              stdDeviation="1.4"
              floodColor="#3b1216"
              floodOpacity="0.22"
            />
          </filter>
        </defs>

        {/* Dasar lingkaran krem gading hangat */}
        <circle cx="200" cy="200" r="196" fill={`url(#${creamGradId})`} />

        {/* 1. BINGKAI LUAR CORAK TENUN BUGIS (Marun pekat + Emas geometris Sengkang) */}
        <circle
          cx="200"
          cy="200"
          r="176"
          fill="none"
          stroke="var(--theme-primary, #68131d)"
          strokeWidth="31"
        />

        {/* Garis bingkai emas luar & dalam pada cincin tenun */}
        <circle
          cx="200"
          cy="200"
          r="193.5"
          fill="none"
          stroke={`url(#${goldGradId})`}
          strokeWidth="2.8"
        />
        <circle
          cx="200"
          cy="200"
          r="190"
          fill="none"
          stroke="#f1dbb0"
          strokeWidth="0.9"
          opacity="0.85"
        />
        <circle
          cx="200"
          cy="200"
          r="160.5"
          fill="none"
          stroke={`url(#${goldGradId})`}
          strokeWidth="2.2"
        />
        <circle
          cx="200"
          cy="200"
          r="157"
          fill="none"
          stroke="#b68d40"
          strokeWidth="0.9"
          opacity="0.7"
        />

        {/* Pola geometris wajik / belah ketupat tenun Bugis mengelilingi 360° */}
        <g>
          {BUGIS_WEAVE_ANGLES.map((deg) => (
            <g key={`weave-${deg}`} transform={`rotate(${deg} 200 200)`}>
              {/* Garis kisi silang wajik diagonal */}
              <path
                d="M183 12 L200 24.5 L217 12 M183 37 L200 24.5 L217 37"
                fill="none"
                stroke="#e2c280"
                strokeWidth="1.05"
                opacity="0.82"
              />
              {/* Belah ketupat utama emas */}
              <polygon
                points="200,11.5 210.5,24.5 200,37.5 189.5,24.5"
                fill="none"
                stroke="#f2daaa"
                strokeWidth="1.25"
              />
              {/* Belah ketupat isi marun-emas tengah */}
              <polygon
                points="200,16 206.5,24.5 200,33 193.5,24.5"
                fill="#c9a96e"
                fillOpacity="0.28"
                stroke="#d6b36f"
                strokeWidth="0.9"
              />
              {/* Titik pusat emas kecil */}
              <circle cx="200" cy="24.5" r="2.1" fill="#f5e3ba" />
            </g>
          ))}
        </g>

        {/* 2. LINGKARAN DALAM UKIRAN BATIK BUNGA & SULUR */}
        <circle
          cx="200"
          cy="200"
          r="155"
          fill={`url(#${creamGradId})`}
          stroke="#c9a96e"
          strokeWidth="0.9"
          opacity="0.95"
        />

        <g>
          {BATIK_FLORAL_ANGLES.map((deg) => (
            <g key={`batik-${deg}`} transform={`rotate(${deg} 200 200)`}>
              {/* Sulur batik kiri & kanan merangkai bunga secara melingkar */}
              <path
                d="M200,72 C188,63 175,67 167,79 C161,88 152,90 144,85"
                fill="none"
                stroke="#9e7634"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              <path
                d="M200,72 C212,63 225,67 233,79 C239,88 248,90 256,85"
                fill="none"
                stroke="#9e7634"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              {/* Sulur lengkung luar kecil */}
              <path
                d="M174,57 C181,51 189,53 192,59"
                fill="none"
                stroke="#b68d40"
                strokeWidth="1.05"
                strokeLinecap="round"
              />
              <path
                d="M226,57 C219,51 211,53 208,59"
                fill="none"
                stroke="#b68d40"
                strokeWidth="1.05"
                strokeLinecap="round"
              />

              {/* Daun ukiran batik kiri & kanan */}
              <path
                d="M179,68 C173,60 163,62 162,70 C169,73 175,72 179,68 Z"
                fill="#e7cf9c"
                stroke="#9e7634"
                strokeWidth="1"
              />
              <path
                d="M221,68 C227,60 237,62 238,70 C231,73 225,72 221,68 Z"
                fill="#e7cf9c"
                stroke="#9e7634"
                strokeWidth="1"
              />
              <path
                d="M167,82 C158,79 152,85 156,92 C163,91 167,86 167,82 Z"
                fill="#dfbe80"
                stroke="#9e7634"
                strokeWidth="0.95"
              />
              <path
                d="M233,82 C242,79 248,85 244,92 C237,91 233,86 233,82 Z"
                fill="#dfbe80"
                stroke="#9e7634"
                strokeWidth="0.95"
              />

              {/* Kelopak Bunga Batik 8-arah */}
              <g transform="translate(200 72)">
                {[0, 45, 90, 135, 180, 225, 270, 315].map((pDeg) => (
                  <path
                    key={pDeg}
                    d="M0,-3 C4,-11 3.6,-19 0,-21.5 C-3.6,-19 -4,-11 0,-3 Z"
                    fill="#ebd3a0"
                    stroke="#8f6729"
                    strokeWidth="1"
                    transform={`rotate(${pDeg})`}
                  />
                ))}
                <circle
                  cx="0"
                  cy="0"
                  r="5.5"
                  fill="#c9a96e"
                  stroke="#8f6729"
                  strokeWidth="1"
                />
                <circle cx="0" cy="0" r="2.2" fill="#faf4eb" />
              </g>
            </g>
          ))}
        </g>

        {/* 3. MEDALI TENGAH — BINGKAI EMAS GANDA & TEKSTUR TENUN SAMAR */}
        <circle
          cx="200"
          cy="200"
          r="99.5"
          fill="#f6ebd6"
          stroke={`url(#${goldGradId})`}
          strokeWidth="2.2"
        />
        <circle
          cx="200"
          cy="200"
          r="96"
          fill="none"
          stroke="#b68d40"
          strokeWidth="0.9"
          opacity="0.8"
        />

        {/* Motif tenun samar di pinggiran dalam medali tengah */}
        <g opacity="0.52">
          {INNER_WEAVE_ANGLES.map((deg) => (
            <g key={`inner-weave-${deg}`} transform={`rotate(${deg} 200 200)`}>
              <polygon
                points="200,105.5 204.2,111.5 200,117.5 195.8,111.5"
                fill="#d6b370"
                fillOpacity="0.32"
                stroke="#a47c38"
                strokeWidth="0.85"
              />
              <line
                x1="192"
                y1="111.5"
                x2="195.8"
                y2="111.5"
                stroke="#b68d40"
                strokeWidth="0.7"
              />
            </g>
          ))}
        </g>

        {/* Lingkaran inti medali */}
        <circle
          cx="200"
          cy="200"
          r="80.5"
          fill={`url(#${innerCreamId})`}
          stroke={`url(#${goldGradId})`}
          strokeWidth="1.9"
        />
        <circle
          cx="200"
          cy="200"
          r="76.5"
          fill="none"
          stroke="#c9a96e"
          strokeWidth="0.75"
          opacity="0.75"
        />

        {/* Ornamen sulur kecil di atas inisial */}
        <g stroke="#b68d40" fill="none" strokeWidth="1.35" strokeLinecap="round">
          <path d="M200,148 C196,143 190,143 187,147 C184,151 177,153 171,150" />
          <path d="M200,148 C204,143 210,143 213,147 C216,151 223,153 229,150" />
          <path d="M188,153 C194,157 206,157 212,153" strokeWidth="1" opacity="0.85" />
          <circle cx="200" cy="144" r="2.1" fill="#c9a96e" stroke="none" />
        </g>

        {/* Inisial Kaligrafi "A & A" marun pekat dengan bayangan tipis elegan */}
        <text
          x="200"
          y="204"
          textAnchor="middle"
          dominantBaseline="central"
          filter={`url(#${textShadowId})`}
          fill="var(--theme-primary, #68131d)"
          style={{
            fontFamily: 'var(--font-script), "Great Vibes", cursive',
            fontSize: '58px',
            letterSpacing: '0.02em',
          }}
        >
          {monogram}
        </text>

        {/* Ornamen sulur kecil di bawah inisial */}
        <g stroke="#b68d40" fill="none" strokeWidth="1.35" strokeLinecap="round">
          <path d="M200,252 C196,257 190,257 187,253 C184,249 177,247 171,250" />
          <path d="M200,252 C204,257 210,257 213,253 C216,249 223,247 229,250" />
          <path d="M188,247 C194,243 206,243 212,247" strokeWidth="1" opacity="0.85" />
          <circle cx="200" cy="256" r="2.1" fill="#c9a96e" stroke="none" />
        </g>
      </svg>
    </div>
  );
}
