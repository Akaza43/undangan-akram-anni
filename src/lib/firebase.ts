import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getFirestore, setLogLevel } from 'firebase/firestore/lite';

// Tangani kegagalan jaringan/abort lewat try-catch aplikasi tanpa memunculkan spam console.error internal SDK
setLogLevel('silent');

const firebaseConfig = {
  apiKey: 'AIzaSyBfQay5MEkLwOLrO01-9QfXU3MnH3sPVE0',
  authDomain: 'undangan-pernikahan-2.firebaseapp.com',
  projectId: 'undangan-pernikahan-2',
  storageBucket: 'undangan-pernikahan-2.firebasestorage.app',
  messagingSenderId: '937951747819',
  appId: '1:937951747819:web:9d4045fef205cf671728ae',
  measurementId: 'G-C3LP8X25TN',
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app);

export function isBrowserOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

export async function withFirestoreRetry<T>(
  operation: () => Promise<T>,
  retries = 1,
  delayMs = 1200
): Promise<T> {
  if (!isBrowserOnline()) {
    throw new Error('offline');
  }
  try {
    return await operation();
  } catch (err) {
    if (retries > 0 && isBrowserOnline()) {
      await new Promise((resolve) => window.setTimeout(resolve, delayMs));
      return withFirestoreRetry(operation, retries - 1, delayMs * 1.5);
    }
    throw err;
  }
}

// Pengaman Analytics agar tidak error di browser HP / iOS Safari / adblocker
if (typeof window !== 'undefined') {
  try {
    isSupported()
      .then((supported) => {
        if (supported) {
          getAnalytics(app);
        }
      })
      .catch(() => {
        // Abaikan dengan aman jika Analytics diblokir di perangkat
      });
  } catch {
    // Abaikan dengan aman
  }
}
