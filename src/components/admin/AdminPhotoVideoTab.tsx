import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
  Youtube,
} from 'lucide-react';
import {
  ASSET_PATHS,
  PUBLIC_MEDIA_ASSETS,
  WEDDING_DATA,
  splitWeddingDataForFirestore,
  type SectionBgMode,
  type WeddingData,
} from '../../data/weddingData';
import {
  extractYouTubeVideoId,
  parseYouTubeEmbedUrl,
} from '../../utils/weddingHelpers';
import {
  optimizeWeddingImage,
  type ImageOptimizationTier,
} from '../../utils/imageOptimizer';
import {
  formatVideoSizeText,
  optimizeIntroVideoInBrowser,
  prepareDirectHighResVideo,
  type VideoOptimizeResult,
} from '../../utils/videoOptimizer';
import {
  formatFirestoreErrorIndonesian,
  resetGalleryVideoToDefault,
  resetIntroVideoToDefault,
  saveGalleryVideoUrl,
  saveIntroVideoUrl,
  saveWeddingMediaMap,
  saveWeddingSettings,
} from '../../firebase';
import {
  deleteWeddingMedia,
  uploadWeddingPhoto,
  uploadWeddingVideo,
} from '../../mediaUpload';
import { useWeddingConfig } from '../../context/WeddingConfigContext';

interface AdminPhotoVideoTabProps {
  draft: WeddingData;
  onChange: (updater: (prev: WeddingData) => WeddingData) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

interface CorePhotoSlot {
  key: string;
  storageKey: string;
  label: string;
  hint: string;
  tier: ImageOptimizationTier;
  value: string;
  defaultSrc: string;
  applyToData: (prev: WeddingData, newSrc: string) => WeddingData;
}

type StoryVideoMode = 'direct' | 'compress';

interface StoryVideoItemState {
  mode: StoryVideoMode;
  isPreparing: boolean;
  preparePct: number;
  prepareLabel: string;
  preparedVideo: VideoOptimizeResult | null;
  isUploading: boolean;
  uploadPct: number;
  transferredText: string;
  totalText: string;
  isDeleting: boolean;
  errorMsg: string | null;
}

const DEFAULT_STORY_VIDEO_STATE: StoryVideoItemState = {
  mode: 'direct',
  isPreparing: false,
  preparePct: 0,
  prepareLabel: '',
  preparedVideo: null,
  isUploading: false,
  uploadPct: 0,
  transferredText: '',
  totalText: '',
  isDeleting: false,
  errorMsg: null,
};

/** MP4 files up to this size are uploaded untouched (best sharpness, still loads OK on 4G). */
const INTRO_VIDEO_KEEP_ORIGINAL_MAX_BYTES = 30 * 1024 * 1024;

export function AdminPhotoVideoTab({ draft, onChange, onNotify }: AdminPhotoVideoTabProps) {
  const { applyLocalOverride } = useWeddingConfig();
  const draftRef = useRef(draft);
  draftRef.current = draft;

  // Optional Dark Photo Brightener — strictly OFF by default to keep original photographer colors
  const [brightenDarkPhoto, setBrightenDarkPhoto] = useState(false);

  // Per-slot upload/compression progress state
  const [busySlotKey, setBusySlotKey] = useState<string | null>(null);
  const [busyStatusText, setBusyStatusText] = useState<string>('');
  const [slotInfoMap, setSlotInfoMap] = useState<Record<string, string>>({});

  // Per-chapter Love Story Video State (unlimited capacity & high-res streaming)
  const [storyVideoStates, setStoryVideoStates] = useState<Record<string, StoryVideoItemState>>({});
  const storyAbortRefs = useRef<Record<string, AbortController>>({});
  const storyPreviewUrlsRef = useRef<Record<string, string>>({});

  // Intro Video Optimizer & upload state
  const [isCompressingVideo, setIsCompressingVideo] = useState(false);
  const [videoCompressPct, setVideoCompressPct] = useState(0);
  const [videoStageLabel, setVideoStageLabel] = useState('');
  const [optimizedVideo, setOptimizedVideo] = useState<VideoOptimizeResult | null>(null);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [videoUploadPct, setVideoUploadPct] = useState(0);
  const [isResettingVideo, setIsResettingVideo] = useState(false);
  const [videoErrorMsg, setVideoErrorMsg] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Gallery Couple Video Optimizer & upload state
  const [isCompressingGalleryVideo, setIsCompressingGalleryVideo] = useState(false);
  const [galleryVideoCompressPct, setGalleryVideoCompressPct] = useState(0);
  const [galleryVideoStageLabel, setGalleryVideoStageLabel] = useState('');
  const [optimizedGalleryVideo, setOptimizedGalleryVideo] =
    useState<VideoOptimizeResult | null>(null);
  const [isUploadingGalleryVideo, setIsUploadingGalleryVideo] = useState(false);
  const [galleryVideoUploadPct, setGalleryVideoUploadPct] = useState(0);
  const [isResettingGalleryVideo, setIsResettingGalleryVideo] = useState(false);
  const [galleryVideoErrorMsg, setGalleryVideoErrorMsg] = useState<string | null>(null);
  const galleryAbortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const abortMap = storyAbortRefs.current;
    const previewMap = storyPreviewUrlsRef.current;
    return () => {
      abortControllerRef.current?.abort();
      galleryAbortControllerRef.current?.abort();
      Object.values(abortMap).forEach((ctrl) => ctrl.abort());
      Object.values(previewMap).forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, []);

  useEffect(() => {
    const prevUrl = optimizedVideo?.previewUrl;
    return () => {
      if (prevUrl) {
        URL.revokeObjectURL(prevUrl);
      }
    };
  }, [optimizedVideo?.previewUrl]);

  useEffect(() => {
    const prevUrl = optimizedGalleryVideo?.previewUrl;
    return () => {
      if (prevUrl) {
        URL.revokeObjectURL(prevUrl);
      }
    };
  }, [optimizedGalleryVideo?.previewUrl]);

  const activeIntroVideoUrl =
    draft.weddingMedia?.introVideoUrl?.trim() || PUBLIC_MEDIA_ASSETS.introVideo.primary;
  const isCustomIntroVideo = Boolean(draft.weddingMedia?.introVideoUrl?.trim());

  const activeGalleryVideoUrl =
    draft.weddingMedia?.galleryVideoUrl?.trim() || PUBLIC_MEDIA_ASSETS.introVideo.primary;
  const isCustomGalleryVideo = Boolean(draft.weddingMedia?.galleryVideoUrl?.trim());

  const persistUpdatedDataPermanently = async (
    nextData: WeddingData,
    alsoSaveText = false
  ): Promise<void> => {
    const { textDoc, mediaDoc } = splitWeddingDataForFirestore(nextData);
    const mediaRecord = mediaDoc as unknown as Record<string, unknown>;

    // Immediately persist to localStorage & active React context
    applyLocalOverride(alsoSaveText ? textDoc : null, mediaRecord);

    try {
      if (alsoSaveText) {
        await saveWeddingSettings(textDoc, mediaRecord);
      } else {
        await saveWeddingMediaMap(mediaRecord);
      }
    } catch (err) {
      console.warn('Firestore media persistence warning:', err);
      throw err;
    }
  };

  const uploadAndPersistSinglePhoto = async (params: {
    file: File;
    slotKey: string;
    storageKey: string;
    label: string;
    tier: ImageOptimizationTier;
    previousUrl: string;
    buildNextData: (prev: WeddingData, finalUrl: string) => WeddingData;
    alsoSaveText?: boolean;
  }) => {
    const {
      file,
      slotKey,
      storageKey,
      label,
      tier,
      previousUrl,
      buildNextData,
      alsoSaveText = false,
    } = params;

    setBusySlotKey(slotKey);
    setBusyStatusText('Menyiapkan foto HD tajam...');

    try {
      const optimized = await optimizeWeddingImage(file, {
        tier,
        brightenDarkPhoto,
      });

      setBusyStatusText('Menyimpan permanen ke server foto... 10%');

      // Photos are stored in the free Vercel Blob storage (see src/mediaUpload.ts).
      // If that fails, nothing is changed and the reason is shown to the admin.
      const finalUrl = await uploadWeddingPhoto(
        optimized.blob,
        storageKey,
        optimized.extension,
        previousUrl,
        (pct) => {
          setBusyStatusText(`Menyimpan permanen ke server foto... ${pct}%`);
        }
      );

      const nextData = buildNextData(draft, finalUrl);
      onChange(() => nextData);

      setSlotInfoMap((prev) => ({
        ...prev,
        [slotKey]: `${optimized.sizeKB} KB · ${optimized.width}×${optimized.height} (${optimized.extension.toUpperCase()})`,
      }));

      try {
        await persistUpdatedDataPermanently(nextData, alsoSaveText);
        onNotify(
          `${label} Tersimpan Permanen ✓ (${optimized.originalSizeKB} KB → ${optimized.sizeKB} KB HD)`
        );
      } catch (persistErr) {
        onNotify(formatFirestoreErrorIndonesian(persistErr), 'error');
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal memproses foto dari galeri HP.',
        'error'
      );
    } finally {
      setBusySlotKey(null);
      setBusyStatusText('');
    }
  };

  const handleResetSlot = async (
    slotKey: string,
    label: string,
    currentUrl: string,
    defaultUrl: string,
    buildNextData: (prev: WeddingData, resetUrl: string) => WeddingData,
    alsoSaveText = false
  ) => {
    setBusySlotKey(slotKey);
    setBusyStatusText('Mengembalikan foto awal...');
    try {
      if (currentUrl && currentUrl !== defaultUrl) {
        void deleteWeddingMedia(currentUrl);
      }
      const nextData = buildNextData(draft, defaultUrl);
      onChange(() => nextData);
      setSlotInfoMap((prev) => {
        const next = { ...prev };
        delete next[slotKey];
        return next;
      });
      await persistUpdatedDataPermanently(nextData, alsoSaveText);
      onNotify(`${label} dikembalikan ke foto awal & tersimpan ✓`);
    } catch {
      onNotify(`${label} dikembalikan ke foto awal di layar ini.`);
    } finally {
      setBusySlotKey(null);
      setBusyStatusText('');
    }
  };

  // Ordered core photo slots: Groom (Top) FIRST, Bride (Below) SECOND, then Cover, Feature, Closing
  const corePhotoSlots: CorePhotoSlot[] = [
    {
      key: 'groom',
      storageKey: 'groom-photo',
      label: '1. Foto Mempelai Pria (Posisi Atas)',
      hint: `Potret ${draft.groom.fullName || 'Mempelai Pria'} — tampil pertama di atas`,
      tier: 'portrait',
      value: draft.groom.photo,
      defaultSrc: WEDDING_DATA.groom.photo,
      applyToData: (prev, newSrc) => ({
        ...prev,
        groom: { ...prev.groom, photo: newSrc },
      }),
    },
    {
      key: 'bride',
      storageKey: 'bride-photo',
      label: '2. Foto Mempelai Wanita (Posisi Bawah)',
      hint: `Potret ${draft.bride.fullName || 'Mempelai Wanita'} — tampil kedua di bawah`,
      tier: 'portrait',
      value: draft.bride.photo,
      defaultSrc: WEDDING_DATA.bride.photo,
      applyToData: (prev, newSrc) => ({
        ...prev,
        bride: { ...prev.bride, photo: newSrc },
      }),
    },
    {
      key: 'cover',
      storageKey: 'cover-photo',
      label: '3. Foto Sampul Depan Undangan',
      hint: 'Foto utama saat pertama kali tamu membuka tautan undangan',
      tier: 'high',
      value: draft.coverPhoto,
      defaultSrc: WEDDING_DATA.coverPhoto,
      applyToData: (prev, newSrc) => ({
        ...prev,
        coverPhoto: newSrc,
        coverPhotoUrl: newSrc,
        preweddingVideo: { ...prev.preweddingVideo, posterImage: newSrc },
      }),
    },
    {
      key: 'feature',
      storageKey: 'feature-photo',
      label: '4. Foto Utama Galeri Atas (Bagian Ayat)',
      hint: 'Foto besar tepat di atas monogram & ayat QS. Ar-Rum: 21',
      tier: 'high',
      value: draft.featurePhoto || draft.coverPhoto,
      defaultSrc: WEDDING_DATA.featurePhoto,
      applyToData: (prev, newSrc) => ({
        ...prev,
        featurePhoto: newSrc,
      }),
    },
    {
      key: 'closing',
      storageKey: 'closing-photo',
      label: '5. Foto Penutup / Thank You',
      hint: 'Foto terakhir di bagian bawah undangan bersama ucapan terima kasih',
      tier: 'high',
      value: draft.closingPhoto || draft.coverPhoto,
      defaultSrc: WEDDING_DATA.closingPhoto,
      applyToData: (prev, newSrc) => ({
        ...prev,
        closingPhoto: newSrc,
      }),
    },
  ];

  // Add new gallery photo directly from phone gallery
  const handleAddNewGalleryPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const newIndex = draft.gallery.length;
    const newId = `gallery-${Date.now()}`;

    await uploadAndPersistSinglePhoto({
      file,
      slotKey: 'gallery-add-new',
      storageKey: `gallery-${newIndex + 1}`,
      label: `Foto Galeri #${newIndex + 1}`,
      tier: 'high',
      previousUrl: '',
      alsoSaveText: true,
      buildNextData: (prev, finalUrl) => ({
        ...prev,
        gallery: [
          ...prev.gallery,
          {
            id: newId,
            src: finalUrl,
            alt: `Potret Galeri ${prev.gallery.length + 1} ${prev.coupleShort}`,
            caption: `Momen Bahagia ${prev.gallery.length + 1}`,
            aspect: 'portrait',
          },
        ],
      }),
    });
  };

