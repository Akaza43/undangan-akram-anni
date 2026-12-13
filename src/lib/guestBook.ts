export type GuestCategory = 'personal' | 'keluarga' | 'alumni';

export type GuestSentStatus = 'belum' | 'sudah';

export interface GuestEntry {
  id: string;
  name: string;
  phone: string;
  category: GuestCategory;
  invitationLink: string;
  createdAtIso: string;
  sentStatus?: GuestSentStatus;
  sentAtIso?: string;
}

export type GuestTemplates = Record<GuestCategory, string>;

const INVITATION_BASE_URL = 'https://undangan-akram-anni.vercel.app';

export const GUEST_CATEGORY_OPTIONS: ReadonlyArray<{
  id: GuestCategory;
  icon: string;
  label: string;
  pill: string;
  hint: string;
}> = [
  {
    id: 'personal',
    icon: '👤',
    label: 'Personal',
    pill: '👤 Personal',
    hint: 'Untuk sahabat dekat, rekan kerja, atau tamu perorangan',
  },
  {
    id: 'keluarga',
    icon: '👨‍👩‍👧‍👦',
    label: 'Grup Keluarga',
    pill: '👨‍👩‍👧‍👦 Grup Keluarga',
    hint: 'Untuk keluarga besar, kerabat, atau rombongan keluarga',
  },
  {
    id: 'alumni',
    icon: '🎓',
    label: 'Grup Alumni',
    pill: '🎓 Grup Alumni',
    hint: 'Untuk grup sekolah, kuliah, atau komunitas sahabat',
  },
];

export const DEFAULT_GUEST_TEMPLATES: GuestTemplates = {
  personal: `_Assalamualaikum Warahmatullahi Wabarakatuh_

Kepada Yth. *[NAMA_TAMU]*

Dengan memohon rahmat dan ridho Allah SWT, tanpa mengurangi rasa hormat, kami bermaksud mengundang Bapak/Ibu/Sahabat untuk hadir serta memberikan doa restu pada acara pernikahan kami.

*Berikut link undangan kami*, untuk info lengkap jadwal & lokasi acara bisa kunjungi :

[LINK_UNDANGAN]

*Harap dibuka dengan chrome*

Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila *[NAMA_TAMU]* berkenan hadir dan memberikan doa restu.

*Mohon maaf perihal undangan hanya di bagikan melalui pesan ini.*

Terima kasih banyak atas perhatian dan doa baiknya.

_Wassalamualaikum Warahmatullahi Wabarakatuh_

Salam Hormat
Akram & Anni`,

  keluarga: `_Assalamualaikum Warahmatullahi Wabarakatuh_

Kepada Yth. Keluarga Besar *[NAMA_TAMU]*

Dengan penuh rasa syukur dan hormat, kami mengundang seluruh keluarga besar untuk hadir, bersilaturahmi, serta memberikan doa restu pada hari bahagia pernikahan kami.

*Berikut link undangan kami*, untuk info lengkap jadwal & lokasi acara bisa kunjungi :

[LINK_UNDANGAN]

*Harap dibuka dengan chrome*

Kehadiran dan doa restu dari keluarga besar sangat berarti bagi langkah awal rumah tangga kami.

*Mohon maaf perihal undangan hanya di bagikan melalui pesan ini.*

Terima kasih banyak atas perhatian dan doanya.

_Wassalamualaikum Warahmatullahi Wabarakatuh_

Salam Hormat
Akram & Anni`,

  alumni: `_Assalamualaikum Warahmatullahi Wabarakatuh_

Halo teman-teman dan sahabat *[NAMA_TAMU]*!

Dengan penuh kebahagiaan, kami ingin berbagi kabar gembira dan mengundang rekan-rekan semua untuk hadir meramaikan serta memberikan doa restu pada acara pernikahan kami.

*Berikut link undangan kami*, untuk info lengkap jadwal & lokasi acara bisa kunjungi :

[LINK_UNDANGAN]

*Harap dibuka dengan chrome*

Ditunggu kehadiran dan doa terbaik dari teman-teman semua ya!

*Mohon maaf perihal undangan hanya di bagikan melalui pesan ini.*

Terima kasih banyak atas perhatiannya.

_Wassalamualaikum Warahmatullahi Wabarakatuh_

Salam Hormat
Akram & Anni`,
};

export function buildGuestInvitationUrl(name: string): string {
  const cleaned = name.trim();
  return `${INVITATION_BASE_URL}/?to=${encodeURIComponent(cleaned)}`;
}

export function normalizeIndonesianPhone(raw: string): string {
  const digits = raw.replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('0062')) {
    return `62${digits.slice(4).replace(/^0+/, '')}`;
  }
  if (digits.startsWith('620')) {
    return `62${digits.slice(3)}`;
  }
  if (digits.startsWith('08')) {
    return `628${digits.slice(2)}`;
  }
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8') && digits.length >= 9) {
    return `62${digits}`;
  }
  return digits;
}

export function renderGuestMessage(
  template: string,
  guestName: string,
  invitationLink: string
): string {
  const safeName = guestName.trim();
  return template
    .split('[NAMA_TAMU]')
    .join(safeName)
    .split('[LINK_UNDANGAN]')
    .join(invitationLink);
}

