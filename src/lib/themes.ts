export type WeddingThemeId =
  | 'marun-emas-bugis'
  | 'zamrud-royal'
  | 'biru-safir'
  | 'cokelat-moka'
  | 'ungu-anggrek'
  | 'hitam-obsidian';

interface WeddingThemeDefinition {
  id: WeddingThemeId;
  name: string;
  subtitle: string;
  badge?: string;
  primary: string;
  primaryDark: string;
  primaryDeep: string;
  primaryHover: string;
  primaryTint: string;
  accent: string;
  accentSoft: string;
  accentBright: string;
  accentMuted: string;
  bg: string;
  bgOuter: string;
  bgCard: string;
  bgCardDeep: string;
  textHeading: string;
  textBody: string;
  textDark: string;
  shadowRgb: string;
}

export const WEDDING_THEMES: readonly WeddingThemeDefinition[] = [
  {
    id: 'marun-emas-bugis',
    name: 'Marun Emas Bugis',
    subtitle: 'Nuansa adat klasik marun hangat dengan sentuhan emas murni',
    badge: 'Bawaan',
    primary: '#68131d',
    primaryDark: '#470a12',
    primaryDeep: '#5B0E14',
    primaryHover: '#7e1925',
    primaryTint: '#8f1d2c',
    accent: '#d4af37',
    accentSoft: '#c9a96e',
    accentBright: '#f0d584',
    accentMuted: '#8c6d3f',
    bg: '#f6f0e4',
    bgOuter: '#ece4d8',
    bgCard: '#faf4eb',
    bgCardDeep: '#f4e8d6',
    textHeading: '#68131d',
    textBody: '#3B2623',
    textDark: '#261412',
    shadowRgb: '104, 19, 29',
  },
  {
    id: 'zamrud-royal',
    name: 'Zamrud Royal',
    subtitle: 'Hijau zamrud teduh bergradasi gelap dengan kilau emas elegan',
    primary: '#0d3b2e',
    primaryDark: '#062119',
    primaryDeep: '#092d23',
    primaryHover: '#145241',
    primaryTint: '#1b6853',
    accent: '#d4af37',
    accentSoft: '#c9a96e',
    accentBright: '#f0d584',
    accentMuted: '#8c6d3f',
    bg: '#f3f6f1',
    bgOuter: '#e4ebe2',
    bgCard: '#f8fbf6',
    bgCardDeep: '#eaf2e6',
    textHeading: '#0d3b2e',
    textBody: '#253831',
    textDark: '#12221c',
    shadowRgb: '13, 59, 46',
  },
  {
    id: 'biru-safir',
    name: 'Biru Safir Ningrat',
    subtitle: 'Biru malam bangsawan dipadukan aksen emas sampanye halus',
    primary: '#102542',
    primaryDark: '#081426',
    primaryDeep: '#0c1d36',
    primaryHover: '#193761',
    primaryTint: '#244c82',
    accent: '#dfbd69',
    accentSoft: '#cfb060',
    accentBright: '#f4dc94',
    accentMuted: '#8b7032',
    bg: '#f2f5f9',
    bgOuter: '#e3e9f2',
    bgCard: '#f7f9fc',
    bgCardDeep: '#e8eff8',
    textHeading: '#102542',
    textBody: '#273347',
    textDark: '#131b29',
    shadowRgb: '16, 37, 66',
  },
  {
    id: 'cokelat-moka',
    name: 'Cokelat Moka Elegan',
    subtitle: 'Cokelat kayu hangat berpadu krem sampanye yang lembut',
    primary: '#4a2c1d',
    primaryDark: '#2b180f',
    primaryDeep: '#3a2115',
    primaryHover: '#613b28',
    primaryTint: '#774b35',
    accent: '#e6c89c',
    accentSoft: '#d6b584',
    accentBright: '#f6e0bc',
    accentMuted: '#8c6b43',
    bg: '#f7f2ec',
    bgOuter: '#eae1d7',
    bgCard: '#fbf8f3',
    bgCardDeep: '#efe4d6',
    textHeading: '#4a2c1d',
    textBody: '#443026',
    textDark: '#291a12',
    shadowRgb: '74, 44, 29',
  },
  {
    id: 'ungu-anggrek',
    name: 'Ungu Anggrek Mewah',
    subtitle: 'Ungu beludru anggun dengan sentuhan rose gold yang romantis',
    primary: '#4a154b',
    primaryDark: '#29092a',
    primaryDeep: '#3a0f3b',
    primaryHover: '#611e62',
    primaryTint: '#7a297b',
    accent: '#e0a9a9',
    accentSoft: '#cfa0a4',
    accentBright: '#f3cbcb',
    accentMuted: '#8a5a60',
    bg: '#f8f2f7',
    bgOuter: '#ede2eb',
    bgCard: '#fcf7fb',
    bgCardDeep: '#f2e4f0',
    textHeading: '#4a154b',
    textBody: '#3e243f',
    textDark: '#261227',
    shadowRgb: '74, 21, 75',
  },
  {
    id: 'hitam-obsidian',
    name: 'Hitam Obsidian Emas',
    subtitle: 'Hitam pekat modern dengan kilau emas mewah berkelas',
    primary: '#1c1c1e',
    primaryDark: '#0a0a0b',
    primaryDeep: '#121214',
    primaryHover: '#2c2c30',
    primaryTint: '#3a3a40',
    accent: '#e5c158',
    accentSoft: '#d0ab46',
    accentBright: '#f6dc84',
    accentMuted: '#937524',
    bg: '#f4f3ef',
    bgOuter: '#e7e5df',
    bgCard: '#faf9f6',
    bgCardDeep: '#edeae1',
    textHeading: '#1c1c1e',
    textBody: '#333336',
    textDark: '#161618',
    shadowRgb: '28, 28, 30',
  },
];

