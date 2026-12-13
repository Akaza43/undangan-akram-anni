import { normalizePhoneServer } from '../_lib/phone.js';

/**
 * Kirim pesan otomatis melalui WA Gateway (Fonnte).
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

    const token =
      typeof body.token === 'string' && body.token.trim()
        ? body.token.trim()
        : '';
    const rawTarget = typeof body.target === 'string' ? body.target : '';
    const target = normalizePhoneServer(rawTarget);
    const message =
      typeof body.message === 'string' ? body.message.trim() : '';

    if (!token) {
      res.status(400).json({ error: 'Token WA Gateway belum diisi.' });
      return;
    }
    if (!target) {
      res.status(400).json({ error: 'Nomor WhatsApp tujuan tidak valid.' });
      return;
    }
    if (!message || message.length > 5000) {
      res.status(400).json({ error: 'Isi pesan tidak valid atau terlalu panjang.' });
      return;
    }

    // Alamat gateway Fonnte tetap (tidak menerima URL sembarang dari klien)
    const gatewayResponse = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: {
        Authorization: token,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        target,
        message,
        countryCode: '62',
      }),
      signal: AbortSignal.timeout(12000),
    });

    const gatewayJson = await gatewayResponse.json().catch(() => ({}));

    if (!gatewayResponse.ok || gatewayJson.status === false) {
      res.status(400).json({
        ok: false,
        error:
          gatewayJson.reason ||
          gatewayJson.detail ||
          'Pengiriman via WA Gateway gagal. Periksa Token Fonnte dan status perangkat WhatsApp Anda.',
      });
      return;
    }

    res.json({
      ok: true,
      detail: gatewayJson.detail || 'Terkirim via WA Gateway',
    });
  } catch {
    res.status(502).json({
      ok: false,
      error: 'Gagal terhubung ke layanan WA Gateway. Coba lagi nanti atau kirim lewat aplikasi WhatsApp.',
    });
  }
}
