import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore/lite';
import {
  DEFAULT_WEDDING_SETTINGS,
  upgradeLegacyAssetPaths,
  WeddingSettings,
} from '../data/weddingData';
import { db, isBrowserOnline, withFirestoreRetry } from '../lib/firebase';
import {
  externalizeSettingsMedia,
  hasMissingMedia,
  isFirestoreMediaRef,
  resolveSettingsMedia,
} from '../lib/firestoreMedia';
import {
  applyWeddingThemeToDocument,
  resolveWeddingTheme,
} from '../lib/themes';

const SETTINGS_CACHE_KEY = 'akram_anni_wedding_settings_v4';
const SETTINGS_CHANNEL_NAME = 'akram_anni_settings_sync';

function normalizeLegacyDate(val: string | undefined, fallback: string): string {
  if (!val) return fallback;
  if (/23\s+januari\s+2027/i.test(val) || val.startsWith('2027-01-23')) {
    return fallback;
  }
  return val;
}

function normalizeLegacyName(
  val: string | undefined,
  legacyPattern: RegExp,
  fallback: string
): string {
  if (!val || legacyPattern.test(val.trim())) {
    return fallback;
  }
  return val;
}

const LEGACY_EVENT_ADDRESS_REGEX =
  /^(Jl\.\s*Masjid Raya No\.\s*57,\s*Bontoala,\s*Kota Makassar|Jl\.\s*Jenderal Sudirman No\.\s*14,\s*Sawerigading,\s*Kota Makassar)$/i;

const LEGACY_EVENT_MAP_URL_REGEX =
  /^https?:\/\/maps\.google\.com\/\?q=(Masjid\+Al-Markaz\+Al-Islami\+Makassar|Balai\+Manunggal\+Makassar)$/i;

function nonEmptyMedia(val: string | undefined, fallback: string): string {
  return typeof val === 'string' && val.trim().length > 0 ? val : fallback;
}

const LEGACY_CINEMATIC_SLIDE_KEYS: Record<
  string,
  keyof WeddingSettings['cinematic']['photos']
> = {
  'smooth-1-opening': 'couplePortrait',
  'smooth-2-monochrome': 'galleryWideCoastal',
  'smooth-3-twilight': 'loveStoryTwilight',
  'smooth-4-rings': 'galleryHandsRings',
  'montage-1-akram': 'akramPortrait',
  'montage-2-anni': 'anniPortrait',
  'montage-3-silhouette': 'rsvpSilhouette',
  'montage-4-mono-coastal': 'galleryWideCoastal',
  'montage-5-ceremony': 'liveCeremony',
  'montage-6-rings': 'galleryHandsRings',
  'landing-best-couple': 'gallerySeated',
};

