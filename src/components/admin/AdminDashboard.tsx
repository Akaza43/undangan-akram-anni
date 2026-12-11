import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  LogOut,
  MessageSquareHeart,
  Palette,
  Save,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  splitWeddingDataForFirestore,
  type WeddingData,
} from '../../data/weddingData';
import { useWeddingConfig } from '../../context/WeddingConfigContext';
import { formatFirestoreErrorIndonesian, saveWeddingSettings } from '../../firebase';
import {
  DEFAULT_LUXURY_THEME,
  applyLuxuryThemeToDocument,
  type LuxuryThemeConfig,
} from '../../utils/luxuryThemeEngine';
import {
  estimateJsonSizeKB,
  parseYouTubeEmbedUrl,
} from '../../utils/weddingHelpers';
import { ToastBanner, type ToastMessage } from '../EditorialPrimitives';
import { AdminPinGate } from './AdminPinGate';
import { signOutAdmin, watchAdminSession } from '../../adminAuth';
import { AdminGuestLinkTab } from './AdminGuestLinkTab';
import { AdminEventDataTab } from './AdminEventDataTab';
import { AdminPhotoVideoTab } from './AdminPhotoVideoTab';
import { AdminLuxuryThemeTab } from './AdminLuxuryThemeTab';
import { AdminWishesModerationTab } from './AdminWishesModerationTab';
import { AdminReadinessModal } from './AdminReadinessModal';

type AdminTabId = 'wa' | 'acara' | 'foto' | 'warna' | 'ucapan';

interface AdminDashboardProps {
  onViewWebsite: () => void;
}

