export type LuxuryThemePresetId =
  | 'royal-maroon'
  | 'emerald-gold'
  | 'sapphire-silver'
  | 'burgundy-rosegold'
  | 'obsidian-champagne'
  | 'teal-bronze'
  | 'custom';

export type ThemeGradientAngle = '135deg' | '180deg' | 'radial';

export interface LuxuryThemeConfig {
  presetId: LuxuryThemePresetId;
  bgDeep: string;
  bgMid: string;
  bgLight: string;
  gradientAngle: ThemeGradientAngle;
  accent1: string;
  accent2: string;
  surfaceCard: string;
  surfaceText: string;
  textLight: string;
  textMuted: string;
}

export interface LuxuryThemePreset {
  id: Exclude<LuxuryThemePresetId, 'custom'>;
  name: string;
  tagline: string;
  description: string;
  badge: string;
  theme: LuxuryThemeConfig;
}

export const DEFAULT_LUXURY_THEME: LuxuryThemeConfig = {
  presetId: 'royal-maroon',
  bgDeep: '#240408',
  bgMid: '#3B0A11',
  bgLight: '#5C111E',
  gradientAngle: '135deg',
  accent1: '#D4AF37',
  accent2: '#F7DC94',
  surfaceCard: '#FFFDF8',
  surfaceText: '#2D0A10',
  textLight: '#FFF8EE',
  textMuted: '#F3DEC2',
};

export const LUXURY_THEME_PRESETS: LuxuryThemePreset[] = [
  {
    id: 'royal-maroon',
    name: 'Merah Marun & Emas Saoraja',
    tagline: 'Nuansa Klasik Adat Bugis (Utama)',
    description:
      'Perpaduan merah marun kerajaan dan kilau emas tenun Bugis yang megah, hangat, dan tajam di layar HP.',
    badge: 'Tema Utama',
    theme: { ...DEFAULT_LUXURY_THEME },
  },
  {
    id: 'emerald-gold',
    name: 'Hijau Zamrud & Emas Keraton',
    tagline: 'Nuansa Elegan Keraton Sulawesi',
    description:
      'Degradasi hijau zamrud pekat berpadu kilau emas hangat untuk suasana teduh, anggun, dan tetap mewah.',
    badge: 'Elegan Teduh',
    theme: {
      presetId: 'emerald-gold',
      bgDeep: '#051610',
      bgMid: '#0B2B20',
      bgLight: '#144634',
      gradientAngle: '135deg',
      accent1: '#CFA54A',
      accent2: '#F3DB94',
      surfaceCard: '#FAFBF6',
      surfaceText: '#0B261C',
      textLight: '#F7FAF7',
      textMuted: '#CEE4D9',
    },
  },
  {
    id: 'sapphire-silver',
    name: 'Biru Nilam & Perak Bulan',
    tagline: 'Nuansa Malam Royal Modern',
    description:
      'Biru nilam malam yang berwibawa dipadukan bingkai perak berkilau agar nama pengantin dan jadwal sangat jelas terbaca.',
    badge: 'Modern Berwibawa',
    theme: {
      presetId: 'sapphire-silver',
      bgDeep: '#071122',
      bgMid: '#0F2242',
      bgLight: '#193766',
      gradientAngle: '135deg',
      accent1: '#B8C9DF',
      accent2: '#EAF2FC',
      surfaceCard: '#F8FAFD',
      surfaceText: '#0F203B',
      textLight: '#F4F8FF',
      textMuted: '#CEDCEF',
    },
  },
  {
    id: 'burgundy-rosegold',
    name: 'Beludru Burgundy & Rose Gold',
    tagline: 'Nuansa Romantis Malam Resepsi',
    description:
      'Warna burgundy beludru yang dalam dengan aksen rose gold lembut, serasi dengan busana pengantin gelap maupun pastel.',
    badge: 'Romantis Mewah',
    theme: {
      presetId: 'burgundy-rosegold',
      bgDeep: '#1E0511',
      bgMid: '#360C20',
      bgLight: '#541633',
      gradientAngle: '135deg',
      accent1: '#D8968E',
      accent2: '#F8CDC4',
      surfaceCard: '#FFF9F7',
      surfaceText: '#330C1D',
      textLight: '#FFF6F4',
      textMuted: '#EED0CA',
    },
  },
  {
    id: 'obsidian-champagne',
    name: 'Hitam Obsidian & Sampanye Emas',
    tagline: 'Nuansa Eksklusif Gala Malam',
    description:
      'Latar hitam arang pekat dengan kilau emas sampanye minimalis yang sangat kontras dan berkelas internasional.',
    badge: 'Eksklusif Gala',
    theme: {
      presetId: 'obsidian-champagne',
      bgDeep: '#0A0A0D',
      bgMid: '#17161B',
      bgLight: '#28252E',
      gradientAngle: '135deg',
      accent1: '#C8A96B',
      accent2: '#F1E2BB',
      surfaceCard: '#FDFCF8',
      surfaceText: '#1A181F',
      textLight: '#FAF8F2',
      textMuted: '#DDD5C5',
    },
  },
  {
    id: 'teal-bronze',
    name: 'Toska Malam & Perunggu Antik',
    tagline: 'Nuansa Hangat Pesisir Sulawesi',
    description:
      'Toska samudera gelap berpadu kilau perunggu keemasan yang unik, segar, dan nyaman dilihat di segala pencahayaan.',
    badge: 'Unik Hangat',
    theme: {
      presetId: 'teal-bronze',
      bgDeep: '#05171A',
      bgMid: '#0B2D33',
      bgLight: '#134750',
      gradientAngle: '135deg',
      accent1: '#CC945E',
      accent2: '#F2C99C',
      surfaceCard: '#FAF9F6',
      surfaceText: '#0C292E',
      textLight: '#F4FAFA',
      textMuted: '#C9E1E2',
    },
  },
];