  const handleDeleteGalleryPhoto = async (idx: number) => {
    if (draft.gallery.length <= 1) {
      onNotify('Minimal sisakan 1 foto di Galeri.', 'error');
      return;
    }
    const target = draft.gallery[idx];
    if (!target) return;
    if (!window.confirm(`Hapus Foto Galeri #${idx + 1} secara permanen?`)) return;

    const slotKey = `gallery-delete-${target.id}`;
    setBusySlotKey(slotKey);
    setBusyStatusText('Menghapus foto galeri...');

    try {
      void deleteWeddingMedia(target.src);
      const nextData: WeddingData = {
        ...draft,
        gallery: draft.gallery.filter((_, i) => i !== idx),
      };
      onChange(() => nextData);
      await persistUpdatedDataPermanently(nextData, true);
      onNotify(`Foto Galeri #${idx + 1} sudah dihapus permanen ✓`);
    } catch {
      onNotify(`Foto Galeri #${idx + 1} dihapus dari daftar.`);
    } finally {
      setBusySlotKey(null);
      setBusyStatusText('');
    }
  };

  const handleToggleSectionBgMode = async (mode: SectionBgMode) => {
    const nextData: WeddingData = {
      ...draft,
      sectionBgMode: mode,
    };
    onChange(() => nextData);
    try {
      await persistUpdatedDataPermanently(nextData, true);
      onNotify(
        mode === 'gradient'
          ? 'Latar belakang diubah ke Warna Degradasi Polos & tersimpan ✓'
          : 'Latar belakang diubah ke Foto Latar Undangan & tersimpan ✓'
      );
    } catch {
      onNotify('Mode latar belakang diperbarui di layar ini.');
    }
  };

  // Intro Video Handlers (Preserved)
  const handleVideoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setVideoErrorMsg(null);
    setOptimizedVideo(null);
    setIsCompressingVideo(true);
    setVideoCompressPct(2);
    setVideoStageLabel('Menyiapkan video HD...');

    try {
      // A ready-to-play MP4 of reasonable size is kept exactly as-is: re-recording it inside
      // the browser always loses sharpness (and drops frames on budget phones).
      const isWebReadyMp4 = file.type === 'video/mp4' || /\.mp4$/i.test(file.name);
      const keepOriginal = isWebReadyMp4 && file.size <= INTRO_VIDEO_KEEP_ORIGINAL_MAX_BYTES;

      const result = keepOriginal
        ? await prepareDirectHighResVideo(file, ({ percent, stageLabel }) => {
            setVideoCompressPct(percent);
            setVideoStageLabel(stageLabel);
          })
        : await optimizeIntroVideoInBrowser(
            file,
            ({ percent, stageLabel }) => {
              setVideoCompressPct(percent);
              setVideoStageLabel(stageLabel);
            },
            controller.signal
          );

      setOptimizedVideo(result);
      onNotify(
        keepOriginal
          ? `Video asli dipakai tanpa dikompres ulang (${result.compressedSizeText}) — ketajaman terjaga.`
          : `Video HD siap dipakai: ${result.originalSizeText} → ${result.compressedSizeText} (HD Tajam)`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal mengecilkan video di perangkat ini. Pastikan memori HP mencukupi.';
      setVideoErrorMsg(msg);
      onNotify(msg, 'error');
    } finally {
      setIsCompressingVideo(false);
    }
  };

  const handleCancelCompression = () => {
    abortControllerRef.current?.abort();
    setIsCompressingVideo(false);
    setVideoCompressPct(0);
    setVideoStageLabel('');
  };

  const handleUploadAndSaveIntroVideo = async () => {
    if (!optimizedVideo || isUploadingVideo) return;

    setVideoErrorMsg(null);
    setIsUploadingVideo(true);
    setVideoUploadPct(1);

    try {
      const downloadUrl = await uploadWeddingVideo(
        optimizedVideo.blob,
        'intro',
        draft.weddingMedia?.introVideoUrl,
        (pct) => {
          setVideoUploadPct(pct);
        }
      );

      await saveIntroVideoUrl(downloadUrl);

      const nextData: WeddingData = {
        ...draft,
        weddingMedia: {
          ...draft.weddingMedia,
          introVideoUrl: downloadUrl,
        },
      };
      onChange(() => nextData);
      const { mediaDoc } = splitWeddingDataForFirestore(nextData);
      applyLocalOverride(null, mediaDoc as unknown as Record<string, unknown>);

      setOptimizedVideo(null);
      onNotify('Video pembuka baru sudah tersimpan permanen & langsung aktif di undangan ✓');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan video baru. Periksa koneksi internet Anda lalu coba lagi.';
      setVideoErrorMsg(msg);
      onNotify(msg, 'error');
    } finally {
      setIsUploadingVideo(false);
    }
  };

