// Admin sign-in through Firebase Authentication.
//
// The admin "PIN" is the password of one Firebase Authentication user. The PIN is
// no longer written anywhere in the website code: Firebase checks it on its own
// servers, and the database rules (firestore.rules) only
// let this one signed-in account change the invitation.
//
// This file is only imported by the admin dashboard, so guests never download it.
import { getApp } from 'firebase/app';
import {
  browserSessionPersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import { db } from './firebase';

/**
 * Login name of the single admin account. It does not need to be a real mailbox:
 * example.com is a reserved domain that never receives email.
 * Must match the email in firestore.rules and api/_lib/adminToken.ts.
 */
export const ADMIN_EMAIL = 'admin-akram-anni@example.com';

export const ADMIN_PIN_MIN_LENGTH = 6;
export const ADMIN_PIN_MAX_LENGTH = 12;

let authInstance: Auth | null = null;

function getAdminAuth(): Auth {
  if (!authInstance) {
    // `db` is imported so the Firebase app is guaranteed to be initialised first.
    void db;
    // Session persistence: closing the browser tab logs the admin out, like the old PIN.
    authInstance = initializeAuth(getApp(), { persistence: browserSessionPersistence });
  }
  return authInstance;
}

export function isAdminUser(user: User | null): boolean {
  return Boolean(user && user.email?.toLowerCase() === ADMIN_EMAIL);
}

/** Calls back with true/false whenever the admin logs in or out. */
export function watchAdminSession(onChange: (isAdmin: boolean) => void): () => void {
  return onAuthStateChanged(getAdminAuth(), (user) => onChange(isAdminUser(user)));
}

export async function signInAdminWithPin(pin: string): Promise<void> {
  const credential = await signInWithEmailAndPassword(getAdminAuth(), ADMIN_EMAIL, pin);
  if (!isAdminUser(credential.user)) {
    await signOut(getAdminAuth());
    throw Object.assign(new Error('Not the admin account'), { code: 'auth/invalid-credential' });
  }
}

export async function signOutAdmin(): Promise<void> {
  await signOut(getAdminAuth());
}

/** Proof of login sent to our own /api functions (AI scan & voice). */
export async function getAdminIdToken(): Promise<string | null> {
  const user = getAdminAuth().currentUser;
  return user ? user.getIdToken() : null;
}

/** Turns a Firebase login error into a short message in plain Indonesian. */
export function describeAdminSignInError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/invalid-login-credentials' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-email'
  ) {
    return 'PIN tidak sesuai. Silakan coba kembali.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Terlalu banyak percobaan PIN. Demi keamanan, tunggu beberapa menit lalu coba lagi.';
  }
  if (code === 'auth/user-disabled') {
    return 'Akun admin sedang dinonaktifkan di Firebase.';
  }
  if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
    return 'Login admin belum diaktifkan di Firebase. Ikuti langkah "Mengamankan Admin" di README.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Tidak ada koneksi internet. Periksa jaringan lalu coba lagi.';
  }
  return 'Gagal masuk. Periksa internet lalu coba lagi.';
}
