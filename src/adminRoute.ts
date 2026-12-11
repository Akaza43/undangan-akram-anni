// Recognises the secret admin address without writing that address in the code.
//
// The website code is public (anyone can read it on GitHub or in the browser), so
// only a fingerprint of the secret path is stored here. The real address is kept
// by the couple, not in this repository. The old /admin address no longer opens the
// admin page. The admin page still requires the PIN (Firebase login).
//
// To change the secret address: pick a new path, compute its fingerprint with
// adminPathFingerprint('/new-path') in the browser console of the dev server,
// and replace ADMIN_PATH_FINGERPRINT below.

const FINGERPRINT_SEED = 20271904;
const ADMIN_PATH_FINGERPRINT = 'aenp909c88';

/** Normalises a path: lower case, no trailing slash. */
function normalizePath(pathname: string): string {
  return pathname.replace(/\/+$/, '').toLowerCase() || '/';
}

/** Small one-way fingerprint (cyrb53). Enough to hide a long random path. */
export function adminPathFingerprint(pathname: string): string {
  const text = normalizePath(pathname);
  let h1 = 0xdeadbeef ^ FINGERPRINT_SEED;
  let h2 = 0x41c6ce57 ^ FINGERPRINT_SEED;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export function isSecretAdminPath(pathname: string): boolean {
  return adminPathFingerprint(pathname) === ADMIN_PATH_FINGERPRINT;
}

/** Keeps the admin page out of Google and stops the address leaking to other sites. */
export function hideAdminPageFromSearchEngines(): () => void {
  const added: HTMLMetaElement[] = [];
  const addMeta = (name: string, content: string) => {
    const meta = document.createElement('meta');
    meta.name = name;
    meta.content = content;
    document.head.appendChild(meta);
    added.push(meta);
  };
  addMeta('robots', 'noindex, nofollow, noarchive');
  addMeta('referrer', 'no-referrer');
  const previousTitle = document.title;
  document.title = 'Pengelola Undangan';
  return () => {
    added.forEach((meta) => meta.remove());
    document.title = previousTitle;
  };
}