export function buildGuestWhatsAppUrl(
  guest: Pick<GuestEntry, 'category' | 'phone'>,
  renderedMessage: string
): string {
  const encodedText = encodeURIComponent(renderedMessage);
  const normalized = normalizeIndonesianPhone(guest.phone || '');
  if (guest.category === 'personal' && normalized.length >= 8) {
    return `https://wa.me/${normalized}?text=${encodedText}`;
  }
  return `https://wa.me/?text=${encodedText}`;
}

const INDONESIAN_DIGIT_WORDS: Record<string, string> = {
  nol: '0',
  kosong: '0',
  satu: '1',
  dua: '2',
  tiga: '3',
  empat: '4',
  lima: '5',
  enam: '6',
  tujuh: '7',
  delapan: '8',
  sembilan: '9',
};

function convertSpokenTailToDigits(rawTail: string): string {
  const tokens = rawTail
    .toLowerCase()
    .replace(/[.,;:/\-()+]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  let collected = '';
  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      collected += token;
    } else if (token in INDONESIAN_DIGIT_WORDS) {
      collected += INDONESIAN_DIGIT_WORDS[token];
    }
  }
  return collected;
}

function formatSpokenName(rawName: string): string {
  const cleaned = rawName
    .replace(/\b(nama|tamu|undangan|untuk|kepada|ibu|bapak)\b[:\s-]*/gi, (_match, word) => {
      // Pertahankan sapaan seperti Bapak/Ibu di awal nama jika diikuti nama orang
      if (/^(ibu|bapak)$/i.test(word)) return `${word} `;
      return ' ';
    })
    .replace(/[,.;:]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';
  return cleaned
    .split(' ')
    .map((part) => {
      if (part.length <= 1) return part.toUpperCase();
      // Hormati kata singkatan/huruf besar yang memang diucapkan
      if (/^[A-Z0-9]{2,4}\.?$/.test(part)) return part;
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(' ');
}

/**
 * Memisahkan hasil suara menjadi Nama Tamu dan Nomor WhatsApp (jika disebutkan).
 * Contoh:
 * - "Budi Santoso nomor 081234567890" -> { name: "Budi Santoso", phone: "6281234567890" }
 * - "Kewa The Gang" -> { name: "Kewa The Gang", phone: "" }
 */
export function parseVoiceGuestTranscript(transcript: string): {
  name: string;
  phone: string;
} {
  const normalizedSpaces = transcript.replace(/\s+/g, ' ').trim();
  if (!normalizedSpaces) {
    return { name: '', phone: '' };
  }

  // 1. Cek jika ada kata pemisah nomor telepon ("nomor", "nomer", "no", "wa", "whatsapp", "hp", "telepon", "telp")
  const keywordMatch = normalizedSpaces.match(
    /^(.*?)\s+\b(?:nomor(?:\s+(?:wa|whatsapp|hp|telepon|telp))?|nomer(?:\s+(?:wa|whatsapp|hp|telepon|telp))?|no\.?(?:\s+(?:wa|whatsapp|hp|telepon|telp))?|whatsapp|wa|hp|telepon|telp)\b[:\s-]*(.+)$/i
  );

  if (keywordMatch) {
    const rawNamePart = keywordMatch[1].trim();
    const rawNumberPart = keywordMatch[2].trim();
    const extractedDigits = convertSpokenTailToDigits(rawNumberPart);
    if (extractedDigits.length >= 6) {
      return {
        name: formatSpokenName(rawNamePart),
        phone: normalizeIndonesianPhone(extractedDigits),
      };
    }
  }

  // 2. Jika tidak pakai kata "nomor", cek apakah ada deretan angka telepon di belakang kalimat
  const trailingPhoneMatch = normalizedSpaces.match(
    /^(.*?)\s+((?:\+?62|0)\s*[\d\s-]{7,})$/
  );
  if (trailingPhoneMatch) {
    const rawNamePart = trailingPhoneMatch[1].trim();
    const digits = trailingPhoneMatch[2].replace(/\D+/g, '');
    if (digits.length >= 8) {
      return {
        name: formatSpokenName(rawNamePart),
        phone: normalizeIndonesianPhone(digits),
      };
    }
  }

  // 3. Cek jika bagian akhir memakai kata angka Bahasa Indonesia minimal 8 digit (misal "nol delapan satu dua...")
  const spokenNumberStart = normalizedSpaces.match(
    /^(.*?)\s+((?:(?:nol|kosong|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|\d+)\s*){8,})$/i
  );
  if (spokenNumberStart) {
    const rawNamePart = spokenNumberStart[1].trim();
    const digits = convertSpokenTailToDigits(spokenNumberStart[2]);
    if (digits.length >= 8) {
      return {
        name: formatSpokenName(rawNamePart),
        phone: normalizeIndonesianPhone(digits),
      };
    }
  }

  // 4. Default: seluruh ucapan adalah Nama Tamu
  return {
    name: formatSpokenName(normalizedSpaces),
    phone: '',
  };
}

export function getGuestCategoryMeta(category: GuestCategory) {
  return (
    GUEST_CATEGORY_OPTIONS.find((item) => item.id === category) ??
    GUEST_CATEGORY_OPTIONS[0]
  );
}
