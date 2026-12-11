import { normalizeWhatsappNumber } from './weddingHelpers';

export interface ParsedGuestRow {
  id: string;
  name: string;
  phone: string;
  normalizedPhone: string;
  /**
   * True when normalized phone has fewer than 10 digits or more than 13 digits
   * (or when a phone was provided but looks suspiciously short/long).
   */
  needsPhoneCheck: boolean;
  digitCount: number;
}

export interface VoiceGuestParseResult {
  name: string;
  phone: string;
  normalizedPhone: string;
  needsPhoneCheck: boolean;
  digitCount: number;
  rawTranscript: string;
}

/**
 * Checks Indonesian WhatsApp digit length guardrails (10–13 digits).
 * Flags any non-empty normalized number with < 10 or > 13 digits with "Periksa Nomor".
 */
export function evaluateGuestPhone(rawPhone: string): {
  normalizedPhone: string;
  digitCount: number;
  needsPhoneCheck: boolean;
} {
  const normalizedPhone = normalizeWhatsappNumber(rawPhone);
  const digitCount = normalizedPhone.length;
  const needsPhoneCheck = digitCount > 0 && (digitCount < 10 || digitCount > 13);
  return {
    normalizedPhone,
    digitCount,
    needsPhoneCheck,
  };
}

/**
 * Converts spoken Indonesian digits (nol, kosong, satu..sembilan, plus enam dua)
 * into clean numeric digits while leaving regular guest name words untouched.
 */
const SPOKEN_DIGIT_MAP: Record<string, string> = {
  nol: '0',
  kosong: '0',
  zero: '0',
  satu: '1',
  dua: '2',
  tiga: '3',
  empat: '4',
  lima: '5',
  enam: '6',
  nam: '6',
  tujuh: '7',
  tuju: '7',
  delapan: '8',
  lapan: '8',
  sembilan: '9',
};

export function convertIndonesianSpokenDigits(input: string): string {
  // Handle "plus enam dua" or "tambah enam dua"
  let text = input
    .replace(/\b(plus|tambah)\s+enam\s+dua\b/gi, '62')
    .replace(/\b(plus|tambah)\s+62\b/gi, '62');

  // Replace standalone Indonesian number words with their corresponding digit
  const words = text.split(/\s+/);
  const converted = words.map((word) => {
    const cleaned = word.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (cleaned in SPOKEN_DIGIT_MAP) {
      return SPOKEN_DIGIT_MAP[cleaned];
    }
    return word;
  });

  text = converted.join(' ');
  return text;
}

