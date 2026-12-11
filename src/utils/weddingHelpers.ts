export interface CompressedImageResult {
  dataUrl: string;
  sizeKB: number;
  width: number;
  height: number;
  format: 'webp' | 'jpeg';
}

/**
 * Compresses any uploaded photo from mobile gallery using HTML5 Canvas
 * to max width 640px and quality 0.68 (WebP if supported by browser, otherwise JPEG,
 * target size ~40–55 KB per photo) before saving to pengaturan_undangan/akram_anni_media.
 */
export function compressImageFile(
  file: File,
  maxWidth = 640,
  quality = 0.68
): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
      img.onload = () => {
        const naturalW = img.naturalWidth || img.width;
        const naturalH = img.naturalHeight || img.height;
        const scale = naturalW > maxWidth ? maxWidth / naturalW : 1;
        const targetW = Math.max(1, Math.round(naturalW * scale));
        const targetH = Math.max(1, Math.round(naturalH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D tidak tersedia di browser ini.'));
          return;
        }

        // Active theme deep matte fill protects transparent PNGs from turning harsh black
        const computedBg =
          typeof window !== 'undefined'
            ? window
                .getComputedStyle(document.documentElement)
                .getPropertyValue('--theme-bg-deep')
                .trim()
            : '';
        ctx.fillStyle = computedBg || '#240408';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Prefer WebP (smaller ~40-55 KB at 0.68) when browser supports encoding it
        let dataUrl = canvas.toDataURL('image/webp', quality);
        let format: 'webp' | 'jpeg' = 'webp';
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
          format = 'jpeg';
        }

        const base64Length = dataUrl.length - (dataUrl.indexOf(',') + 1);
        const sizeBytes = Math.round((base64Length * 3) / 4);
        const sizeKB = Math.max(1, Math.round(sizeBytes / 1024));

        resolve({ dataUrl, sizeKB, width: targetW, height: targetH, format });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Normalizes Indonesian / international phone numbers for wa.me links:
 * e.g. "0812-3456-789" -> "628123456789", "+62 812 3456 789" -> "628123456789".
 * Returns empty string if no valid digits are provided (e.g. optional group WA).
 */
export function normalizeWhatsappNumber(rawInput: string | null | undefined): string {
  if (!rawInput) return '';
  const digits = rawInput.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('08')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8') && digits.length >= 9 && digits.length <= 13) {
    return `62${digits}`;
  }
  return digits;
}

/**
 * Parses YouTube links (watch?v=, youtu.be/, shorts/, live/, embed/, or raw 11-char ID)
 * and safely returns a clean 16:9 embed URL.
 */
export function extractYouTubeVideoId(rawInput: string): string | null {
  const input = rawInput.trim();
  if (!input) return null;

  // Direct 11-char YouTube video ID
  if (/^[A-Za-z0-9_-]{11}$/.test(input)) {
    return input;
  }

  try {
    const normalized = /^https?:\/\//i.test(input) ? input : `https://${input}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[A-Za-z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }

      const parts = url.pathname.split('/').filter(Boolean);
      if (
        parts.length >= 2 &&
        ['embed', 'shorts', 'live', 'v'].includes(parts[0]) &&
        /^[A-Za-z0-9_-]{11}$/.test(parts[1])
      ) {
        return parts[1];
      }
    }
  } catch {
    // Fall back to regex extraction for partially pasted strings
    const match = input.match(
      /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
    );
    if (match?.[1]) return match[1];
  }

  return null;
}

export function parseYouTubeEmbedUrl(rawInput: string): string {
  const videoId = extractYouTubeVideoId(rawInput);
  if (!videoId) return '';
  return `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`;
}

/**
 * Generates safe Google Maps iframe embed URL & navigation link from Plus Code / coordinates / address.
 */
export function buildGoogleMapsUrls(plusCodeOrCoords: string, address: string): {
  embedUrl: string;
  mapsLink: string;
} {
  const cleanCode = plusCodeOrCoords.trim();
  const cleanAddress = address.trim();
  const queryText =
    cleanCode && cleanAddress && !cleanAddress.includes(cleanCode)
      ? `${cleanCode}, ${cleanAddress}`
      : cleanCode || cleanAddress || '4HHR+GVF, Kabba, Minasatene, Pangkep';

  const encoded = encodeURIComponent(queryText);
  return {
    embedUrl: `https://maps.google.com/maps?q=${encoded}&t=&z=16&ie=UTF8&iwloc=&output=embed`,
    mapsLink: `https://www.google.com/maps/search/?api=1&query=${encoded}`,
  };
}

/**
 * Cleans guest names from URL parameters (?to=..., /akram-anni/?to=...),
 * decoding %20 / + / & / commas cleanly and stripping invisible characters.
 */
export function cleanGuestName(raw: string | null | undefined): string {
  if (!raw) return 'Tamu Undangan';
  let decoded = raw;
  try {
    // Handle single or double-encoded query params cleanly
    const withSpaces = decoded.replace(/\+/g, ' ');
    decoded = decodeURIComponent(withSpaces);
    if (/%[0-9A-Fa-f]{2}/.test(decoded)) {
      decoded = decodeURIComponent(decoded);
    }
  } catch {
    decoded = raw.replace(/\+/g, ' ');
  }

  const cleaned = decoded
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF\u00A0]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > 0 ? cleaned.slice(0, 100) : 'Tamu Undangan';
}