  const handleResetIntroVideo = async () => {
    if (isResettingVideo || !isCustomIntroVideo) return;

    setVideoErrorMsg(null);
    setIsResettingVideo(true);

    try {
      await resetIntroVideoToDefault();
      void deleteWeddingMedia(draft.weddingMedia?.introVideoUrl);
      const nextData: WeddingData = {
        ...draft,
        weddingMedia: {
          ...draft.weddingMedia,
          introVideoUrl: '',
        },
      };
      onChange(() => nextData);
      const { mediaDoc } = splitWeddingDataForFirestore(nextData);
      applyLocalOverride(null, mediaDoc as unknown as Record<string, unknown>);

      setOptimizedVideo(null);
      onNotify('Video pembuka dikembalikan ke video awal ✓');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal mengembalikan video awal. Periksa koneksi internet Anda lalu coba lagi.';
      setVideoErrorMsg(msg);
      onNotify(msg, 'error');
    } finally {
      setIsResettingVideo(false);
    }
  };

  // Gallery Couple Video Handlers
  const handleGalleryVideoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    galleryAbortControllerRef.current?.abort();
    const controller = new AbortController();
    galleryAbortControllerRef.current = controller;

    setGalleryVideoErrorMsg(null);
    setOptimizedGalleryVideo(null);
    setIsCompressingGalleryVideo(true);
    setGalleryVideoCompressPct(2);
    setGalleryVideoStageLabel('Menyiapkan video mempelai...');

    try {
      const result = await optimizeIntroVideoInBrowser(
        file,
        ({ percent, stageLabel }) => {
          setGalleryVideoCompressPct(percent);
          setGalleryVideoStageLabel(stageLabel);
        },
        controller.signal,
        { preserveAudio: true }
      );

      setOptimizedGalleryVideo(result);
      onNotify(
        result.reductionPercent > 0
          ? `Video galeri siap dipakai: ${result.originalSizeText} → ${result.compressedSizeText}`
          : `Video & audio asli mempelai siap disimpan (${result.compressedSizeText})`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal memproses video galeri di perangkat ini. Pastikan format video didukung.';
      setGalleryVideoErrorMsg(msg);
      onNotify(msg, 'error');
    } finally {
      setIsCompressingGalleryVideo(false);
    }
  };

  const handleCancelGalleryVideoCompression = () => {
    galleryAbortControllerRef.current?.abort();
    setIsCompressingGalleryVideo(false);
    setGalleryVideoCompressPct(0);
    setGalleryVideoStageLabel('');
  };

  const handleUploadAndSaveGalleryVideo = async () => {
    if (!optimizedGalleryVideo || isUploadingGalleryVideo) return;

    setGalleryVideoErrorMsg(null);
    setIsUploadingGalleryVideo(true);
    setGalleryVideoUploadPct(1);

    try {
      const downloadUrl = await uploadWeddingVideo(
        optimizedGalleryVideo.blob,
        'gallery',
        draft.weddingMedia?.galleryVideoUrl,
        (pct) => {
          setGalleryVideoUploadPct(pct);
        }
      );

      await saveGalleryVideoUrl(downloadUrl);

      const nextData: WeddingData = {
        ...draft,
        weddingMedia: {
          ...draft.weddingMedia,
          galleryVideoUrl: downloadUrl,
        },
      };
      onChange(() => nextData);
      const { mediaDoc } = splitWeddingDataForFirestore(nextData);
      applyLocalOverride(null, mediaDoc as unknown as Record<string, unknown>);

      setOptimizedGalleryVideo(null);
      onNotify('Video galeri mempelai tersimpan permanen & langsung tampil di Our Gallery ✓');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan video galeri. Periksa koneksi internet Anda lalu coba lagi.';
      setGalleryVideoErrorMsg(msg);
      onNotify(msg, 'error');
    } finally {
      setIsUploadingGalleryVideo(false);
    }
  };

  const handleResetGalleryVideo = async () => {
    if (isResettingGalleryVideo || !isCustomGalleryVideo) return;

    setGalleryVideoErrorMsg(null);
    setIsResettingGalleryVideo(true);

    try {
      await resetGalleryVideoToDefault();
      void deleteWeddingMedia(draftRef.current.weddingMedia?.galleryVideoUrl);
      const nextData: WeddingData = {
        ...draftRef.current,
        weddingMedia: {
          ...draftRef.current.weddingMedia,
          galleryVideoUrl: '',
        },
      };
      onChange(() => nextData);
      const { mediaDoc } = splitWeddingDataForFirestore(nextData);
      applyLocalOverride(null, mediaDoc as unknown as Record<string, unknown>);

      setOptimizedGalleryVideo(null);
      onNotify('Video galeri mempelai dikembalikan ke video awal ✓');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal mengembalikan video galeri awal. Periksa koneksi internet Anda lalu coba lagi.';
      setGalleryVideoErrorMsg(msg);
      onNotify(msg, 'error');
    } finally {
      setIsResettingGalleryVideo(false);
    }
  };

  // Per-chapter Love Story Video Handlers
  const updateStoryVideoState = (
    storyKey: string,
    patch:
      | Partial<StoryVideoItemState>
      | ((curr: StoryVideoItemState) => StoryVideoItemState)
  ) => {
    setStoryVideoStates((prev) => {
      const curr = prev[storyKey] || DEFAULT_STORY_VIDEO_STATE;
      const next = typeof patch === 'function' ? patch(curr) : { ...curr, ...patch };
      return { ...prev, [storyKey]: next };
    });
  };

