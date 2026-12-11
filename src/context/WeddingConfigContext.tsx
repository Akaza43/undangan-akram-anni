import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  WEDDING_DATA,
  applyMediaDocToWeddingData,
  mergeWeddingData,
  type WeddingData,
} from '../data/weddingData';
import { applyLuxuryThemeToDocument } from '../utils/luxuryThemeEngine';

// The database library is large (~250 KB compressed). It is downloaded in the background,
// starting right away, while the cover page is already visible — instead of blocking the
// first paint on slow mobile connections.
export const loadFirebase = () => import('../firebase');
const firebaseModulePromise = typeof window !== 'undefined' ? loadFirebase() : null;

interface WeddingConfigContextValue {
  config: WeddingData;
  isLoading: boolean;
  isSynced: boolean;
  syncError: string | null;
  applyLocalOverride: (
    textDoc?: Record<string, unknown> | null,
    mediaDoc?: Record<string, unknown> | null
  ) => void;
}

const WeddingConfigContext = createContext<WeddingConfigContextValue>({
  config: WEDDING_DATA,
  isLoading: false,
  isSynced: false,
  syncError: null,
  applyLocalOverride: () => {},
});

export const SETTINGS_CACHE_KEY = 'saoraja_wedding_settings_cache_v1';
export const MEDIA_CACHE_KEY = 'saoraja_wedding_media_cache_v1';

export function persistWeddingCacheLocally(
  textDoc?: Record<string, unknown> | null,
  mediaDoc?: Record<string, unknown> | null
): void {
  if (typeof window === 'undefined') return;
  if (textDoc) {
    try {
      window.localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(textDoc));
    } catch {
      // Ignore localStorage quota errors
    }
  }
  if (mediaDoc) {
    try {
      window.localStorage.setItem(MEDIA_CACHE_KEY, JSON.stringify(mediaDoc));
    } catch {
      // Ignore localStorage quota errors
    }
  }
}

function readCachedSettings(): {
  initialConfig: WeddingData;
  cachedText: Record<string, unknown> | null;
  cachedMedia: Record<string, unknown> | null;
} {
  if (typeof window === 'undefined') {
    return { initialConfig: WEDDING_DATA, cachedText: null, cachedMedia: null };
  }
  try {
    const rawText = window.localStorage.getItem(SETTINGS_CACHE_KEY);
    const rawMedia = window.localStorage.getItem(MEDIA_CACHE_KEY);
    const parsedText = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
    const parsedMedia = rawMedia ? (JSON.parse(rawMedia) as Record<string, unknown>) : null;
    const base = mergeWeddingData(parsedText);
    const combined = applyMediaDocToWeddingData(base, parsedMedia);
    return {
      initialConfig: combined,
      cachedText: parsedText,
      cachedMedia: parsedMedia,
    };
  } catch {
    return { initialConfig: WEDDING_DATA, cachedText: null, cachedMedia: null };
  }
}

export function WeddingConfigProvider({ children }: { children: React.ReactNode }) {
  // Read the local cache once (not on every render).
  const [initialCache] = useState(readCachedSettings);
  const [config, setConfig] = useState<WeddingData>(initialCache.initialConfig);
  const [isLoading, setIsLoading] = useState(true);
  const [isSynced, setIsSynced] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const textDocRef = useRef<Record<string, unknown> | null>(initialCache.cachedText);
  const mediaDocRef = useRef<Record<string, unknown> | null>(initialCache.cachedMedia);

  const recomputeConfig = useCallback(() => {
    const mergedText = mergeWeddingData(textDocRef.current);
    const mergedAll = applyMediaDocToWeddingData(mergedText, mediaDocRef.current);
    setConfig(mergedAll);
  }, []);

  const applyLocalOverride = useCallback(
    (
      textDoc?: Record<string, unknown> | null,
      mediaDoc?: Record<string, unknown> | null
    ) => {
      if (textDoc) {
        textDocRef.current = { ...(textDocRef.current || {}), ...textDoc };
      }
      if (mediaDoc) {
        mediaDocRef.current = { ...(mediaDocRef.current || {}), ...mediaDoc };
      }
      persistWeddingCacheLocally(textDocRef.current, mediaDocRef.current);
      recomputeConfig();
    },
    [recomputeConfig]
  );

  useEffect(() => {
    let cancelled = false;
    const unsubscribers: Array<() => void> = [];

    (firebaseModulePromise ?? loadFirebase())
      .then(({ subscribeWeddingSettings, subscribeWeddingMedia }) => {
        if (cancelled) return;

        unsubscribers.push(
          subscribeWeddingSettings(
            (remoteText) => {
              if (remoteText) {
                textDocRef.current = remoteText;
                persistWeddingCacheLocally(remoteText, null);
              }
              recomputeConfig();
              setIsLoading(false);
              setIsSynced(true);
              setSyncError(null);
            },
            (err) => {
              console.error('Firestore pengaturan_undangan/akram_anni listener error:', err);
              setIsLoading(false);
              setSyncError(err.message);
            }
          )
        );

        unsubscribers.push(
          subscribeWeddingMedia(
            (remoteMedia) => {
              if (remoteMedia) {
                mediaDocRef.current = remoteMedia;
                persistWeddingCacheLocally(null, remoteMedia);
              }
              recomputeConfig();
            },
            (err) => {
              console.warn('Firestore pengaturan_undangan/akram_anni_media listener warning:', err);
            }
          )
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error('Gagal memuat modul database:', err);
        setIsLoading(false);
        setSyncError(err instanceof Error ? err.message : String(err));
      });

    return () => {
      cancelled = true;
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [recomputeConfig]);

  // Apply Global Luxury Gradient Theme CSS Custom Properties onto :root in real time
  useEffect(() => {
    applyLuxuryThemeToDocument(config.themeConfig);
  }, [config.themeConfig]);

  // Dynamically keep browser tab <title> synced with coupleShort from Firestore
  useEffect(() => {
    if (typeof document !== 'undefined' && config.coupleShort) {
      document.title = `Undangan Pernikahan ${config.coupleShort}`;
    }
  }, [config.coupleShort]);

  return (
    <WeddingConfigContext.Provider
      value={{ config, isLoading, isSynced, syncError, applyLocalOverride }}
    >
      {children}
    </WeddingConfigContext.Provider>
  );
}

export function useWeddingConfig(): WeddingConfigContextValue {
  return useContext(WeddingConfigContext);
}