function mergeSettings(
  base: WeddingSettings,
  rawRemote: Partial<WeddingSettings>
): WeddingSettings {
  const remote = upgradeLegacyAssetPaths(rawRemote);
  const isAdminManaged = Boolean(remote.updatedByAdminAt);

  const mergedEvents =
    Array.isArray(remote.events) && remote.events.length > 0
      ? remote.events.map((evt, idx) => {
          const fallbackAddress =
            base.events[idx]?.address ??
            'Kabba, Kec. Minasatene, Kabupaten Pangkajene dan Kepulauan, Sulawesi Selatan 90613';
          const fallbackMapUrl =
            base.events[idx]?.mapUrl ??
            'https://www.google.com/maps/search/?api=1&query=4HHR%2BGVF%2C+Kabba%2C+Kec.+Minasatene%2C+Kabupaten+Pangkajene+Dan+Kepulauan%2C+Sulawesi+Selatan+90613';

          const rawAddress = evt.address?.trim() ?? '';
          const rawMapUrl = evt.mapUrl?.trim() ?? '';

          return {
            ...evt,
            dayDate: isAdminManaged
              ? evt.dayDate || base.events[idx]?.dayDate || 'SENIN, 19 APRIL 2027'
              : normalizeLegacyDate(
                  evt.dayDate,
                  base.events[idx]?.dayDate ?? 'SENIN, 19 APRIL 2027'
                ),
            address:
              !rawAddress || LEGACY_EVENT_ADDRESS_REGEX.test(rawAddress)
                ? fallbackAddress
                : evt.address,
            mapUrl:
              !rawMapUrl || LEGACY_EVENT_MAP_URL_REGEX.test(rawMapUrl)
                ? fallbackMapUrl
                : evt.mapUrl,
          };
        })
      : base.events;

  const mergedLive = {
    ...base.liveStreaming,
    ...(remote.liveStreaming ?? {}),
  };
  if (!isAdminManaged) {
    mergedLive.schedule = normalizeLegacyDate(
      mergedLive.schedule,
      base.liveStreaming.schedule
    );
  }

  const rawAccounts =
    Array.isArray(remote.weddingGift?.accounts) &&
    remote.weddingGift.accounts.length > 0
      ? remote.weddingGift.accounts
      : base.weddingGift.accounts;

  const normalizedAccounts = isAdminManaged
    ? rawAccounts
    : rawAccounts.map((acc) => ({
        ...acc,
        accountHolder: normalizeLegacyName(
          normalizeLegacyName(
            acc.accountHolder,
            /Andi\s+Akram\s+Wijaya/i,
            'a.n. Akram'
          ),
          /Andi\s+Anni\s+Nurfadillah|Anni\s+Mujahidah/i,
          'a.n. Anni Mujahida'
        ),
      }));

  const mergedCinematicPhotos = {
    ...base.cinematic.photos,
    ...(remote.cinematic?.photos ?? {}),
  };
  const defaultSlides = base.cinematic.slides ?? [];
  const mergedCinematicSlides =
    Array.isArray(remote.cinematic?.slides) && remote.cinematic.slides.length > 0
      ? remote.cinematic.slides.map((slide, idx) => ({
          ...slide,
          src: nonEmptyMedia(
            slide.src,
            defaultSlides[idx]?.src ?? base.media.coverPhoto
          ),
          fitMode: slide.fitMode ?? 'auto',
          phase: slide.phase === 'montage' ? ('montage' as const) : ('smooth' as const),
        }))
      : defaultSlides.map((defSlide) => {
          const legacyKey = LEGACY_CINEMATIC_SLIDE_KEYS[defSlide.id];
          const customSrc = legacyKey ? mergedCinematicPhotos[legacyKey] : undefined;
          return {
            ...defSlide,
            src: nonEmptyMedia(customSrc, defSlide.src),
          };
        });

  return {
    ...base,
    ...remote,
    themeId: resolveWeddingTheme(remote.themeId ?? base.themeId).id,
    coupleShort: isAdminManaged
      ? remote.coupleShort || base.coupleShort
      : normalizeLegacyName(
          remote.coupleShort,
          /^Akram\s*&\s*Anni(\s+Mujahidah)?$/i,
          base.coupleShort
        ),
    openingKicker: remote.openingKicker || base.openingKicker,
    openingGreeting: remote.openingGreeting || base.openingGreeting,
    openingButtonText: remote.openingButtonText || base.openingButtonText,
    dateDisplay: isAdminManaged
      ? remote.dateDisplay || base.dateDisplay
      : normalizeLegacyDate(remote.dateDisplay, base.dateDisplay),
    eventIsoDate: isAdminManaged
      ? remote.eventIsoDate || base.eventIsoDate
      : normalizeLegacyDate(remote.eventIsoDate, base.eventIsoDate),
    groom: {
      ...base.groom,
      ...(remote.groom ?? {}),
      portrait: nonEmptyMedia(remote.groom?.portrait, base.groom.portrait),
      fullName: isAdminManaged
        ? remote.groom?.fullName || base.groom.fullName
        : normalizeLegacyName(
            remote.groom?.fullName,
            /Andi\s+Akram\s+Wijaya/i,
            base.groom.fullName
          ),
      instagramHandle: isAdminManaged
        ? remote.groom?.instagramHandle || base.groom.instagramHandle
        : normalizeLegacyName(
            remote.groom?.instagramHandle,
            /^@akramwijaya$/i,
            base.groom.instagramHandle
          ),
    },
    bride: {
      ...base.bride,
      ...(remote.bride ?? {}),
      portrait: nonEmptyMedia(remote.bride?.portrait, base.bride.portrait),
      shortName: isAdminManaged
        ? remote.bride?.shortName || base.bride.shortName
        : normalizeLegacyName(
            remote.bride?.shortName,
            /^Anni(\s+Mujahidah)?$/i,
            base.bride.shortName
          ),
      fullName: isAdminManaged
        ? remote.bride?.fullName || base.bride.fullName
        : normalizeLegacyName(
            remote.bride?.fullName,
            /Andi\s+Anni\s+Nurfadillah|Anni\s+Mujahidah/i,
            base.bride.fullName
          ),
      instagramHandle: isAdminManaged
        ? remote.bride?.instagramHandle || base.bride.instagramHandle
        : normalizeLegacyName(
            remote.bride?.instagramHandle,
            /^@anninurfadillah$|^@annimujahidah$/i,
            base.bride.instagramHandle
          ),
    },
    media: {
      ...base.media,
      ...(remote.media ?? {}),
      coverPhoto: nonEmptyMedia(remote.media?.coverPhoto, base.media.coverPhoto),
      sceneryBackdrop: nonEmptyMedia(
        remote.media?.sceneryBackdrop,
        base.media.sceneryBackdrop ?? ''
      ),
      bugisHouse: nonEmptyMedia(
        remote.media?.bugisHouse,
        base.media.bugisHouse ?? ''
      ),
      saveTheDatePhoto: nonEmptyMedia(
        remote.media?.saveTheDatePhoto,
        base.media.saveTheDatePhoto
      ),
      rsvpPhoto: nonEmptyMedia(remote.media?.rsvpPhoto, base.media.rsvpPhoto),
      wishesPhoto: nonEmptyMedia(remote.media?.wishesPhoto, base.media.wishesPhoto),
      closingPhoto: nonEmptyMedia(
        remote.media?.closingPhoto,
        base.media.closingPhoto
      ),
    },
    mediaFit: {
      ...base.mediaFit,
      ...(remote.mediaFit ?? {}),
    },
    texts: {
      ...base.texts,
      ...(remote.texts ?? {}),
    },
    cinematic: {
      bottomCaption:
        remote.cinematic?.bottomCaption || base.cinematic.bottomCaption,
      mode: remote.cinematic?.mode === 'video' ? 'video' : 'photos',
      videoUrl: remote.cinematic?.videoUrl ?? '',
      videoFitMode: remote.cinematic?.videoFitMode ?? 'auto',
      slides: mergedCinematicSlides,
      photos: mergedCinematicPhotos,
    },
    music: {
      ...base.music,
      ...(remote.music ?? {}),
      src: nonEmptyMedia(remote.music?.src, base.music.src),
    },
    quranQuote: { ...base.quranQuote, ...(remote.quranQuote ?? {}) },
    events: mergedEvents,
    liveStreaming: mergedLive,
    galleryWide:
      Array.isArray(remote.galleryWide) && remote.galleryWide.length > 0
        ? remote.galleryWide.map((g, idx) => ({
            ...g,
            src: nonEmptyMedia(
              g.src,
              base.galleryWide[idx]?.src ?? base.media.coverPhoto
            ),
          }))
        : base.galleryWide,
    galleryPortraitGrid:
      Array.isArray(remote.galleryPortraitGrid) &&
      remote.galleryPortraitGrid.length > 0
        ? remote.galleryPortraitGrid.map((g, idx) => ({
            ...g,
            src: nonEmptyMedia(
              g.src,
              base.galleryPortraitGrid[idx]?.src ?? base.media.coverPhoto
            ),
          }))
        : base.galleryPortraitGrid,
    loveStorySlides:
      Array.isArray(remote.loveStorySlides) &&
      remote.loveStorySlides.length > 0
        ? remote.loveStorySlides.map((s, idx) => ({
            ...s,
            src: nonEmptyMedia(
              s.src,
              base.loveStorySlides[idx]?.src ?? base.media.coverPhoto
            ),
          }))
        : base.loveStorySlides,
    loveStoryChapters:
      Array.isArray(remote.loveStoryChapters) &&
      remote.loveStoryChapters.length > 0
        ? remote.loveStoryChapters
        : base.loveStoryChapters,
    weddingGift: {
      accounts: normalizedAccounts,
      shippingAddress: {
        ...base.weddingGift.shippingAddress,
        ...(remote.weddingGift?.shippingAddress ?? {}),
        recipient: isAdminManaged
          ? remote.weddingGift?.shippingAddress?.recipient ||
            base.weddingGift.shippingAddress.recipient
          : normalizeLegacyName(
              remote.weddingGift?.shippingAddress?.recipient,
              /^Akram\s*&\s*Anni$/i,
              base.weddingGift.shippingAddress.recipient
            ),
      },
    },
    footer: {
      ...base.footer,
      ...(remote.footer ?? {}),
      photoUrl: nonEmptyMedia(remote.footer?.photoUrl, base.footer.photoUrl),
    },
  };
}

