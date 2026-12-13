/**
 * Hanya sidik PIN yang disimpan, karena kode situs ini bisa dibaca siapa saja.
 * PIN 6 angka tetap bisa ditebak dengan mencoba semuanya, jadi pengaman data yang
 * sebenarnya adalah aturan keamanan Firestore.
 */
const PIN_SALT = 'undangan-akram-anni';
const PIN_ITERATIONS = 600_000;
const PIN_FINGERPRINTS = new Set([
  '33f7d181c1a1586bd41ae99243b7dd8e433a761ae04abe212c0147503664262b',
  'c68073687687a1ecb1ab43e535125f574d28bdd07157e5561ff9ff9fd56ab21b',
]);

export async function isValidAdminPin(pin: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(pin), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: encoder.encode(PIN_SALT),
      iterations: PIN_ITERATIONS,
    },
    key,
    256
  );
  const fingerprint = Array.from(new Uint8Array(bits), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');
  return PIN_FINGERPRINTS.has(fingerprint);
}