export function resolveWeddingTheme(themeId?: string): WeddingThemeDefinition {
  return (
    WEDDING_THEMES.find((theme) => theme.id === themeId) ?? WEDDING_THEMES[0]
  );
}

export function applyWeddingThemeToDocument(themeId?: string): void {
  if (typeof document === 'undefined') return;
  const theme = resolveWeddingTheme(themeId);
  const rootStyle = document.documentElement.style;

  rootStyle.setProperty('--theme-primary', theme.primary);
  rootStyle.setProperty('--theme-primary-dark', theme.primaryDark);
  rootStyle.setProperty('--theme-primary-deep', theme.primaryDeep);
  rootStyle.setProperty('--theme-primary-hover', theme.primaryHover);
  rootStyle.setProperty('--theme-primary-tint', theme.primaryTint);
  rootStyle.setProperty('--theme-accent', theme.accent);
  rootStyle.setProperty('--theme-accent-soft', theme.accentSoft);
  rootStyle.setProperty('--theme-accent-bright', theme.accentBright);
  rootStyle.setProperty('--theme-accent-muted', theme.accentMuted);
  rootStyle.setProperty('--theme-bg', theme.bg);
  rootStyle.setProperty('--theme-bg-outer', theme.bgOuter);
  rootStyle.setProperty('--theme-bg-card', theme.bgCard);
  rootStyle.setProperty('--theme-bg-card-deep', theme.bgCardDeep);
  rootStyle.setProperty('--theme-text-heading', theme.textHeading);
  rootStyle.setProperty('--theme-text-body', theme.textBody);
  rootStyle.setProperty('--theme-text-dark', theme.textDark);
  rootStyle.setProperty('--theme-shadow-rgb', theme.shadowRgb);
  rootStyle.setProperty(
    '--theme-gradient',
    `linear-gradient(135deg, ${theme.primary} 0%, ${theme.primaryDark} 100%)`
  );
  rootStyle.setProperty(
    '--theme-gradient-vertical',
    `linear-gradient(180deg, ${theme.primary} 0%, ${theme.primaryDeep} 48%, ${theme.primaryDark} 100%)`
  );
}