function hasAnyFirestoreMediaRef(obj: unknown): boolean {
  if (isFirestoreMediaRef(obj)) return true;
  if (Array.isArray(obj)) return obj.some(hasAnyFirestoreMediaRef);
  if (obj && typeof obj === 'object') {
    return Object.values(obj).some(hasAnyFirestoreMediaRef);
  }
  return false;
}

function blankMediaRefs<T>(node: T): T {
  if (isFirestoreMediaRef(node)) return '' as T;
  if (Array.isArray(node)) return node.map(blankMediaRefs) as T;
  if (node && typeof node === 'object') {
    return Object.fromEntries(
      Object.entries(node).map(([key, value]) => [key, blankMediaRefs(value)])
    ) as T;
  }
  return node;
}

function readCachedSettings(): WeddingSettings {
  let initial = DEFAULT_WEDDING_SETTINGS;
  try {
    const cached = window.localStorage.getItem(SETTINGS_CACHE_KEY);
    if (cached) {
      initial = mergeSettings(DEFAULT_WEDDING_SETTINGS, JSON.parse(cached));
    }
  } catch {
    // Abaikan jika cache belum ada
  }
  applyWeddingThemeToDocument(initial.themeId);
  return initial;
}

interface WeddingDataContextValue {
  settings: WeddingSettings;
  saveWeddingSettings: (
    nextSettings: WeddingSettings,
    onMediaProgress?: (done: number, total: number) => void
  ) => Promise<void>;
}