export function parseGuestNameFromUrl(): string {
  if (typeof window === 'undefined') return 'Tamu Undangan';
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('to') || params.get('tamu') || params.get('kepada');
  return cleanGuestName(raw);
}

/**
 * Normalizes Instagram handle & profile URL safely.
 */
export function normalizeInstagram(input: string): { handle: string; url: string } {
  const raw = input.trim();
  if (!raw) return { handle: '@', url: 'https://instagram.com/' };

  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      const seg = parsed.pathname.split('/').filter(Boolean)[0] || '';
      const cleanSeg = seg.replace(/^@/, '');
      return {
        handle: cleanSeg ? `@${cleanSeg}` : '@',
        url: cleanSeg ? `https://instagram.com/${cleanSeg}` : raw,
      };
    } catch {
      return { handle: raw, url: 'https://instagram.com/' };
    }
  }

  const username = raw.replace(/^@+/, '').replace(/\s+/g, '');
  return {
    handle: username ? `@${username}` : '@',
    url: username ? `https://instagram.com/${username}` : 'https://instagram.com/',
  };
}

/**
 * Formats raw account numbers into clean readable groups (e.g. 1234 5678 90).
 */
export function formatAccountDisplay(rawNumber: string): string {
  const clean = rawNumber.replace(/\s+/g, '');
  if (!clean) return '';
  return clean.replace(/(.{4})/g, '$1 ').trim();
}

/**
 * Formats an ISO string into WITA (UTC+8) datetime-local input value "YYYY-MM-DDTHH:mm".
 */
export function isoToDatetimeLocal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '2027-04-19T09:00';
  // Convert to UTC+8 (WITA)
  const witaMs = d.getTime() + 8 * 60 * 60 * 1000;
  const wita = new Date(witaMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${wita.getUTCFullYear()}-${pad(wita.getUTCMonth() + 1)}-${pad(
    wita.getUTCDate()
  )}T${pad(wita.getUTCHours())}:${pad(wita.getUTCMinutes())}`;
}

export function datetimeLocalToWitaIso(localVal: string): string {
  if (!localVal || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(localVal)) {
    return '2027-04-19T09:00:00+08:00';
  }
  const base = localVal.slice(0, 16);
  return `${base}:00+08:00`;
}

export function formatIndonesianDateStrings(iso: string): {
  display: string;
  short: string;
} {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { display: 'Senin, 19 April 2027', short: '19 . 04 . 2027' };
  }
  const witaDate = new Date(d.getTime() + 8 * 60 * 60 * 1000);
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const dayName = days[witaDate.getUTCDay()];
  const dayNum = witaDate.getUTCDate();
  const monthName = months[witaDate.getUTCMonth()];
  const monthNum = String(witaDate.getUTCMonth() + 1).padStart(2, '0');
  const year = witaDate.getUTCFullYear();
  return {
    display: `${dayName}, ${dayNum} ${monthName} ${year}`,
    short: `${String(dayNum).padStart(2, '0')} · ${monthNum} · ${year}`,
  };
}

/**
 * Estimates serialized JSON payload size in KB (for Firestore 1 MB document safety guard).
 */
export function estimateJsonSizeKB(value: unknown): number {
  try {
    const bytes = new Blob([JSON.stringify(value)]).size;
    return Math.round(bytes / 1024);
  } catch {
    return 0;
  }
}

export function sanitizeExternalUrl(url: string, fallback = '#'): string {
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return fallback;
}

export interface CountdownTimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  passed: boolean;
}

/**
 * Calculates remaining days, hours, minutes, and seconds to the wedding ISO date.
 */
export function calculateCountdown(targetIso: string): CountdownTimeLeft {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (!Number.isFinite(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, passed: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    passed: false,
  };
}

/**
 * Safe copy-to-clipboard utility with fallback for embedded mobile webviews.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export interface CalendarEventInput {
  title: string;
  startUtc: string;
  endUtc: string;
  location: string;
  details: string;
}

/**
 * Builds a Google Calendar event creation URL for Save The Date.
 */
export function buildGoogleCalendarUrl(event: CalendarEventInput): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${event.startUtc}/${event.endUtc}`,
    details: event.details,
    location: event.location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Generates and triggers a lightweight RFC-5545 .ics calendar file download
 * so guests on iOS Calendar, Apple Calendar, Android, and Outlook can save the wedding date offline.
 */
export function downloadWeddingIcs(event: CalendarEventInput, filename = 'save-the-date-wedding.ics'): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const escapeIcs = (value: string) =>
    value
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');

  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Royal Bugis Wedding Invitation//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${dtStamp}-wedding@royalbugis`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${event.startUtc}`,
    `DTEND:${event.endUtc}`,
    `SUMMARY:${escapeIcs(event.title)}`,
    `DESCRIPTION:${escapeIcs(event.details)}`,
    `LOCATION:${escapeIcs(event.location)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  try {
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  } catch {
    return false;
  }
}

