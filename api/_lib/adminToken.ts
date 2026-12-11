// Checks that a request to the admin-only endpoints (AI, photo/video upload) comes from the logged-in admin.
// The admin page sends its Firebase login token as "Authorization: Bearer <token>";
// it is verified here against Google's public keys, so nobody else can use up the
// Gemini quota.
import { createRemoteJWKSet, jwtVerify } from 'jose';

const FIREBASE_PROJECT_ID = 'undangan-pernikahan-9b626';
// Must match ADMIN_EMAIL in src/adminAuth.ts and the email in firestore.rules.
const ADMIN_EMAIL = 'admin-akram-anni@example.com';

const firebaseSigningKeys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

export type AdminCheckResult = { ok: true } | { ok: false; status: number; body: { error: string } };

export async function verifyAdminRequest(authorizationHeader: string | null | undefined): Promise<AdminCheckResult> {
  const match = /^Bearer\s+(.+)$/i.exec(authorizationHeader || '');
  if (!match) {
    return {
      ok: false,
      status: 401,
      body: { error: 'Fitur ini hanya untuk admin. Silakan masuk ke halaman admin dengan PIN terlebih dahulu.' },
    };
  }

  try {
    const { payload } = await jwtVerify(match[1], firebaseSigningKeys, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
    });
    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    if (email !== ADMIN_EMAIL) {
      return { ok: false, status: 403, body: { error: 'Akun ini tidak memiliki izin admin.' } };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      status: 401,
      body: { error: 'Sesi admin sudah berakhir. Muat ulang halaman admin lalu masuk lagi dengan PIN.' },
    };
  }
}