export function normalizeHex(input: unknown, fallback: string): string {
  if (typeof input !== 'string') return fallback;
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return `#${cleaned[0]}${cleaned[0]}${cleaned[1]}${cleaned[1]}${cleaned[2]}${cleaned[2]}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned}`.toUpperCase();
  }
  return fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const safe = normalizeHex(hex, '#240408').slice(1);
  return {
    r: parseInt(safe.slice(0, 2), 16),
    g: parseInt(safe.slice(2, 4), 16),
    b: parseInt(safe.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/**
 * Computes WCAG 2.x relative luminance in range [0, 1].
 */
export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Contrast guardrail: ensures dark backdrop colors never exceed `maxLuminance` (0.16)
 * so light typography and gold accents remain crisp and readable everywhere.
 */
export function enforceDarkLuminance(
  hex: string,
  maxLuminance = 0.16
): {
  hex: string;
  wasClamped: boolean;
  originalLuminance: number;
  finalLuminance: number;
} {
  const safe = normalizeHex(hex, '#240408');
  const originalLuminance = getRelativeLuminance(safe);
  if (originalLuminance <= maxLuminance) {
    return {
      hex: safe,
      wasClamped: false,
      originalLuminance,
      finalLuminance: originalLuminance,
    };
  }

  const { r, g, b } = hexToRgb(safe);
  // Binary search scale factor so hue/saturation remain intact while luminance <= maxLuminance
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    const candidate = rgbToHex(r * mid, g * mid, b * mid);
    if (getRelativeLuminance(candidate) <= maxLuminance) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const clampedHex = rgbToHex(r * lo, g * lo, b * lo);
  return {
    hex: clampedHex,
    wasClamped: true,
    originalLuminance,
    finalLuminance: getRelativeLuminance(clampedHex),
  };
}

/**
 * Automatically harmonizes light card surface & card ink colors with any chosen dark palette.
 */
export function harmonizeSurfaceColors(bgDeep: string, accent2: string): {
  surfaceCard: string;
  surfaceText: string;
  textLight: string;
  textMuted: string;
} {
  const deepRgb = hexToRgb(bgDeep);
  const accentRgb = hexToRgb(accent2);

  // Subtle warm/cool tint of surface card derived from accent2 (97% white + 3% accent)
  const surfaceCard = rgbToHex(
    255 * 0.96 + accentRgb.r * 0.04,
    255 * 0.96 + accentRgb.g * 0.04,
    255 * 0.96 + accentRgb.b * 0.04
  );

  // Rich dark ink harmonized with bgDeep (guaranteed very dark for crisp AA+ contrast on surfaceCard)
  const surfaceText = enforceDarkLuminance(bgDeep, 0.04).hex;

  // High-contrast light text & muted light text over dark backgrounds
  const textLight = rgbToHex(
    255 * 0.95 + accentRgb.r * 0.05,
    255 * 0.95 + accentRgb.g * 0.05,
    255 * 0.94 + accentRgb.b * 0.06
  );

  const textMuted = rgbToHex(
    235 * 0.8 + accentRgb.r * 0.16 + deepRgb.r * 0.04,
    232 * 0.8 + accentRgb.g * 0.16 + deepRgb.g * 0.04,
    228 * 0.8 + accentRgb.b * 0.16 + deepRgb.b * 0.04
  );

  return { surfaceCard, surfaceText, textLight, textMuted };
}

export function getPresetById(id?: string | null): LuxuryThemePreset {
  // Backward-compatible mapping from older 4-preset IDs
  if (id === 'burgundy-velvet') {
    return (
      LUXURY_THEME_PRESETS.find((p) => p.id === 'burgundy-rosegold') ||
      LUXURY_THEME_PRESETS[0]
    );
  }
  if (id === 'sapphire-bugis') {
    return (
      LUXURY_THEME_PRESETS.find((p) => p.id === 'sapphire-silver') ||
      LUXURY_THEME_PRESETS[0]
    );
  }
  return (
    LUXURY_THEME_PRESETS.find((p) => p.id === id) || LUXURY_THEME_PRESETS[0]
  );
}

export function normalizeThemeConfig(
  raw?: Partial<LuxuryThemeConfig> | null,
  legacyPresetId?: string | null
): LuxuryThemeConfig {
  const basePreset = getPresetById(raw?.presetId || legacyPresetId);
  if (!raw || typeof raw !== 'object') {
    return { ...basePreset.theme };
  }

  const presetId: LuxuryThemePresetId =
    raw.presetId === 'custom'
      ? 'custom'
      : getPresetById(raw.presetId || legacyPresetId).id;

  const angle: ThemeGradientAngle =
    raw.gradientAngle === '180deg' || raw.gradientAngle === 'radial'
      ? raw.gradientAngle
      : '135deg';

  const bgDeep = enforceDarkLuminance(
    normalizeHex(raw.bgDeep, basePreset.theme.bgDeep),
    0.1
  ).hex;
  const bgMid = enforceDarkLuminance(
    normalizeHex(raw.bgMid, basePreset.theme.bgMid),
    0.14
  ).hex;
  const bgLight = enforceDarkLuminance(
    normalizeHex(raw.bgLight, basePreset.theme.bgLight),
    0.16
  ).hex;

  const accent1 = normalizeHex(raw.accent1, basePreset.theme.accent1);
  const accent2 = normalizeHex(raw.accent2, basePreset.theme.accent2);

  const harmonized = harmonizeSurfaceColors(bgDeep, accent2);

  return {
    presetId,
    bgDeep,
    bgMid,
    bgLight,
    gradientAngle: angle,
    accent1,
    accent2,
    surfaceCard: normalizeHex(raw.surfaceCard, harmonized.surfaceCard),
    surfaceText: normalizeHex(raw.surfaceText, harmonized.surfaceText),
    textLight: normalizeHex(raw.textLight, harmonized.textLight),
    textMuted: normalizeHex(raw.textMuted, harmonized.textMuted),
  };
}

export function buildThemeBackgroundGradient(theme: LuxuryThemeConfig): string {
  if (theme.gradientAngle === 'radial') {
    return `radial-gradient(ellipse 95% 82% at 50% 24%, ${theme.bgLight} 0%, ${theme.bgMid} 54%, ${theme.bgDeep} 100%)`;
  }
  return `linear-gradient(${theme.gradientAngle}, ${theme.bgDeep} 0%, ${theme.bgMid} 52%, ${theme.bgLight} 100%)`;
}

export function buildThemeCssVariables(theme: LuxuryThemeConfig): Record<string, string> {
  const deepRgb = hexToRgb(theme.bgDeep);
  const midRgb = hexToRgb(theme.bgMid);
  const lightRgb = hexToRgb(theme.bgLight);
  const accent1Rgb = hexToRgb(theme.accent1);
  const accent2Rgb = hexToRgb(theme.accent2);
  const cardRgb = hexToRgb(theme.surfaceCard);
  const cardTextRgb = hexToRgb(theme.surfaceText);
  const textLightRgb = hexToRgb(theme.textLight);

  return {
    '--theme-bg-deep': theme.bgDeep,
    '--theme-bg-mid': theme.bgMid,
    '--theme-bg-light': theme.bgLight,
    '--theme-gradient-angle': theme.gradientAngle,
    '--theme-accent-1': theme.accent1,
    '--theme-accent-2': theme.accent2,
    '--theme-surface-card': theme.surfaceCard,
    '--theme-surface-text': theme.surfaceText,
    '--theme-text-light': theme.textLight,
    '--theme-text-muted': theme.textMuted,

    '--theme-bg-deep-rgb': `${deepRgb.r}, ${deepRgb.g}, ${deepRgb.b}`,
    '--theme-bg-mid-rgb': `${midRgb.r}, ${midRgb.g}, ${midRgb.b}`,
    '--theme-bg-light-rgb': `${lightRgb.r}, ${lightRgb.g}, ${lightRgb.b}`,
    '--theme-accent-1-rgb': `${accent1Rgb.r}, ${accent1Rgb.g}, ${accent1Rgb.b}`,
    '--theme-accent-2-rgb': `${accent2Rgb.r}, ${accent2Rgb.g}, ${accent2Rgb.b}`,
    '--theme-surface-card-rgb': `${cardRgb.r}, ${cardRgb.g}, ${cardRgb.b}`,
    '--theme-surface-text-rgb': `${cardTextRgb.r}, ${cardTextRgb.g}, ${cardTextRgb.b}`,
    '--theme-text-light-rgb': `${textLightRgb.r}, ${textLightRgb.g}, ${textLightRgb.b}`,

    '--theme-bg-gradient': buildThemeBackgroundGradient(theme),
    '--theme-accent-gradient': `linear-gradient(135deg, ${theme.accent1} 0%, ${theme.accent2} 50%, ${theme.accent1} 100%)`,
    '--theme-cta-gradient': `linear-gradient(135deg, ${theme.bgLight} 0%, ${theme.bgMid} 52%, ${theme.bgDeep} 100%)`,
  };
}

export function applyLuxuryThemeToDocument(theme: LuxuryThemeConfig): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const vars = buildThemeCssVariables(theme);
  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }
  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', theme.bgDeep);
  }
}