const WeddingDataContext = createContext<WeddingDataContextValue>({
  settings: DEFAULT_WEDDING_SETTINGS,
  saveWeddingSettings: async () => {},
});

export function WeddingDataProvider({ children }: { children: ReactNode }) {
  const [initialCompact] = useState(readCachedSettings);
  const [settings, setSettings] = useState<WeddingSettings>(() =>
    // Penanda fsmedia:// belum bisa ditampilkan; pakai foto bawaan sampai foto asli terunduh
    hasAnyFirestoreMediaRef(initialCompact)
      ? mergeSettings(DEFAULT_WEDDING_SETTINGS, blankMediaRefs(initialCompact))
      : initialCompact
  );

  useEffect(() => {
    applyWeddingThemeToDocument(settings.themeId);
  }, [settings.themeId]);

  const appliedFingerprintRef = useRef('');
  const isMountedRef = useRef(true);

  const applyAndCacheCompact = useCallback(
    async (compactSettings: WeddingSettings) => {
      const fingerprint = JSON.stringify(compactSettings);
      // Data sama persis dengan yang sedang tampil: jangan render ulang seluruh undangan
      if (fingerprint === appliedFingerprintRef.current) return;

      try {
        window.localStorage.setItem(SETTINGS_CACHE_KEY, fingerprint);
      } catch {
        // Abaikan batas kuota penyimpanan lokal
      }

      if (hasAnyFirestoreMediaRef(compactSettings)) {
        const hydrated = await resolveSettingsMedia(compactSettings);
        // Pastikan media yang belum sempat termuat tidak mengosongkan gambar default
        const safeResolved = mergeSettings(DEFAULT_WEDDING_SETTINGS, hydrated);
        if (!isMountedRef.current) return;
        setSettings(safeResolved);
        // Bila ada media yang gagal diunduh, biarkan percobaan berikutnya memuat ulang
        if (hasMissingMedia(compactSettings)) return;
      } else {
        if (!isMountedRef.current) return;
        setSettings(compactSettings);
      }
      appliedFingerprintRef.current = fingerprint;
    },
    []
  );

  const loadSettingsFromFirestore = useCallback(async () => {
    if (!isBrowserOnline()) return;
    try {
      const settingsRef = doc(db, 'wedding_settings', 'akram_anni');
      const snap = await withFirestoreRetry(() => getDoc(settingsRef));
      if (snap.exists()) {
        const remoteData = snap.data() as Partial<WeddingSettings>;
        const merged = mergeSettings(DEFAULT_WEDDING_SETTINGS, remoteData);
        await applyAndCacheCompact(merged);
      } else {
        setDoc(settingsRef, DEFAULT_WEDDING_SETTINGS, { merge: true }).catch(
          () => {}
        );
      }
    } catch {
      // Tetap gunakan cache/default dengan aman jika jaringan offline/terputus sementara
    }
  }, [applyAndCacheCompact]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    // Jika state awal dari cache memakai penanda fsmedia://, segera muat gambar aslinya
    if (hasAnyFirestoreMediaRef(initialCompact)) {
      void applyAndCacheCompact(initialCompact);
    }
    void loadSettingsFromFirestore();

    const handleOnline = () => {
      void loadSettingsFromFirestore();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void loadSettingsFromFirestore();
      }
    };

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(SETTINGS_CHANNEL_NAME);
      channel.onmessage = () => {
        void loadSettingsFromFirestore();
      };
    }

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
      channel?.close();
    };
  }, [initialCompact, applyAndCacheCompact, loadSettingsFromFirestore]);

  const saveWeddingSettings = useCallback(
    async (
      nextSettings: WeddingSettings,
      onMediaProgress?: (done: number, total: number) => void
    ) => {
      const stamped: WeddingSettings = {
        ...nextSettings,
        updatedByAdminAt: new Date().toISOString(),
      };

      // Pisahkan foto/lagu Data URL ke dokumen wedding_media agar aman dari batas 1MB
      const compactForFirestore = await externalizeSettingsMedia(
        stamped,
        onMediaProgress
      );

      const settingsRef = doc(db, 'wedding_settings', 'akram_anni');
      await withFirestoreRetry(() =>
        setDoc(settingsRef, compactForFirestore, { merge: false })
      );

      // Langsung perbarui tampilan undangan saat ini dengan media yang sudah siap pakai
      const fingerprint = JSON.stringify(compactForFirestore);
      appliedFingerprintRef.current = fingerprint;
      setSettings(await resolveSettingsMedia(compactForFirestore));
      try {
        window.localStorage.setItem(SETTINGS_CACHE_KEY, fingerprint);
      } catch {
        // Abaikan batas kuota penyimpanan lokal
      }

      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel(SETTINGS_CHANNEL_NAME);
        channel.postMessage({ updatedAt: stamped.updatedByAdminAt });
        channel.close();
      }
    },
    []
  );

  const contextValue = useMemo(
    () => ({ settings, saveWeddingSettings }),
    [settings, saveWeddingSettings]
  );

  return (
    <WeddingDataContext.Provider value={contextValue}>
      {children}
    </WeddingDataContext.Provider>
  );
}

export function useWeddingSettings(): WeddingSettings {
  return useContext(WeddingDataContext).settings;
}

export function useWeddingDataActions() {
  return useContext(WeddingDataContext);
}