function capitalizeGuestName(raw: string): string {
  const trimmed = raw
    .replace(/^[\d.\-•*)+\s]+/, '')
    .replace(/[\s\-:,;|]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!trimmed) return '';
  return trimmed
    .split(' ')
    .map((word) => {
      if (!word) return '';
      if (/^[A-Z0-9.&,]+$/.test(word) && word.length <= 5) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

/**
 * Parses a single Indonesian voice transcript (1 guest per tap) into { name, phone }.
 * Handles cues like "nomor", "WA", "nomor HP", "nomer", or inline spoken digits.
 * Example: "Ardiansyah nomor WA kosong delapan satu tiga dua delapan kosong tiga dua sembilan kosong enam"
 */
export function parseIndonesianVoiceGuest(rawTranscript: string): VoiceGuestParseResult {
  const original = rawTranscript.trim();
  if (!original) {
    return {
      name: '',
      phone: '',
      normalizedPhone: '',
      needsPhoneCheck: false,
      digitCount: 0,
      rawTranscript: '',
    };
  }

  // Split explicitly on spoken cue words first
  const cueRegex =
    /\b(?:nomor\s+wa|nomer\s+wa|nomor\s+whatsapp|nomor\s+hp|nomer\s+hp|nomor\s+telepon|nomor\s+telpon|no\s+wa|no\s+hp|nomor|nomer|whatsapp|wa|hp|telepon|telpon)\b/i;
  const cueMatch = original.match(cueRegex);

  let namePart = '';
  let phonePart = '';

  if (cueMatch && cueMatch.index !== undefined) {
    namePart = original.slice(0, cueMatch.index).trim();
    phonePart = original.slice(cueMatch.index + cueMatch[0].length).trim();
  } else {
    // No explicit cue word: convert spoken digits and split where a digit run starts
    const convertedAll = convertIndonesianSpokenDigits(original);
    const digitRunMatch = convertedAll.match(/(?:\+?\d[\d\s\-]{5,})/);
    if (digitRunMatch && digitRunMatch.index !== undefined) {
      namePart = convertedAll.slice(0, digitRunMatch.index).trim();
      phonePart = convertedAll.slice(digitRunMatch.index).trim();
    } else {
      namePart = original;
      phonePart = '';
    }
  }

  const convertedPhoneText = convertIndonesianSpokenDigits(phonePart);
  const rawDigitsOnly = convertedPhoneText.replace(/[^\d+]/g, '');
  const { normalizedPhone, digitCount, needsPhoneCheck } = evaluateGuestPhone(rawDigitsOnly);

  return {
    name: capitalizeGuestName(namePart),
    phone: normalizedPhone || rawDigitsOnly,
    normalizedPhone,
    needsPhoneCheck: digitCount === 0 ? true : needsPhoneCheck,
    digitCount,
    rawTranscript: original,
  };
}

/**
 * Parses multi-line guest lists pasted from WhatsApp or Phone Notes.
 * Supports formats like:
 *   "1. Ardiansyah - 081328032906"
 *   "2. Stefani 0852 9988 7766"
 *   "Bapak Andi Makkasau & Ibu | +62 812-3456-7890"
 *   "H. Abd. Rahman, 081355443322"
 */
export function parseBulkGuestNotes(rawText: string): ParsedGuestRow[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const now = Date.now();
  const rows: ParsedGuestRow[] = [];

  lines.forEach((rawLine, index) => {
    // Strip leading numbering like "1.", "12)", "- ", "• "
    const line = rawLine.replace(/^\s*(?:\d+[.)]\s*|[-•*]\s+)/, '').trim();
    if (!line) return;

    let name = '';
    let rawPhone = '';

    // 1. Explicit delimiter: | ; or tab
    const pipeParts = line.split(/[|;\t]/).map((p) => p.trim());
    if (pipeParts.length >= 2) {
      name = pipeParts[0];
      rawPhone = pipeParts[1];
    } else {
      // 2. Trailing phone pattern (handles spaces, dashes, dots, parentheses inside number)
      const phoneMatch = line.match(
        /(.*?)(?:\s*[-–—:,/]\s*|\s+)((?:\+?62|0|8)[\d\s\-().]{6,18}\d)\s*$/
      );
      if (phoneMatch) {
        name = phoneMatch[1].trim();
        rawPhone = phoneMatch[2].trim();
      } else {
        // 3. Check if the entire line is only a name
        name = line;
        rawPhone = '';
      }
    }

    const cleanName = name.replace(/[\s\-–—:,;]+$/, '').trim();
    const { normalizedPhone, digitCount, needsPhoneCheck } = evaluateGuestPhone(rawPhone);

    if (!cleanName && !normalizedPhone) return;

    rows.push({
      id: `bulk-${now}-${index}`,
      name: cleanName,
      phone: normalizedPhone,
      normalizedPhone,
      needsPhoneCheck,
      digitCount,
    });
  });

  return rows;
}

/**
 * Detects whether the current browser is an in-app WebView (WhatsApp, Instagram, Facebook, TikTok, Line)
 * where Web Speech API (SpeechRecognition) is commonly unavailable or restricted.
 */
export function detectInAppWebView(): { isInApp: boolean; appName: string } {
  if (typeof navigator === 'undefined') {
    return { isInApp: false, appName: '' };
  }
  const ua = navigator.userAgent || '';
  if (/WhatsApp/i.test(ua)) return { isInApp: true, appName: 'WhatsApp' };
  if (/Instagram/i.test(ua)) return { isInApp: true, appName: 'Instagram' };
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return { isInApp: true, appName: 'Facebook' };
  if (/BytedanceWebview|TikTok/i.test(ua)) return { isInApp: true, appName: 'TikTok' };
  if (/Line\//i.test(ua)) return { isInApp: true, appName: 'LINE' };
  return { isInApp: false, appName: '' };
}