export function AdminDashboard({ onViewWebsite }: AdminDashboardProps) {
  const { config, isSynced, applyLocalOverride } = useWeddingConfig();

  // null = still checking whether the admin is already logged in (Firebase login).
  const [unlocked, setUnlocked] = useState<boolean | null>(null);

  useEffect(() => watchAdminSession(setUnlocked), []);

  const [activeTab, setActiveTab] = useState<AdminTabId>('wa');
  const [draft, setDraft] = useState<WeddingData>(config);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [showReadinessModal, setShowReadinessModal] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isDirty) {
      setDraft(config);
    }
  }, [config, isDirty]);

  // Live preview the theme currently selected in Admin, and restore saved config theme on unmount
  useEffect(() => {
    applyLuxuryThemeToDocument(draft.themeConfig || DEFAULT_LUXURY_THEME);
    return () => {
      applyLuxuryThemeToDocument(config.themeConfig || DEFAULT_LUXURY_THEME);
    };
  }, [draft.themeConfig, config.themeConfig]);

  // Warn before closing/refreshing the tab while there are unsaved edits.
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const confirmLeaveIfDirty = (): boolean =>
    !isDirty ||
    window.confirm(
      'Ada perubahan yang belum disimpan. Tekan "Batal" lalu "Simpan Semua Perubahan" agar tidak hilang, atau "OK" untuk keluar tanpa menyimpan.'
    );

  const handleViewWebsite = () => {
    if (confirmLeaveIfDirty()) onViewWebsite();
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, type });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3800);
  }, []);

  const updateDraft = useCallback((updater: (prev: WeddingData) => WeddingData) => {
    setDraft((prev) => updater(prev));
    setIsDirty(true);
    setJustSaved(false);
  }, []);

  const handleLock = () => {
    if (!confirmLeaveIfDirty()) return;
    setIsDirty(false);
    void signOutAdmin().catch(() => undefined);
  };

  const persistWeddingData = async (
    candidateData: WeddingData,
    successToastMessage: string
  ) => {
    const { mediaDoc: checkMedia } = splitWeddingDataForFirestore(candidateData);
    const mediaSizeKB = estimateJsonSizeKB(checkMedia);

    if (mediaSizeKB > 980) {
      showToast(
        'Ukuran seluruh foto terlalu besar. Kembalikan 1–2 foto ke foto awal atau pilih foto yang lebih ringan, lalu simpan lagi.',
        'error'
      );
      return;
    }

    setIsSaving(true);
    try {
      const parsedYtEmbed =
        parseYouTubeEmbedUrl(candidateData.preweddingVideo.youtubeUrl) ||
        candidateData.preweddingVideo.youtubeEmbedUrl;

      const nextData: WeddingData = {
        ...candidateData,
        preweddingVideo: {
          ...candidateData.preweddingVideo,
          youtubeEmbedUrl: parsedYtEmbed,
        },
        events: candidateData.events.map((ev, idx) => ({
          ...ev,
          number: String(idx + 1).padStart(2, '0'),
        })),
        loveStory: candidateData.loveStory.map((st, idx) => ({
          ...st,
          chapter: String(idx + 1).padStart(2, '0'),
        })),
      };

      const { textDoc, mediaDoc } = splitWeddingDataForFirestore(nextData);
      const mediaRecord = mediaDoc as unknown as Record<string, unknown>;
      applyLocalOverride(textDoc, mediaRecord);
      applyLuxuryThemeToDocument(nextData.themeConfig);
      await saveWeddingSettings(textDoc, mediaRecord);
      setDraft(nextData);
      setIsDirty(false);
      setJustSaved(true);
      showToast(successToastMessage);
    } catch (err) {
      console.error('Failed to save wedding settings:', err);
      showToast(formatFirestoreErrorIndonesian(err), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAll = async () => {
    if (isSaving) return;
    await persistWeddingData(draft, 'Semua Teks Tersimpan Permanen ✓');
  };

  const handleSaveTheme = async (themeToSave: LuxuryThemeConfig) => {
    const nextData: WeddingData = {
      ...draft,
      luxuryTheme: themeToSave.presetId,
      themeConfig: { ...themeToSave },
    };
    await persistWeddingData(
      nextData,
      'Tema Warna Tersimpan Permanen ✓ Seluruh undangan langsung berubah.'
    );
  };

  const handleResetTheme = async () => {
    const nextData: WeddingData = {
      ...draft,
      luxuryTheme: DEFAULT_LUXURY_THEME.presetId,
      themeConfig: { ...DEFAULT_LUXURY_THEME },
    };
    await persistWeddingData(
      nextData,
      'Warna undangan berhasil dikembalikan ke Tema Utama (Merah Marun & Emas) ✓'
    );
  };

  if (unlocked === null) {
    return (
      <div
        role="status"
        aria-label="Memeriksa login admin"
        className="min-h-[100dvh] w-full bg-[#081A14] flex items-center justify-center"
      >
        <Loader2 className="w-7 h-7 animate-spin text-[#E7C97E]" aria-hidden="true" />
      </div>
    );
  }

  if (!unlocked) {
    return (
      <AdminPinGate
        coupleShort={config.coupleShort}
        monogram={config.monogram}
        onViewWebsite={onViewWebsite}
      />
    );
  }

  const tabs: { id: AdminTabId; label: string; icon: React.ReactNode }[] = [
    {
      id: 'wa',
      label: '1. Kirim Undangan WA',
      icon: <Send className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'acara',
      label: '2. Edit Data Acara',
      icon: <Calendar className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'foto',
      label: '3. Ganti Foto Full',
      icon: <ImageIcon className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'warna',
      label: '4. Warna Mewah',
      icon: <Palette className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'ucapan',
      label: '5. Ucapan Tamu',
      icon: <MessageSquareHeart className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <div className="admin-selectable min-h-[100dvh] w-full bg-[#081C15] text-[#F7F3EA] pb-32">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 bg-[#0A2E23]/95 border-b border-[#C9A24B]/45 shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5">
          <div className="min-w-0 flex-1 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#113D2F] border border-[#C9A24B]/65 flex items-center justify-center shrink-0">
              <span className="font-serif text-sm font-bold text-[#E7C97E]">
                {draft.monogram}
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-[11px] font-sans font-semibold tracking-wider uppercase text-[#E7C97E] truncate">
                  Pengelola Undangan
                </p>
                {justSaved && !isDirty && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-300/60 text-emerald-200 text-[11px] font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Semua Teks Tersimpan Permanen ✓</span>
                  </span>
                )}
              </div>
              <h1 className="font-serif text-lg sm:text-xl font-semibold text-[#F7F3EA] truncate leading-tight">
                {draft.coupleShort}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto sm:shrink-0">
            <button
              type="button"
              onClick={() => setShowReadinessModal(true)}
              className="flex-1 sm:flex-none justify-center min-h-[44px] px-3 py-2 rounded-xl bg-[#113D2F] hover:bg-[#195341] border border-[#E7C97E]/65 text-[#E7C97E] text-xs font-extrabold tracking-wide inline-flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Cek Kesiapan Undangan</span>
            </button>
            <button
              type="button"
              onClick={handleViewWebsite}
              className="flex-1 sm:flex-none justify-center min-h-[44px] px-3 py-2 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] hover:brightness-105 text-[#0A2E23] text-xs font-extrabold tracking-wide inline-flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span>Lihat Undangan</span>
            </button>
            <button
              type="button"
              onClick={handleLock}
              title="Kunci Halaman Pengelola"
              aria-label="Kunci Halaman Pengelola"
              className="shrink-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#113D2F] hover:bg-[#19503E] border border-[#C9A24B]/35 text-[#E7C97E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Kunci</span>
            </button>
          </div>
        </div>

        {/* 5 Large Easy-to-Tap Top Tabs */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-3">
          {/* On phones the tabs are one swipeable row, so the sticky header stays short
              and leaves most of the screen for the form being edited. */}
          <nav
            aria-label="Menu Pengelola Undangan"
            className="flex overflow-x-auto no-scrollbar gap-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-3 lg:grid-cols-5 sm:overflow-visible"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={(e) => {
                    setActiveTab(tab.id);
                    e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
                    window.scrollTo({ top: 0, behavior: 'auto' });
                  }}
                  className={`shrink-0 whitespace-nowrap sm:whitespace-normal min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-2 text-center border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#E7C97E] text-[#0A2E23] border-[#FFF5D6] shadow-md'
                      : 'bg-[#0D3528] text-[#F7F3EA]/90 border-[#C9A24B]/35 hover:border-[#C9A24B]/70 hover:text-[#F7F3EA]'
                  }`}
                >
                  {tab.icon}
                  <span className="leading-tight">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {activeTab === 'wa' && (
          <AdminGuestLinkTab draft={draft} onChange={updateDraft} onNotify={showToast} />
        )}

        {activeTab === 'acara' && (
          <AdminEventDataTab draft={draft} onChange={updateDraft} />
        )}

        {activeTab === 'foto' && (
          <AdminPhotoVideoTab draft={draft} onChange={updateDraft} onNotify={showToast} />
        )}

        {activeTab === 'warna' && (
          <AdminLuxuryThemeTab
            draft={draft}
            onChange={updateDraft}
            onSaveTheme={handleSaveTheme}
            onResetTheme={handleResetTheme}
            onNotify={showToast}
          />
        )}

        {activeTab === 'ucapan' && <AdminWishesModerationTab onNotify={showToast} />}
      </main>

      {/* Sticky Bottom Save Action Bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-[#081C15]/95 border-t border-[#C9A24B]/50 px-4 py-3 shadow-[0_-12px_36px_rgba(0,0,0,0.55)]">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#F7F3EA]/85 hidden sm:flex items-center gap-2">
            {isDirty ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-300/60 text-amber-200 font-bold">
                Ada perubahan yang belum disimpan
              </span>
            ) : justSaved ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-300/60 text-emerald-200 font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Semua Teks Tersimpan Permanen ✓</span>
              </span>
            ) : (
              <span>
                {isSynced
                  ? 'Semua data undangan sudah terhubung permanen.'
                  : 'Sedang menyambungkan data undangan...'}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveAll}
            className="w-full sm:w-auto min-h-[48px] px-7 py-3 rounded-full bg-gradient-to-r from-[#C9A24B] via-[#E7C97E] to-[#C9A24B] hover:brightness-105 disabled:opacity-65 text-[#0A2E23] font-sans text-xs font-extrabold tracking-[0.12em] uppercase inline-flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(0,0,0,0.5)] cursor-pointer transition-all active:scale-[0.98]"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Sedang Menyimpan...</span>
              </>
            ) : justSaved && !isDirty ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Semua Teks Tersimpan Permanen ✓</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Simpan Semua Perubahan</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Self-Diagnostic Modal: Cek Kesiapan Undangan */}
      <AdminReadinessModal
        isOpen={showReadinessModal}
        onClose={() => setShowReadinessModal(false)}
        draft={draft}
      />

      {/* Global Toast Notification */}
      <ToastBanner toast={toast} raised />
    </div>
  );
}
