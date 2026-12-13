/**
 * Normalisasi nomor WhatsApp Indonesia ke format 62xxxxxxxxxx.
 * @param {string} raw
 * @returns {string}
 */
export function normalizePhoneServer(raw) {
  const digits = raw.replace(/\D+/g, '');
  if (digits.length < 7) return '';
  if (digits.startsWith('0062')) return `62${digits.slice(4).replace(/^0+/, '')}`;
  if (digits.startsWith('620')) return `62${digits.slice(3)}`;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8') && digits.length >= 9) return `62${digits}`;
  return digits;
}
