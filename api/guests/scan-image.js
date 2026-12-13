import { GoogleGenAI, Type } from '@google/genai';
import { normalizePhoneServer } from '../_lib/phone.js';

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({ apiKey });
}

/**
 * Scan foto buku / catatan daftar nama tamu via Gemini Vision API.
 * Dipakai bersama oleh Vercel Function dan server lokal (server.ts).
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Metode tidak didukung.' });
    return;
  }

  try {
    const body = req.body ?? {};
    if (typeof body.imageBase64 !== 'string' || !body.imageBase64.trim()) {
      res.status(400).json({ error: 'Foto daftar nama belum dipilih.' });
      return;
    }

    const rawInput = body.imageBase64.trim();
    let cleanBase64 = rawInput;
    let detectedMime =
      typeof body.mimeType === 'string' && body.mimeType.startsWith('image/')
        ? body.mimeType
        : 'image/jpeg';

    const dataUrlMatch = rawInput.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (dataUrlMatch) {
      detectedMime = dataUrlMatch[1];
      cleanBase64 = dataUrlMatch[2];
    }

    if (cleanBase64.length > 10_000_000) {
      res.status(413).json({
        error: 'Ukuran foto terlalu besar. Coba pilih atau kompres foto di bawah 7 MB.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({
        error:
          'Kunci layanan pembaca foto AI belum aktif. Pastikan GEMINI_API_KEY sudah diatur pada Environment Variables (Vercel).',
      });
      return;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: detectedMime,
              data: cleanBase64,
            },
          },
          {
            text:
              'Bacalah seluruh baris daftar nama tamu undangan yang terlihat pada foto ini (bisa berupa catatan tulisan tangan di buku, daftar ketikan kertas, tabel, atau screenshot chat/daftar HP).\n' +
              'Aturan wajib:\n' +
              '1. Ekstrak SEMUA nama tamu/grup yang ada pada gambar secara lengkap dari atas sampai bawah (jangan disingkat dan jangan ada baris yang dilewati).\n' +
              '2. Hapus nomor urut di depan nama (misal "1.", "2)", "-", "•") dan abaikan baris judul header seperti "No", "Nama", "Daftar Tamu", "No HP/WA".\n' +
              '3. Pertahankan gelar/sapaan bila tertulis sebagai bagian nama (misal "Bapak H. Ahmad", "Ibu Hj. Hasnah", "Keluarga Besar ...").\n' +
              '4. Jika ada nomor HP / WhatsApp pada baris yang sama, tulis di kolom whatsapp; jika tidak ada nomor sama sekali, wajib isi whatsapp dengan string kosong "".',
          },
        ],
      },
      config: {
        systemInstruction:
          'Anda adalah asisten pencatat daftar tamu undangan pernikahan Indonesia yang sangat teliti dalam membaca tulisan tangan dan daftar cetak.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            guests: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  nama: {
                    type: Type.STRING,
                    description: 'Nama lengkap tamu atau nama grup tanpa nomor urut',
                  },
                  whatsapp: {
                    type: Type.STRING,
                    description: 'Nomor WhatsApp tamu jika ada, atau string kosong ""',
                  },
                },
                required: ['nama', 'whatsapp'],
              },
            },
          },
          required: ['guests'],
        },
      },
    });

    const jsonText = (response.text ?? '').trim();
    if (!jsonText) {
      res.status(502).json({
        error: 'Foto tidak menghasilkan daftar nama. Coba foto ulang di tempat yang lebih terang.',
      });
      return;
    }

    let parsed = null;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      const match = jsonText.match(/\{[\s\S]*\}/);
      if (match) {
        parsed = JSON.parse(match[0]);
      }
    }

    const rawRows = Array.isArray(parsed?.guests) ? parsed.guests : [];
    const seen = new Set();
    const cleanedRows = [];

    for (const row of rawRows) {
      const nama = typeof row?.nama === 'string' ? row.nama.replace(/\s+/g, ' ').trim() : '';
      if (!nama) continue;
      const whatsapp =
        typeof row?.whatsapp === 'string' ? normalizePhoneServer(row.whatsapp) : '';
      const dedupKey = `${nama.toLowerCase()}|${whatsapp}`;
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);
      cleanedRows.push({ nama, whatsapp });
    }

    res.json({ guests: cleanedRows });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(msg)) {
      res.status(403).json({
        error:
          'Kunci layanan pembaca foto AI tidak valid atau ditolak. Periksa pengaturan di Environment Variables (Vercel).',
      });
      return;
    }
    if (/429|RESOURCE_EXHAUSTED/i.test(msg)) {
      res.status(429).json({
        error: 'Batas pemakaian sementara tercapai. Tunggu beberapa saat lalu coba scan ulang.',
      });
      return;
    }
    res.status(500).json({
      error: 'Gagal membaca daftar nama dari foto. Pastikan tulisan pada foto terlihat jelas.',
    });
  }
}