  const revokeStoryPreviewUrl = (storyKey: string) => {
    const prevUrl = storyPreviewUrlsRef.current[storyKey];
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
      delete storyPreviewUrlsRef.current[storyKey];
    }
  };

  const handleStoryVideoModeChange = (storyKey: string, mode: StoryVideoMode) => {
    updateStoryVideoState(storyKey, { mode, errorMsg: null });
  };

  const handleStoryVideoFileSelect = async (
    storyKey: string,
    storyLabel: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    storyAbortRefs.current[storyKey]?.abort();
    const controller = new AbortController();
    storyAbortRefs.current[storyKey] = controller;

    revokeStoryPreviewUrl(storyKey);
    const activeMode = storyVideoStates[storyKey]?.mode || 'direct';

    updateStoryVideoState(storyKey, {
      isPreparing: true,
      preparePct: 5,
      prepareLabel:
        activeMode === 'direct'
          ? 'Menyiapkan video resolusi tinggi...'
          : 'Mengecilkan video ke HD tajam...',
      preparedVideo: null,
      errorMsg: null,
    });

    try {
      const result =
        activeMode === 'direct'
          ? await prepareDirectHighResVideo(file, ({ percent, stageLabel }) => {
              updateStoryVideoState(storyKey, {
                preparePct: percent,
                prepareLabel: stageLabel,
              });
            })
          : await optimizeIntroVideoInBrowser(
              file,
              ({ percent, stageLabel }) => {
                updateStoryVideoState(storyKey, {
                  preparePct: percent,
                  prepareLabel: stageLabel,
                });
              },
              controller.signal,
              { preserveAudio: true, allowAnyDuration: true }
            );

      storyPreviewUrlsRef.current[storyKey] = result.previewUrl;
      updateStoryVideoState(storyKey, {
        isPreparing: false,
        preparePct: 100,
        prepareLabel: '',
        preparedVideo: result,
      });
      onNotify(
        result.reductionPercent > 0
          ? `Video ${storyLabel} siap disimpan (${result.originalSizeText} → ${result.compressedSizeText})`
          : `Video HD ${storyLabel} siap disimpan (${result.compressedSizeText} · ${result.width}×${result.height})`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal menyiapkan video dari galeri HP. Coba pilih mode Kualitas Asli HD/4K.';
      updateStoryVideoState(storyKey, {
        isPreparing: false,
        preparePct: 0,
        prepareLabel: '',
        errorMsg: msg,
      });
      onNotify(msg, 'error');
    }
  };

  const handleCancelStoryVideoPrepare = (storyKey: string) => {
    storyAbortRefs.current[storyKey]?.abort();
    revokeStoryPreviewUrl(storyKey);
    updateStoryVideoState(storyKey, {
      isPreparing: false,
      preparePct: 0,
      prepareLabel: '',
      preparedVideo: null,
    });
  };

  const handleUploadAndSaveStoryVideo = async (
    storyKey: string,
    storyIdx: number,
    storyLabel: string
  ) => {
    const state = storyVideoStates[storyKey] || DEFAULT_STORY_VIDEO_STATE;
    const prepared = state.preparedVideo;
    if (!prepared || state.isUploading) return;

    const currentStory = draftRef.current.loveStory[storyIdx];
    const previousVideoUrl = currentStory?.videoUrl || '';
    const extMatch = prepared.mimeType.includes('quicktime')
      ? 'mov'
      : prepared.extension === 'webm'
        ? 'webm'
        : 'mp4';

    updateStoryVideoState(storyKey, {
      isUploading: true,
      uploadPct: 1,
      transferredText: '0 MB',
      totalText: formatVideoSizeText(prepared.blob.size),
      errorMsg: null,
    });

    try {
      const downloadUrl = await uploadWeddingVideo(
        prepared.blob,
        `love-story-${storyIdx + 1}`,
        previousVideoUrl,
        (pct, transferredBytes, totalBytes) => {
          updateStoryVideoState(storyKey, {
            uploadPct: pct,
            transferredText: formatVideoSizeText(transferredBytes),
            totalText: formatVideoSizeText(totalBytes),
          });
        },
        extMatch
      );

      const latest = draftRef.current;
      const nextData: WeddingData = {
        ...latest,
        loveStory: latest.loveStory.map((s, sIdx) =>
          sIdx === storyIdx ? { ...s, videoUrl: downloadUrl } : s
        ),
      };
      onChange(() => nextData);
      await persistUpdatedDataPermanently(nextData, true);

      revokeStoryPreviewUrl(storyKey);
      updateStoryVideoState(storyKey, {
        isUploading: false,
        uploadPct: 100,
        preparedVideo: null,
      });
      onNotify(`Video HD ${storyLabel} tersimpan permanen & langsung aktif ✓`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : formatFirestoreErrorIndonesian(err);
      updateStoryVideoState(storyKey, {
        isUploading: false,
        errorMsg: msg,
      });
      onNotify(msg, 'error');
    }
  };

  const handleRemoveStoryVideo = async (
    storyKey: string,
    storyIdx: number,
    storyLabel: string
  ) => {
    const currentStory = draftRef.current.loveStory[storyIdx];
    const oldVideoUrl = currentStory?.videoUrl?.trim() || '';
    if (!oldVideoUrl) return;

    updateStoryVideoState(storyKey, { isDeleting: true, errorMsg: null });
    try {
      void deleteWeddingMedia(oldVideoUrl);
      const latest = draftRef.current;
      const nextData: WeddingData = {
        ...latest,
        loveStory: latest.loveStory.map((s, sIdx) =>
          sIdx === storyIdx ? { ...s, videoUrl: '' } : s
        ),
      };
      onChange(() => nextData);
      await persistUpdatedDataPermanently(nextData, true);

      revokeStoryPreviewUrl(storyKey);
      updateStoryVideoState(storyKey, {
        isDeleting: false,
        preparedVideo: null,
      });
      onNotify(`Video ${storyLabel} dihapus. Bab ini kembali memakai foto saja ✓`);
    } catch (err) {
      const msg = formatFirestoreErrorIndonesian(err);
      updateStoryVideoState(storyKey, { isDeleting: false, errorMsg: msg });
      onNotify(msg, 'error');
    }
  };

  const ytVideoId = extractYouTubeVideoId(
    draft.preweddingVideo.youtubeUrl || draft.preweddingVideo.youtubeEmbedUrl
  );
  const ytEmbedPreview = parseYouTubeEmbedUrl(
    draft.preweddingVideo.youtubeUrl || draft.preweddingVideo.youtubeEmbedUrl
  );

  const sectionBgMode: SectionBgMode = draft.sectionBgMode || 'photo';
  const sectionBgPhoto = draft.sectionBgPhoto || PUBLIC_MEDIA_ASSETS.bgSaoraja.primary;

  return (
    <div className="space-y-6">
      {/* ================================================================== */}
      {/* PENGATURAN KUALITAS FOTO & TOGGLE CERAHKAN FOTO GELAP              */}
      {/* ================================================================== */}
      <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/55 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#154837] border border-[#C9A24B]/40 text-[11px] font-bold text-[#E7C97E]">
              Langkah 1 · Ganti Semua Foto Utuh Tanpa Terpotong
            </span>
            <h2 className="font-serif text-xl font-semibold text-[#F7F3EA]">
              Semua Foto &amp; Latar Undangan (Tersimpan Permanen)
            </h2>
            <p className="text-xs text-[#F7F3EA]/80 leading-relaxed">
              Setiap foto yang Anda pilih otomatis diperhalus ke kualitas HD tajam agar tetap cepat dibuka tamu, tampil utuh tanpa terpotong, dan langsung tersimpan permanen meski halaman dimuat ulang.
            </p>
          </div>

          {/* Optional Brighten Toggle — OFF by default */}
          <label className="shrink-0 rounded-xl bg-[#08221A] border border-[#C9A24B]/40 px-4 py-3 flex items-center gap-3 cursor-pointer select-none">
            <Sun className="w-4 h-4 text-[#E7C97E] shrink-0" />
            <div className="text-left">
              <p className="text-xs font-bold text-[#F7F3EA]">
                Cerahkan Foto Gelap (Opsional)
              </p>
              <p className="text-[11px] text-[#F7F3EA]/65">
                {brightenDarkPhoto
                  ? 'Aktif — foto baru sedikit dicerahkan'
                  : 'Mati — warna asli fotografer dijaga utuh'}
              </p>
            </div>
            <input
              type="checkbox"
              checked={brightenDarkPhoto}
              onChange={(e) => setBrightenDarkPhoto(e.target.checked)}
              className="w-5 h-5 accent-[#E7C97E] cursor-pointer shrink-0"
            />
          </label>
        </div>
      </section>

      {/* ================================================================== */}
      {/* BAGIAN A: FOTO MEMPELAI PRIA (ATAS), WANITA (BAWAH), SAMPUL & PENUTUP */}
      {/* ================================================================== */}
      <section className="space-y-3">
        <div className="px-1">
          <h3 className="font-serif text-lg font-semibold text-[#E7C97E]">
            Foto Mempelai, Sampul Depan, Galeri Utama &amp; Penutup
          </h3>
          <p className="text-xs text-[#F7F3EA]/75">
            Urutan tampilan mempelai: Mempelai Pria di atas, lalu Mempelai Wanita di bawah.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {corePhotoSlots.map((slot) => {
            const isBusy = busySlotKey === slot.key;
            const infoBadge = slotInfoMap[slot.key];

            return (
              <div
                key={slot.key}
                className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/45 p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-serif text-base font-semibold text-[#F7F3EA]">
                        {slot.label}
                      </h4>
                      <p className="text-xs text-[#F7F3EA]/70">{slot.hint}</p>
                    </div>
                    {infoBadge && (
                      <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-400/45 text-[10px] font-semibold text-emerald-200 tabular-nums">
                        {infoBadge}
                      </span>
                    )}
                  </div>

                  {/* Full Uncropped Framed Preview */}
                  <div className="relative w-full rounded-xl bg-[#071D16] border border-[#C9A24B]/30 p-2 flex items-center justify-center min-h-[180px]">
                    <img
                      src={slot.value || slot.defaultSrc}
                      alt={slot.label}
                      className="w-full h-auto max-h-72 object-contain mx-auto rounded-xl"
                    />
                    {isBusy && (
                      <div className="absolute inset-0 rounded-xl bg-[#081A14]/85 flex flex-col items-center justify-center gap-2 px-4 text-center text-[#E7C97E]">
                        <Loader2 className="w-6 h-6 animate-spin" />
                        <span className="text-xs font-semibold">{busyStatusText}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label
                    className={`flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] hover:brightness-105 text-[#0A2E23] text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-all ${
                      busySlotKey ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                    }`}
                  >
                    <Upload className="w-4 h-4 shrink-0" />
                    <span>Ganti Foto</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={Boolean(busySlotKey)}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        void uploadAndPersistSinglePhoto({
                          file,
                          slotKey: slot.key,
                          storageKey: slot.storageKey,
                          label: slot.label,
                          tier: slot.tier,
                          previousUrl: slot.value,
                          buildNextData: slot.applyToData,
                          alsoSaveText: true,
                        });
                      }}
                      className="sr-only"
                    />
                  </label>

                  <button
                    type="button"
                    disabled={Boolean(busySlotKey)}
                    onClick={() =>
                      void handleResetSlot(
                        slot.key,
                        slot.label,
                        slot.value,
                        slot.defaultSrc,
                        slot.applyToData,
                        true
                      )
                    }
                    className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#08221A] hover:bg-[#124232] disabled:opacity-50 border border-[#C9A24B]/40 text-[#E7C97E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-4 h-4 shrink-0" />
                    <span>Kembalikan Foto Awal</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================================== */}
      {/* BAGIAN B: FOTO LATAR BELAKANG SEKSI SAORAJA / DEGRADASI POLOS      */}
      {/* ================================================================== */}
      <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/50 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#154837] border border-[#C9A24B]/50 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5 text-[#E7C97E]" />
            </div>
            <div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#154837] border border-[#C9A24B]/40 text-[11px] font-bold text-[#E7C97E] mb-1">
                Langkah 2 · Latar Belakang Undangan
              </span>
              <h3 className="font-serif text-lg font-semibold text-[#F7F3EA]">
                Foto Latar Belakang Seksi (Saoraja / Tekstur Latar)
              </h3>
              <p className="text-xs text-[#F7F3EA]/75 leading-relaxed">
                Anda bisa mengganti gambar latar belakang seksi undangan dengan foto pilihan sendiri, atau pilih <strong>Warna Degradasi Polos</strong> agar lebih bersih dan minimalis.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleToggleSectionBgMode('photo')}
              className={`min-h-[48px] px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                sectionBgMode === 'photo'
                  ? 'bg-[#E7C97E] text-[#0A2E23] border-[#FFF5D6]'
                  : 'bg-[#08221A] text-[#F7F3EA]/80 border-[#C9A24B]/35'
              }`}
            >
              Pakai Foto Latar {sectionBgMode === 'photo' ? '✓' : ''}
            </button>
            <button
              type="button"
              onClick={() => void handleToggleSectionBgMode('gradient')}
              className={`min-h-[48px] px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                sectionBgMode === 'gradient'
                  ? 'bg-[#E7C97E] text-[#0A2E23] border-[#FFF5D6]'
                  : 'bg-[#08221A] text-[#F7F3EA]/80 border-[#C9A24B]/35'
              }`}
            >
              Warna Degradasi Polos {sectionBgMode === 'gradient' ? '✓' : ''}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-5">
            <div className="relative w-full rounded-xl bg-[#071D16] border border-[#C9A24B]/35 p-2 flex items-center justify-center min-h-[180px]">
              {sectionBgMode === 'gradient' ? (
                <div
                  className="w-full h-44 rounded-xl border flex flex-col items-center justify-center text-center px-4"
                  style={{
                    background: 'var(--theme-bg-gradient)',
                    borderColor: 'rgba(var(--theme-accent-1-rgb), 0.72)',
                  }}
                >
                  <Sparkles className="w-6 h-6 text-[var(--theme-accent-2)] mb-2" />
                  <p className="font-serif text-base font-semibold text-[var(--theme-text-light)]">
                    Warna Degradasi Polos Aktif
                  </p>
                  <p className="text-[11px] text-[var(--theme-accent-2)] opacity-90">
                    Mengikuti warna tema pilihan Anda — bersih &amp; mewah
                  </p>
                </div>
              ) : (
                <img
                  src={sectionBgPhoto}
                  alt="Foto Latar Belakang Undangan"
                  className="w-full h-auto max-h-72 object-contain mx-auto rounded-xl"
                />
              )}
              {busySlotKey === 'sectionBg' && (
                <div className="absolute inset-0 rounded-xl bg-[#081A14]/85 flex flex-col items-center justify-center gap-2 px-4 text-center text-[#E7C97E]">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="text-xs font-semibold">{busyStatusText}</span>
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <label
                className={`min-h-[48px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] hover:brightness-105 text-[#0A2E23] text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-all ${
                  busySlotKey ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                }`}
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>Ganti Foto Latar</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={Boolean(busySlotKey)}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    void uploadAndPersistSinglePhoto({
                      file,
                      slotKey: 'sectionBg',
                      storageKey: 'section-bg',
                      label: 'Foto Latar Belakang Undangan',
                      tier: 'high',
                      previousUrl: sectionBgPhoto,
                      alsoSaveText: true,
                      buildNextData: (prev, finalUrl) => ({
                        ...prev,
                        sectionBgPhoto: finalUrl,
                        sectionBgMode: 'photo',
                      }),
                    });
                  }}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                disabled={Boolean(busySlotKey)}
                onClick={() =>
                  void handleResetSlot(
                    'sectionBg',
                    'Foto Latar Belakang Undangan',
                    sectionBgPhoto,
                    PUBLIC_MEDIA_ASSETS.bgSaoraja.primary,
                    (prev, resetUrl) => ({
                      ...prev,
                      sectionBgPhoto: resetUrl,
                      sectionBgMode: 'photo',
                    }),
                    true
                  )
                }
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#08221A] hover:bg-[#124232] disabled:opacity-50 border border-[#C9A24B]/40 text-[#E7C97E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Kembalikan Foto Awal</span>
              </button>
            </div>
            <p className="text-xs text-[#F7F3EA]/75 leading-relaxed">
              Foto latar ini tampil di belakang seksi Mempelai, Galeri, Amplop Hadiah, dan latar cadangan video pembuka.
            </p>
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* BAGIAN C: SEMUA FOTO GALERI (GANTI, TAMBAH BARU & HAPUS)           */}
      {/* ================================================================== */}
      <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/50 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#154837] border border-[#C9A24B]/50 flex items-center justify-center shrink-0">
              <ImageIcon className="w-5 h-5 text-[#E7C97E]" />
            </div>
            <div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#154837] border border-[#C9A24B]/40 text-[11px] font-bold text-[#E7C97E] mb-1">
                Langkah 3 · Semua Foto Galeri ({draft.gallery.length} Foto)
              </span>
              <h3 className="font-serif text-lg font-semibold text-[#F7F3EA]">
                Kelola Foto Galeri Undangan
              </h3>
              <p className="text-xs text-[#F7F3EA]/75">
                Ganti foto yang ada, tambah foto baru dari HP, atau hapus foto yang tidak diperlukan. Semua tampil penuh tanpa terpotong.
              </p>
            </div>
          </div>

          <label
            className={`min-h-[48px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] hover:brightness-105 text-[#0A2E23] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm transition-all ${
              busySlotKey ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
            }`}
          >
            {busySlotKey === 'gallery-add-new' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>
              {busySlotKey === 'gallery-add-new' ? busyStatusText : 'Tambah Foto Galeri Baru'}
            </span>
            <input
              type="file"
              accept="image/*"
              disabled={Boolean(busySlotKey)}
              onChange={handleAddNewGalleryPhoto}
              className="sr-only"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {draft.gallery.map((item, idx) => {
            const slotKey = `gallery-${item.id || idx}`;
            const isBusy =
              busySlotKey === slotKey || busySlotKey === `gallery-delete-${item.id}`;
            const defaultGallerySrc =
              WEDDING_DATA.gallery[idx]?.src || ASSET_PATHS.fotoCover;
            const infoBadge = slotInfoMap[slotKey];

            return (
              <div
                key={item.id || idx}
                className="rounded-2xl bg-[#08221A] border border-[#C9A24B]/35 p-4 flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-serif text-base font-semibold text-[#F7F3EA]">
                      Foto Galeri #{idx + 1}
                    </h4>
                    <div className="flex items-center gap-1.5">
                      {infoBadge && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-400/45 text-[10px] font-semibold text-emerald-200 tabular-nums">
                          {infoBadge}
                        </span>
                      )}
                      {draft.gallery.length > 1 && (
                        <button
                          type="button"
                          disabled={Boolean(busySlotKey)}
                          onClick={() => void handleDeleteGalleryPhoto(idx)}
                          title="Hapus foto ini dari galeri"
                          className="min-h-[38px] px-2.5 py-1 rounded-lg bg-red-950/70 hover:bg-red-900/80 border border-red-400/35 text-red-100 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Full Uncropped Preview */}
                  <div className="relative w-full rounded-xl bg-[#061812] border border-[#C9A24B]/25 p-2 flex items-center justify-center min-h-[160px]">
                    <img
                      src={item.src || defaultGallerySrc}
                      alt={`Foto Galeri ${idx + 1}`}
                      className="w-full h-auto max-h-72 object-contain mx-auto rounded-xl"
                    />
                    {isBusy && (
                      <div className="absolute inset-0 rounded-xl bg-[#081A14]/85 flex flex-col items-center justify-center gap-2 px-4 text-center text-[#E7C97E]">
                        <Loader2 className="w-6 h-6 animate-spin" />
                        <span className="text-xs font-semibold">{busyStatusText}</span>
                      </div>
                    )}
                  </div>

                  {/* Editable Short Caption */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#E7C97E]">
                      Keterangan Singkat Foto (Opsional)
                    </label>
                    <input
                      type="text"
                      value={item.caption}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          gallery: prev.gallery.map((g, gIdx) =>
                            gIdx === idx ? { ...g, caption: e.target.value } : g
                          ),
                        }))
                      }
                      placeholder="Contoh: Potret Adat Bugis Akram & Anni"
                      className="w-full min-h-[44px] rounded-xl bg-[#0D3528] border border-[#C9A24B]/35 px-3 py-2 text-xs text-[#F7F3EA] focus:outline-none focus:border-[#E7C97E]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label
                    className={`flex-1 min-h-[48px] px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] hover:brightness-105 text-[#0A2E23] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all ${
                      busySlotKey ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                    }`}
                  >
                    <Upload className="w-4 h-4 shrink-0" />
                    <span>Ganti Foto</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={Boolean(busySlotKey)}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        void uploadAndPersistSinglePhoto({
                          file,
                          slotKey,
                          storageKey: `gallery-${idx + 1}`,
                          label: `Foto Galeri #${idx + 1}`,
                          tier: 'high',
                          previousUrl: item.src,
                          alsoSaveText: true,
                          buildNextData: (prev, finalUrl) => ({
                            ...prev,
                            gallery: prev.gallery.map((g, gIdx) =>
                              gIdx === idx ? { ...g, src: finalUrl } : g
                            ),
                          }),
                        });
                      }}
                      className="sr-only"
                    />
                  </label>

                  <button
                    type="button"
                    disabled={Boolean(busySlotKey)}
                    onClick={() =>
                      void handleResetSlot(
                        slotKey,
                        `Foto Galeri #${idx + 1}`,
                        item.src,
                        defaultGallerySrc,
                        (prev, resetUrl) => ({
                          ...prev,
                          gallery: prev.gallery.map((g, gIdx) =>
                            gIdx === idx ? { ...g, src: resetUrl } : g
                          ),
                        }),
                        true
                      )
                    }
                    className="min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#0D3528] hover:bg-[#124232] disabled:opacity-50 border border-[#C9A24B]/35 text-[#E7C97E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>Kembalikan Foto Awal</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================================== */}
      {/* BAGIAN D: FOTO & VIDEO HD BAB LOVE STORY (KAPASITAS BEBAS)         */}
      {/* ================================================================== */}
      <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/50 p-5 space-y-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#154837] border border-[#C9A24B]/40 text-[11px] font-bold text-[#E7C97E]">
            Langkah 4 · Foto &amp; Video HD Bab Love Story ({draft.loveStory.length} Bab)
          </span>
          <h3 className="font-serif text-lg font-semibold text-[#F7F3EA]">
            Atur Foto &amp; Video Resolusi Tinggi Setiap Bab Kisah Cinta
          </h3>
          <p className="text-xs text-[#F7F3EA]/80 leading-relaxed">
            Setiap bab bisa memakai <strong>Foto</strong> atau{' '}
            <strong className="text-[#E7C97E]">Video HD / 4K kapasitas bebas</strong> (puluhan MB hingga ratusan MB tetap tersimpan tajam tanpa pecah). Video baru dimuat saat tamu menekan putar sehingga halaman undangan tetap ringan &amp; halus saat digulir.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {draft.loveStory.map((story, idx) => {
            const storyKey = story.id || `idx-${idx}`;
            const slotKey = `story-${storyKey}`;
            const isBusy = busySlotKey === slotKey;
            const defaultStorySrc =
              WEDDING_DATA.loveStory[idx]?.photo || ASSET_PATHS.storyLamaran;
            const infoBadge = slotInfoMap[slotKey];
            const videoState = storyVideoStates[storyKey] || DEFAULT_STORY_VIDEO_STATE;
            const activeStoryVideoUrl = story.videoUrl?.trim() || '';
            const hasSavedVideo = activeStoryVideoUrl.length > 0;
            const previewVideoUrl = videoState.preparedVideo?.previewUrl || activeStoryVideoUrl;
            const storyLabel = `Bab ${story.chapter}`;

            return (
              <div
                key={storyKey}
                className="rounded-2xl bg-[#08221A] border border-[#C9A24B]/35 p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#E7C97E]">
                        Bab {story.chapter} · {story.year}
                      </span>
                      <h4 className="font-serif text-base font-semibold text-[#F7F3EA]">
                        {story.title}
                      </h4>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {hasSavedVideo && (
                        <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-400/50 text-[10px] font-semibold text-emerald-200">
                          Video HD Aktif ✓
                        </span>
                      )}
                      {infoBadge && (
                        <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-400/45 text-[10px] font-semibold text-emerald-200 tabular-nums">
                          {infoBadge}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Full Uncropped Photo Preview (Also serves as crisp Video Cover/Poster) */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#E7C97E]/90">
                      {hasSavedVideo
                        ? 'Foto Sampul Bab (Tampil Sebelum Video Diputar)'
                        : 'Foto Bab Kisah Cinta'}
                    </p>
                    <div className="relative w-full rounded-xl bg-[#061812] border border-[#C9A24B]/25 p-2 flex items-center justify-center min-h-[150px]">
                      <img
                        src={story.photo || defaultStorySrc}
                        alt={`Foto Bab ${story.chapter} ${story.title}`}
                        className="w-full h-auto max-h-60 object-contain mx-auto rounded-xl"
                      />
                      {isBusy && (
                        <div className="absolute inset-0 rounded-xl bg-[#081A14]/85 flex flex-col items-center justify-center gap-2 px-4 text-center text-[#E7C97E]">
                          <Loader2 className="w-6 h-6 animate-spin" />
                          <span className="text-xs font-semibold">{busyStatusText}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      className={`flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] hover:brightness-105 text-[#0A2E23] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all ${
                        busySlotKey ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                      }`}
                    >
                      <Upload className="w-4 h-4 shrink-0" />
                      <span>Ganti Foto</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={Boolean(busySlotKey)}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          void uploadAndPersistSinglePhoto({
                            file,
                            slotKey,
                            storageKey: `story-${idx + 1}`,
                            label: `Foto Bab ${story.chapter} (${story.title})`,
                            tier: 'portrait',
                            previousUrl: story.photo,
                            alsoSaveText: true,
                            buildNextData: (prev, finalUrl) => ({
                              ...prev,
                              loveStory: prev.loveStory.map((s, sIdx) =>
                                sIdx === idx ? { ...s, photo: finalUrl } : s
                              ),
                            }),
                          });
                        }}
                        className="sr-only"
                      />
                    </label>

                    <button
                      type="button"
                      disabled={Boolean(busySlotKey)}
                      onClick={() =>
                        void handleResetSlot(
                          slotKey,
                          `Foto Bab ${story.chapter}`,
                          story.photo,
                          defaultStorySrc,
                          (prev, resetUrl) => ({
                            ...prev,
                            loveStory: prev.loveStory.map((s, sIdx) =>
                              sIdx === idx ? { ...s, photo: resetUrl } : s
                            ),
                          }),
                          true
                        )
                      }
                      className="min-h-[44px] px-3 py-2 rounded-xl bg-[#0D3528] hover:bg-[#124232] disabled:opacity-50 border border-[#C9A24B]/35 text-[#E7C97E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>Foto Awal</span>
                    </button>
                  </div>

                  {/* Per-Chapter Unlimited-Capacity High-Res Video Panel */}
                  <div className="rounded-xl bg-[#061812] border border-[#C9A24B]/35 p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E7C97E]">
                        <Film className="w-4 h-4 shrink-0" />
                        <span>Video HD Bab {story.chapter} (Opsional)</span>
                      </span>
                      <span className="text-[10px] font-semibold text-[#F7F3EA]/70">
                        Ukuran Bebas &amp; Tajam
                      </span>
                    </div>

                    {/* Quality Mode Selector */}
                    <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#0D3528] p-1 border border-[#C9A24B]/25">
                      <button
                        type="button"
                        disabled={videoState.isPreparing || videoState.isUploading}
                        onClick={() => handleStoryVideoModeChange(storyKey, 'direct')}
                        className={`px-2 py-1.5 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                          videoState.mode === 'direct'
                            ? 'bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] text-[#0A2E23] font-bold shadow-sm'
                            : 'text-[#F7F3EA]/75 hover:text-[#F7F3EA]'
                        }`}
                      >
                        Kualitas Asli HD/4K
                      </button>
                      <button
                        type="button"
                        disabled={videoState.isPreparing || videoState.isUploading}
                        onClick={() => handleStoryVideoModeChange(storyKey, 'compress')}
                        className={`px-2 py-1.5 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                          videoState.mode === 'compress'
                            ? 'bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] text-[#0A2E23] font-bold shadow-sm'
                            : 'text-[#F7F3EA]/75 hover:text-[#F7F3EA]'
                        }`}
                      >
                        Hemat Kuota (HD Tajam)
                      </button>
                    </div>

                    <p className="text-[11px] text-[#F7F3EA]/75 leading-relaxed">
                      {videoState.mode === 'direct'
                        ? 'Menyimpan file video asli langsung tanpa menurunkan ketajaman—mendukung ukuran besar puluhan/ratusan MB & semua durasi.'
                        : 'Mengoptimalkan ulang video menjadi HD tajam agar lebih hemat kuota saat diputar tamu.'}
                    </p>

                    {videoState.errorMsg && (
                      <div
                        role="alert"
                        className="rounded-lg bg-red-950/75 border border-red-400/50 px-3 py-2 flex items-start gap-2 text-[11px] text-red-100"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-red-300 shrink-0 mt-0.5" />
                        <span className="flex-1 leading-relaxed">{videoState.errorMsg}</span>
                        <button
                          type="button"
                          onClick={() => updateStoryVideoState(storyKey, { errorMsg: null })}
                          className="text-red-200 hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Active or Staged Video Preview */}
                    {previewVideoUrl && (
                      <div className="relative w-full rounded-xl overflow-hidden border border-[#C9A24B]/45 bg-[#26060B]">
                        <video
                          key={previewVideoUrl}
                          src={previewVideoUrl}
                          poster={story.photo || defaultStorySrc}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full h-auto max-h-64 object-contain mx-auto block bg-[#26060B]"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#0A2E23]/90 border border-[#C9A24B]/55 text-[10px] font-semibold text-[#E7C97E] pointer-events-none">
                          {videoState.preparedVideo ? 'Pratinjau Video Baru' : 'Video Bab Aktif'}
                        </span>
                      </div>
                    )}

                    {/* Prepare Progress */}
                    {videoState.isPreparing && (
                      <div className="rounded-lg bg-[#08221A] border border-[#E7C97E]/45 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-[#E7C97E] inline-flex items-center gap-1.5">
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                            <span>
                              {videoState.prepareLabel ||
                                `Menyiapkan video... ${videoState.preparePct}%`}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCancelStoryVideoPrepare(storyKey)}
                            className="text-red-300 hover:text-red-200 underline font-semibold cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#0D3528] overflow-hidden border border-[#C9A24B]/30">
                          <div
                            className="h-full bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] transition-all duration-200"
                            style={{ width: `${Math.max(4, videoState.preparePct)}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Staged Video Ready to Save */}
                    {videoState.preparedVideo && !videoState.isPreparing && (
                      <div className="rounded-lg bg-emerald-950/35 border border-emerald-400/50 p-3 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                          <span className="font-bold text-emerald-200 inline-flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#E7C97E]" />
                            <span>
                              {videoState.preparedVideo.reductionPercent > 0
                                ? `${videoState.preparedVideo.originalSizeText} → ${videoState.preparedVideo.compressedSizeText}`
                                : `Siap diunggah (${videoState.preparedVideo.compressedSizeText})`}
                            </span>
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#0A2E23] border border-emerald-400/45 text-[10px] font-semibold text-emerald-200 tabular-nums">
                            {videoState.preparedVideo.width}×{videoState.preparedVideo.height}
                          </span>
                        </div>

                        {videoState.isUploading && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] text-[#E7C97E] font-medium">
                              <span className="inline-flex items-center gap-1.5">
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span>
                                  Mengunggah {videoState.transferredText} / {videoState.totalText}
                                </span>
                              </span>
                              <span className="tabular-nums font-bold">
                                {videoState.uploadPct}%
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-[#072018] overflow-hidden border border-[#C9A24B]/30">
                              <div
                                className="h-full bg-gradient-to-r from-emerald-400 to-[#E7C97E] transition-all duration-200"
                                style={{ width: `${Math.max(4, videoState.uploadPct)}%` }}
                              />
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={videoState.isUploading}
                            onClick={() =>
                              void handleUploadAndSaveStoryVideo(storyKey, idx, storyLabel)
                            }
                            className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#C9A24B] via-[#E7C97E] to-[#C9A24B] hover:brightness-105 disabled:opacity-60 text-[#0A2E23] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                          >
                            {videoState.isUploading ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <CloudUpload className="w-4 h-4" />
                            )}
                            <span>
                              {videoState.isUploading
                                ? `Menyimpan (${videoState.uploadPct}%)...`
                                : 'Simpan & Pasang Video Bab Ini'}
                            </span>
                          </button>

                          {!videoState.isUploading && (
                            <button
                              type="button"
                              onClick={() => handleCancelStoryVideoPrepare(storyKey)}
                              className="min-h-[44px] px-3 py-2 rounded-xl bg-[#08221A] hover:bg-[#103D2F] border border-[#C9A24B]/35 text-[#F7F3EA]/85 text-xs font-semibold cursor-pointer"
                            >
                              Batal
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Action Buttons: Pick Video + Remove Video */}
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        className={`flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#154837] hover:bg-[#1B5B46] border border-[#C9A24B]/55 text-[#F7F3EA] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                          videoState.isPreparing ||
                          videoState.isUploading ||
                          videoState.isDeleting
                            ? 'opacity-60 pointer-events-none'
                            : 'cursor-pointer'
                        }`}
                      >
                        <Film className="w-3.5 h-3.5 text-[#E7C97E] shrink-0" />
                        <span>
                          {hasSavedVideo ? 'Ganti Video HD' : 'Pilih Video HD Bab Ini'}
                        </span>
                        <input
                          type="file"
                          accept="video/mp4,video/quicktime,video/webm,video/*"
                          disabled={
                            videoState.isPreparing ||
                            videoState.isUploading ||
                            videoState.isDeleting
                          }
                          onChange={(e) =>
                            void handleStoryVideoFileSelect(storyKey, storyLabel, e)
                          }
                          className="sr-only"
                        />
                      </label>

                      {hasSavedVideo && (
                        <button
                          type="button"
                          disabled={
                            videoState.isPreparing ||
                            videoState.isUploading ||
                            videoState.isDeleting
                          }
                          onClick={() =>
                            void handleRemoveStoryVideo(storyKey, idx, storyLabel)
                          }
                          className="min-h-[44px] px-3 py-2 rounded-xl bg-red-950/70 hover:bg-red-900/80 disabled:opacity-50 border border-red-400/40 text-red-100 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {videoState.isDeleting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                          <span>Hapus Video</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================================== */}
      {/* BAGIAN E (OPSIONAL): GANTI & KECILKAN VIDEO PEMBUKA HD             */}
      {/* ================================================================== */}
      <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/50 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C9A24B]/30 to-[#154837] border border-[#C9A24B]/60 flex items-center justify-center shrink-0">
              <Film className="w-5 h-5 text-[#E7C97E]" />
            </div>
            <div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#154837] border border-[#C9A24B]/40 text-[11px] font-bold text-[#E7C97E] mb-1">
                Langkah 5 · Video Pembuka Undangan (Opsional)
              </span>
              <h3 className="font-serif text-lg font-semibold text-[#F7F3EA]">
                Ganti &amp; Kecilkan Ukuran Video Pembuka HD
              </h3>
              <p className="text-xs text-[#F7F3EA]/80 leading-relaxed">
                Video dari galeri HP dikecilkan ukurannya otomatis agar cepat diputar di HP tamu dan suaranya dimatikan otomatis agar menyatu dengan musik latar.
              </p>
            </div>
          </div>

          <span
            className={`self-start sm:self-center shrink-0 px-3 py-1 rounded-full text-[11px] font-semibold border ${
              isCustomIntroVideo
                ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200'
                : 'bg-[#08221A] border-[#C9A24B]/40 text-[#E7C97E]'
            }`}
          >
            {isCustomIntroVideo ? 'Video Baru Aktif ✓' : 'Video Pembuka Bawaan'}
          </span>
        </div>

        {videoErrorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-red-950/75 border border-red-400/60 px-4 py-3 flex items-start gap-2.5 text-xs text-red-100"
          >
            <AlertTriangle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
            <div className="space-y-1 flex-1">
              <p className="font-semibold text-red-200">Proses Video Belum Berhasil</p>
              <p className="leading-relaxed">{videoErrorMsg}</p>
            </div>
            <button
              type="button"
              onClick={() => setVideoErrorMsg(null)}
              aria-label="Tutup pesan error video"
              className="text-red-200/80 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4">
            <div className="relative mx-auto max-w-[230px] aspect-[9/16] rounded-2xl overflow-hidden border-2 border-[#C9A24B]/55 bg-[#26060B] shadow-lg">
              <video
                key={optimizedVideo ? optimizedVideo.previewUrl : activeIntroVideoUrl}
                src={optimizedVideo ? optimizedVideo.previewUrl : activeIntroVideoUrl}
                controls
                muted
                playsInline
                preload="metadata"
                className="w-full h-full object-contain bg-[#26060B]"
              />
              <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#0A2E23]/90 border border-[#C9A24B]/55 text-[10px] font-semibold text-[#E7C97E]">
                {optimizedVideo ? 'Pratinjau Video Baru' : 'Video Aktif Saat Ini'}
              </span>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-xl bg-[#08221A] border border-[#C9A24B]/30 p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <label
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] text-[#0A2E23] text-xs font-extrabold inline-flex items-center gap-2 shadow-sm transition-all ${
                    isCompressingVideo || isUploadingVideo
                      ? 'opacity-60 pointer-events-none'
                      : 'hover:brightness-105 cursor-pointer'
                  }`}
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>Pilih Video Baru dari Galeri HP</span>
                  <input
                    type="file"
                    accept="video/mp4,video/quicktime,video/webm,video/*"
                    disabled={isCompressingVideo || isUploadingVideo}
                    onChange={handleVideoFileSelect}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  disabled={
                    !isCustomIntroVideo ||
                    isResettingVideo ||
                    isCompressingVideo ||
                    isUploadingVideo
                  }
                  onClick={handleResetIntroVideo}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0D3528] hover:bg-[#134736] disabled:opacity-45 disabled:pointer-events-none border border-[#C9A24B]/40 text-[#E7C97E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {isResettingVideo ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RotateCcw className="w-4 h-4" />
                  )}
                  <span>Kembalikan Video Awal</span>
                </button>
              </div>

              <p className="text-xs text-[#F7F3EA]/75">
                Contoh video paling pas: video tegak (HP berdiri) berdurasi 10–35 detik agar tajam dan cepat terbuka di HP tamu.
              </p>
            </div>

            {isCompressingVideo && (
              <div className="rounded-xl bg-[#072018] border border-[#E7C97E]/50 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#E7C97E] inline-flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>
                      {videoStageLabel || `Mengecilkan ukuran video... ${videoCompressPct}%`}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCancelCompression}
                    className="text-[11px] font-semibold text-red-300 hover:text-red-200 underline cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#0D3528] overflow-hidden border border-[#C9A24B]/30">
                  <div
                    className="h-full bg-gradient-to-r from-[#C9A24B] via-[#E7C97E] to-[#C9A24B] transition-all duration-200"
                    style={{ width: `${Math.max(3, videoCompressPct)}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#F7F3EA]/70">
                  Mohon tunggu sebentar dan jangan tutup halaman ini sampai mencapai 100%.
                </p>
              </div>
            )}

            {optimizedVideo && !isCompressingVideo && (
              <div className="rounded-xl bg-emerald-950/35 border border-emerald-400/50 p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-200">
                    <Sparkles className="w-4 h-4 text-[#E7C97E]" />
                    <span>
                      {optimizedVideo.originalSizeText} → {optimizedVideo.compressedSizeText} (HD
                      Tajam)
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#0A2E23] border border-emerald-400/45 text-[11px] font-semibold text-emerald-200 tabular-nums">
                    Hemat {optimizedVideo.reductionPercent}% · {optimizedVideo.width}×
                    {optimizedVideo.height}
                  </span>
                </div>

                {isUploadingVideo && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[#E7C97E] font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Menyimpan video...
                      </span>
                      <span className="tabular-nums">{videoUploadPct}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#072018] overflow-hidden border border-[#C9A24B]/30">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-400 to-[#E7C97E] transition-all duration-200"
                        style={{ width: `${Math.max(4, videoUploadPct)}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isUploadingVideo}
                    onClick={handleUploadAndSaveIntroVideo}
                    className="min-h-[48px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C9A24B] via-[#E7C97E] to-[#C9A24B] hover:brightness-105 disabled:opacity-60 text-[#0A2E23] text-xs font-extrabold inline-flex items-center gap-2 shadow-md cursor-pointer transition-all"
                  >
                    {isUploadingVideo ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CloudUpload className="w-4 h-4" />
                    )}
                    <span>
                      {isUploadingVideo
                        ? `Menyimpan Video (${videoUploadPct}%)...`
                        : 'Simpan & Pakai Video Ini'}
                    </span>
                  </button>

                  {!isUploadingVideo && (
                    <button
                      type="button"
                      onClick={() => setOptimizedVideo(null)}
                      className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#08221A] hover:bg-[#103D2F] border border-[#C9A24B]/35 text-[#F7F3EA]/80 text-xs font-semibold cursor-pointer"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* BAGIAN E2: VIDEO GALERI MEMPELAI (DI SEKSI OUR GALLERY)            */}
      {/* ================================================================== */}
      <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/50 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C9A24B]/30 to-[#154837] border border-[#C9A24B]/60 flex items-center justify-center shrink-0">
              <Film className="w-5 h-5 text-[#E7C97E]" />
            </div>
            <div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#154837] border border-[#C9A24B]/40 text-[11px] font-bold text-[#E7C97E] mb-1">
                Langkah 6 · Video Galeri Mempelai (Our Gallery)
              </span>
              <h3 className="font-serif text-lg font-semibold text-[#F7F3EA]">
                Ganti Video Asli Mempelai di Seksi Galeri
              </h3>
              <p className="text-xs text-[#F7F3EA]/80 leading-relaxed">
                Video ini tampil penuh di bagian paling atas seksi <strong>Our Gallery</strong>. Anda dapat memakai video asli mempelai langsung dari HP (suara asli video ikut terjaga dan musik latar otomatis dijeda saat tamu memutar video).
              </p>
            </div>
          </div>

          <span
            className={`self-start sm:self-center shrink-0 px-3 py-1 rounded-full text-[11px] font-semibold border ${
              isCustomGalleryVideo
                ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200'
                : 'bg-[#08221A] border-[#C9A24B]/40 text-[#E7C97E]'
            }`}
          >
            {isCustomGalleryVideo ? 'Video Galeri Baru Aktif ✓' : 'Memakai Video Bawaan'}
          </span>
        </div>

        {galleryVideoErrorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-red-950/75 border border-red-400/60 px-4 py-3 flex items-start gap-2.5 text-xs text-red-100"
          >
            <AlertTriangle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
            <div className="space-y-1 flex-1">
              <p className="font-semibold text-red-200">Proses Video Galeri Belum Berhasil</p>
              <p className="leading-relaxed">{galleryVideoErrorMsg}</p>
            </div>
            <button
              type="button"
              onClick={() => setGalleryVideoErrorMsg(null)}
              aria-label="Tutup pesan error video galeri"
              className="text-red-200/80 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-[300px] rounded-2xl overflow-hidden border-2 border-[#C9A24B]/55 bg-[#26060B] shadow-lg">
              <video
                key={optimizedGalleryVideo ? optimizedGalleryVideo.previewUrl : activeGalleryVideoUrl}
                src={optimizedGalleryVideo ? optimizedGalleryVideo.previewUrl : activeGalleryVideoUrl}
                controls
                playsInline
                preload="metadata"
                className="w-full h-auto max-h-72 object-contain bg-[#26060B] block"
              />
              <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#0A2E23]/90 border border-[#C9A24B]/55 text-[10px] font-semibold text-[#E7C97E] pointer-events-none">
                {optimizedGalleryVideo ? 'Pratinjau Video Baru' : 'Video Galeri Saat Ini'}
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-xl bg-[#08221A] border border-[#C9A24B]/30 p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <label
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] text-[#0A2E23] text-xs font-extrabold inline-flex items-center gap-2 shadow-sm transition-all ${
                    isCompressingGalleryVideo || isUploadingGalleryVideo
                      ? 'opacity-60 pointer-events-none'
                      : 'hover:brightness-105 cursor-pointer'
                  }`}
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>Pilih Video Asli Mempelai dari HP</span>
                  <input
                    type="file"
                    accept="video/mp4,video/quicktime,video/webm,video/*"
                    disabled={isCompressingGalleryVideo || isUploadingGalleryVideo}
                    onChange={handleGalleryVideoFileSelect}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  disabled={
                    !isCustomGalleryVideo ||
                    isResettingGalleryVideo ||
                    isCompressingGalleryVideo ||
                    isUploadingGalleryVideo
                  }
                  onClick={handleResetGalleryVideo}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0D3528] hover:bg-[#134736] disabled:opacity-45 disabled:pointer-events-none border border-[#C9A24B]/40 text-[#E7C97E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {isResettingGalleryVideo ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RotateCcw className="w-4 h-4" />
                  )}
                  <span>Kembalikan Video Awal</span>
                </button>
              </div>

              <p className="text-xs text-[#F7F3EA]/75">
                Mendukung video tegak maupun melebar (.mp4 / .mov / .webm). File MP4 di bawah 25 MB langsung tersimpan utuh beserta suara aslinya tanpa menurunkan kualitas.
              </p>
            </div>

            {isCompressingGalleryVideo && (
              <div className="rounded-xl bg-[#072018] border border-[#E7C97E]/50 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#E7C97E] inline-flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>
                      {galleryVideoStageLabel ||
                        `Menyiapkan video galeri... ${galleryVideoCompressPct}%`}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCancelGalleryVideoCompression}
                    className="text-[11px] font-semibold text-red-300 hover:text-red-200 underline cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#0D3528] overflow-hidden border border-[#C9A24B]/30">
                  <div
                    className="h-full bg-gradient-to-r from-[#C9A24B] via-[#E7C97E] to-[#C9A24B] transition-all duration-200"
                    style={{ width: `${Math.max(3, galleryVideoCompressPct)}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#F7F3EA]/70">
                  Mohon tunggu sebentar sampai pratinjau video baru muncul.
                </p>
              </div>
            )}

            {optimizedGalleryVideo && !isCompressingGalleryVideo && (
              <div className="rounded-xl bg-emerald-950/35 border border-emerald-400/50 p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-200">
                    <Sparkles className="w-4 h-4 text-[#E7C97E]" />
                    <span>
                      {optimizedGalleryVideo.reductionPercent > 0
                        ? `${optimizedGalleryVideo.originalSizeText} → ${optimizedGalleryVideo.compressedSizeText} (HD Tajam)`
                        : `Kualitas Asli Terjaga (${optimizedGalleryVideo.compressedSizeText})`}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#0A2E23] border border-emerald-400/45 text-[11px] font-semibold text-emerald-200 tabular-nums">
                    {optimizedGalleryVideo.width}×{optimizedGalleryVideo.height}
                  </span>
                </div>

                {isUploadingGalleryVideo && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[#E7C97E] font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Menyimpan video galeri...
                      </span>
                      <span className="tabular-nums">{galleryVideoUploadPct}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#072018] overflow-hidden border border-[#C9A24B]/30">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-400 to-[#E7C97E] transition-all duration-200"
                        style={{ width: `${Math.max(4, galleryVideoUploadPct)}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isUploadingGalleryVideo}
                    onClick={handleUploadAndSaveGalleryVideo}
                    className="min-h-[48px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C9A24B] via-[#E7C97E] to-[#C9A24B] hover:brightness-105 disabled:opacity-60 text-[#0A2E23] text-xs font-extrabold inline-flex items-center gap-2 shadow-md cursor-pointer transition-all"
                  >
                    {isUploadingGalleryVideo ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CloudUpload className="w-4 h-4" />
                    )}
                    <span>
                      {isUploadingGalleryVideo
                        ? `Menyimpan Video (${galleryVideoUploadPct}%)...`
                        : 'Simpan & Pakai Video Galeri Ini'}
                    </span>
                  </button>

                  {!isUploadingGalleryVideo && (
                    <button
                      type="button"
                      onClick={() => setOptimizedGalleryVideo(null)}
                      className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#08221A] hover:bg-[#103D2F] border border-[#C9A24B]/35 text-[#F7F3EA]/80 text-xs font-semibold cursor-pointer"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* BAGIAN F: VIDEO PREWEDDING YOUTUBE (OPSIONAL)                      */}
      {/* ================================================================== */}
      <div className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/45 p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#154837] border border-[#C9A24B]/45 flex items-center justify-center shrink-0">
            <Youtube className="w-5 h-5 text-[#E7C97E]" />
          </div>
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#F7F3EA]">
              Video Prewedding YouTube (Opsional)
            </h3>
            <p className="text-xs text-[#F7F3EA]/75">
              Tempel tautan video YouTube jika ingin menampilkan video prewedding.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#E7C97E]">
              Judul Video Prewedding
            </label>
            <input
              type="text"
              value={draft.preweddingVideo.title}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  preweddingVideo: { ...prev.preweddingVideo, title: e.target.value },
                }))
              }
              className="w-full min-h-[48px] rounded-xl bg-[#072018] border border-[#C9A24B]/35 px-3.5 py-2 text-sm text-[#F7F3EA] focus:outline-none focus:border-[#E7C97E]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#E7C97E]">
              Tautan YouTube Prewedding
            </label>
            <input
              type="url"
              value={draft.preweddingVideo.youtubeUrl}
              onChange={(e) => {
                const raw = e.target.value;
                const parsedEmbed = parseYouTubeEmbedUrl(raw);
                onChange((prev) => ({
                  ...prev,
                  preweddingVideo: {
                    ...prev.preweddingVideo,
                    youtubeUrl: raw,
                    youtubeEmbedUrl: parsedEmbed || prev.preweddingVideo.youtubeEmbedUrl,
                  },
                }));
              }}
              placeholder="https://youtu.be/... atau https://youtube.com/watch?v=..."
              className="w-full min-h-[48px] rounded-xl bg-[#072018] border border-[#C9A24B]/35 px-3.5 py-2 text-sm text-[#F7F3EA] placeholder:text-[#F7F3EA]/35 focus:outline-none focus:border-[#E7C97E]"
            />
          </div>
        </div>

        {ytVideoId ? (
          <div className="flex items-center gap-2 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Tautan YouTube sudah benar dan siap diputar di halaman undangan.</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Tautan YouTube belum sesuai. Tempel alamat video YouTube yang lengkap.</span>
          </div>
        )}

        {ytEmbedPreview && (
          <div className="rounded-xl overflow-hidden border border-[#C9A24B]/45 bg-[#061812] aspect-video max-w-[520px]">
            <iframe
              title="Pratinjau Video Prewedding"
              src={ytEmbedPreview}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        )}
      </div>
    </div>
  );
}
