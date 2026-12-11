/**
 * Shared Gemini helpers for the admin "read handwritten guest list" and
 * "speak 1 guest name" features.
 *
 * Used by BOTH:
 *  - the Vercel serverless functions in /api (production on Vercel), and
 *  - server.ts (local development with `npm run dev`).
 *
 * The secret GEMINI_API_KEY only lives on the server, never in the browser.
 * Without a key the features answer politely that they are not active and the
 * admin can still paste or type the guest list manually.
 */
import { GoogleGenAI, Type } from '@google/genai';

export const GEMINI_MODEL = 'gemini-2.5-flash';

export interface AiResult {
  status: number;
  body: Record<string, unknown>;
}

export function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

export function getAiStatus(): AiResult {
  return {
    status: 200,
    body: { configured: Boolean(createGeminiClient()), model: GEMINI_MODEL },
  };
}

export async function scanGuestPhoto(payload: unknown): Promise<AiResult> {
  try {
    const { imageBase64, mimeType } = (payload || {}) as {
      imageBase64?: string;
      mimeType?: string;
    };

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return {
        status: 400,
        body: { error: 'Foto catatan belum diterima. Silakan pilih atau ambil foto ulang.' },
      };
    }

    const ai = createGeminiClient();
    if (!ai) {
      return {
        status: 503,
        body: {
          error:
            'Layanan pembaca foto otomatis belum aktif di server saat ini. Anda tetap bisa menggunakan tombol "Tempel Daftar dari Catatan / WA" atau ketik manual.',
        },
      };
    }

    const safeMime =
      typeof mimeType === 'string' && mimeType.startsWith('image/') ? mimeType : 'image/jpeg';

    const promptText = [
      'Anda adalah asisten pembaca catatan tulisan tangan daftar tamu pernikahan Indonesia.',
      'Tugas Anda: baca setiap baris di foto kertas/catatan ini dan pasangkan 1-ke-1 antara NAMA TAMU dan NOMOR WHATSAPP yang berada pada baris yang sama.',
      'Aturan ketat:',
      '1. Jangan pernah menggeser baris! Jika satu baris hanya berisi nama tanpa nomor HP, isi phone dengan string kosong "".',
      '2. Hapus nomor urut di depan nama (misal "1.", "2)", "-") tetapi pertahankan gelar/sapaan (misal "Bapak", "Ibu", "H.", "Hj.", "& Pasangan", "dr.", "S.T.").',
      '3. Baca angka nomor HP dengan sangat teliti (hati-hati membedakan angka 1 vs 7, 0 vs 6, 3 vs 8, 5 vs 6). Ambil hanya digit angka dan tanda + jika ada.',
      '4. Abaikan judul halaman, coretan yang dicoret penuh, atau catatan di luar daftar tamu.',
      '5. Kembalikan hasil murni sesuai skema JSON array.',
    ].join('\n');

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: {
        parts: [{ inlineData: { mimeType: safeMime, data: imageBase64 } }, { text: promptText }],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: {
                type: Type.STRING,
                description: 'Nama lengkap tamu atau pasangan pada baris tersebut.',
              },
              phone: {
                type: Type.STRING,
                description:
                  'Nomor HP/WhatsApp yang berada di baris yang sama dengan nama tersebut (string kosong jika tidak ada nomor).',
              },
            },
            required: ['name', 'phone'],
          },
        },
      },
    });

    let parsed: unknown = [];
    try {
      parsed = JSON.parse((response.text ?? '[]').trim());
    } catch {
      parsed = [];
    }

    const rows = Array.isArray(parsed)
      ? parsed
          .map((item) => {
            const obj = (item || {}) as Record<string, unknown>;
            return {
              name: typeof obj.name === 'string' ? obj.name.trim() : '',
              phone: typeof obj.phone === 'string' ? obj.phone.trim() : '',
            };
          })
          .filter((row) => row.name.length > 0 || row.phone.length > 0)
      : [];

    if (rows.length === 0) {
      return {
        status: 422,
        body: {
          error:
            'Tulisan pada foto belum terbaca jelas. Coba foto ulang di tempat terang dengan kamera tegak lurus di atas kertas.',
        },
      };
    }

    return { status: 200, body: { rows } };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('scan-guest-photo error:', msg);
    if (msg.includes('API_KEY') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
      return {
        status: 503,
        body: {
          error:
            'Kunci layanan pembaca foto sedang tidak aktif. Silakan gunakan tombol "Tempel Daftar" atau ketik manual.',
        },
      };
    }
    return {
      status: 500,
      body: {
        error:
          'Gagal membaca foto catatan saat ini. Periksa koneksi internet Anda lalu coba foto ulang lebih dekat dan terang.',
      },
    };
  }
}

export async function transcribeGuestAudio(payload: unknown): Promise<AiResult> {
  try {
    const { audioBase64, mimeType } = (payload || {}) as {
      audioBase64?: string;
      mimeType?: string;
    };

    if (!audioBase64 || typeof audioBase64 !== 'string') {
      return {
        status: 400,
        body: { error: 'Rekaman suara kosong. Silakan tekan tombol mikrofon dan ulangi perlahan.' },
      };
    }

    const ai = createGeminiClient();
    if (!ai) {
      return {
        status: 503,
        body: {
          error:
            'Layanan transkripsi suara belum aktif. Buka halaman ini di Google Chrome untuk memakai mikrofon langsung.',
        },
      };
    }

    const safeMime =
      typeof mimeType === 'string' && mimeType.startsWith('audio/') ? mimeType : 'audio/webm';

    const promptText = [
      'Dengarkan rekaman suara berbahasa Indonesia ini. Pembicara sedang menyebutkan SATU nama tamu undangan pernikahan dan nomor WhatsApp-nya.',
      'Ubah semua angka yang diucapkan dalam bahasa Indonesia (nol/kosong, satu, dua, tiga, empat, lima, enam, tujuh, delapan, sembilan) menjadi digit angka 0-9.',
      'Kembalikan JSON dengan transcript (kalimat yang didengar), name (nama tamu saja), dan phone (digit nomor HP saja).',
    ].join('\n');

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: {
        parts: [{ inlineData: { mimeType: safeMime, data: audioBase64 } }, { text: promptText }],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            transcript: { type: Type.STRING },
            name: { type: Type.STRING },
            phone: { type: Type.STRING },
          },
          required: ['transcript', 'name', 'phone'],
        },
      },
    });

    let parsed: { transcript?: string; name?: string; phone?: string } = {};
    try {
      parsed = JSON.parse((response.text ?? '{}').trim());
    } catch {
      parsed = {};
    }

    return {
      status: 200,
      body: {
        transcript: parsed.transcript?.trim() || '',
        name: parsed.name?.trim() || '',
        phone: parsed.phone?.trim() || '',
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('transcribe-guest-audio error:', msg);
    return {
      status: 500,
      body: {
        error:
          'Suara belum dapat dikenali saat ini. Coba ulangi di tempat yang lebih tenang atau ketik langsung di bawah.',
      },
    };
  }
}
