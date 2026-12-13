import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Bot,
  CalendarHeart,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Film,
  Gift,
  Heart,
  Image as ImageIcon,
  Images,
  Lock,
  LogOut,
  MessageSquareHeart,
  Palette,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Video,
} from 'lucide-react';
import { useWeddingDataActions } from '../context/WeddingDataContext';
import {
  CinematicColorGrade,
  CinematicSlideItem,
  DEFAULT_WEDDING_SETTINGS,
  GENERATED_ASSETS,
  SCENERY_ASSETS,
  WeddingSettings,
} from '../data/weddingData';
import { isValidAdminPin } from '../lib/adminPin';
import { optimizeImageToWebP } from '../lib/imageProcessor';
import {
  applyWeddingThemeToDocument,
  resolveWeddingTheme,
  WeddingThemeId,
} from '../lib/themes';
import { AdminGuestsTab } from './admin/AdminGuestsTab';
import {
  AdminAccordionCard,
  AdminTextArea,
  AdminTextInput,
  AudioUploadField,
  PhotoUploadField,
  VideoUploadField,
} from './admin/AdminMediaFields';
import { AdminQaBotTab } from './admin/AdminQaBotTab';
import { AdminThemeTab } from './admin/AdminThemeTab';
import { AdminWishesRsvpTab } from './admin/AdminWishesRsvpTab';

const ADMIN_SESSION_KEY = 'akram_anni_admin_pin_ok';

type AdminTabId = 'content' | 'guests' | 'theme' | 'wishes' | 'audit';
type SectionGroupId =
  | 'cover'
  | 'couple'
  | 'events'
  | 'gallery'
  | 'streaming'
  | 'gift'
  | 'closing';

function moveArrayItem<T>(list: T[], fromIdx: number, toIdx: number): T[] {
  if (toIdx < 0 || toIdx >= list.length || fromIdx === toIdx) return list;
  const copy = [...list];
  const [picked] = copy.splice(fromIdx, 1);
  copy.splice(toIdx, 0, picked);
  return copy;
}

function extractYoutubeVideoIdPreview(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : null;
    }
    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{6,15}$/.test(vParam)) return vParam;
      const seg = parsed.pathname.split('/').filter(Boolean);
      if (seg.length >= 2 && ['embed', 'live', 'shorts'].includes(seg[0])) {
        return /^[a-zA-Z0-9_-]{6,15}$/.test(seg[1]) ? seg[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function toDatetimeLocalValue(isoString: string): string {
  if (!isoString) return '2027-04-19T08:00';
  const match = isoString.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
  return match ? match[1] : '2027-04-19T08:00';
}

function fromDatetimeLocalValue(localVal: string): string {
  if (!localVal) return DEFAULT_WEDDING_SETTINGS.eventIsoDate;
  return `${localVal}:00+08:00`;
}

export function AdminPanel({ onClose }: { onClose: () => void }) {
  const { settings, saveWeddingSettings } = useWeddingDataActions();

  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTabId>('content');
  const [openSection, setOpenSection] = useState<SectionGroupId | null>(null);
  const [draft, setDraft] = useState<WeddingSettings>(settings);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveProgressText, setSaveProgressText] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [batchTarget, setBatchTarget] = useState<
    'wide' | 'strip' | 'cinematic' | 'lovestory' | null
  >(null);
  const [batchProgress, setBatchProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const isBatchUploading = batchTarget !== null;
  const [isSavingTheme, setIsSavingTheme] = useState(false);
  const [themeSuccessMsg, setThemeSuccessMsg] = useState('');
  const [themeErrorMsg, setThemeErrorMsg] = useState('');

  // Sinkronkan draft bila data awal selesai dimuat dari Firebase dan admin belum mulai mengedit
  useEffect(() => {
    if (!hasUnsavedChanges) {
      setDraft(settings);
    }
  }, [settings, hasUnsavedChanges]);

  const updateDraft = (updater: (prev: WeddingSettings) => WeddingSettings) => {
    setDraft((prev) => updater(prev));
    setHasUnsavedChanges(true);
    setSaveSuccess(false);
    setSaveError('');
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = pinInput.trim();
    if (!(await isValidAdminPin(trimmed))) {
      setPinError('Kode PIN tidak sesuai. Silakan periksa kembali PIN Anda.');
      return;
    }
    setPinError('');
    try {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    } catch {
      // Abaikan jika sessionStorage diblokir
    }
    setIsUnlocked(true);
  };

  const handleLockSession = () => {
    try {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Abaikan
    }
    setPinInput('');
    setIsUnlocked(false);
  };

  const handleSaveChanges = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveError('');
    setSaveSuccess(false);
    setSaveProgressText('Menyiapkan perubahan...');

    try {
      await saveWeddingSettings(draft, (done, total) => {
        if (total > 0) {
          setSaveProgressText(`Mengunggah media ${done} dari ${total}...`);
        }
      });
      setHasUnsavedChanges(false);
      setSaveSuccess(true);
      setSaveProgressText('');
      window.setTimeout(() => {
        setSaveSuccess(false);
      }, 4500);
    } catch (err) {
      setSaveError(
        err instanceof Error && err.message === 'offline'
          ? 'Tidak ada koneksi internet. Sambungkan internet lalu tekan Simpan lagi.'
          : 'Gagal menyimpan ke server. Periksa koneksi internet Anda lalu coba kembali.'
      );
      setSaveProgressText('');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectTheme = async (themeId: WeddingThemeId) => {
    if (isSavingTheme) return;
    const chosenTheme = resolveWeddingTheme(themeId);
    setThemeErrorMsg('');
    setThemeSuccessMsg('');
    setIsSavingTheme(true);

    applyWeddingThemeToDocument(themeId);
    setDraft((prev) => ({ ...prev, themeId }));

    try {
      await saveWeddingSettings({ ...settings, themeId });
      setThemeSuccessMsg(
        `Tema "${chosenTheme.name}" berhasil diaktifkan untuk semua tamu!`
      );
      window.setTimeout(() => {
        setThemeSuccessMsg('');
      }, 4200);
    } catch (err) {
      setThemeErrorMsg(
        err instanceof Error && err.message === 'offline'
          ? 'Tidak ada koneksi internet. Sambungkan internet lalu pilih ulang warna tema.'
          : 'Gagal menyimpan tema ke server. Periksa koneksi internet Anda lalu coba kembali.'
      );
    } finally {
      setIsSavingTheme(false);
    }
  };

  const handleBatchAddGalleryWide = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setBatchTarget('wide');
    setBatchProgress({ done: 0, total: files.length });
    setSaveError('');
    try {
      const addedItems: WeddingSettings['galleryWide'] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const { dataUrl } = await optimizeImageToWebP(file, {
          maxDimension: 1440,
          quality: 0.88,
        });
        const cleanLabel = file.name.replace(/\.[^.]+$/, '') || 'Momen Bahagia';
        addedItems.push({
          id: `wide-${Date.now()}-${i}`,
          src: dataUrl,
          alt: `${draft.coupleShort} - ${cleanLabel}`,
          caption: cleanLabel,
          fitMode: 'auto',
        });
        setBatchProgress({ done: i + 1, total: files.length });
      }
      updateDraft((prev) => ({
        ...prev,
        galleryWide: [...prev.galleryWide, ...addedItems],
      }));
    } catch {
      setSaveError(
        'Sebagian foto utama gagal diproses. Coba pilih ulang foto Anda.'
      );
    } finally {
      setBatchTarget(null);
      setBatchProgress(null);
    }
  };

  const handleBatchAddGalleryStrip = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setBatchTarget('strip');
    setBatchProgress({ done: 0, total: files.length });
    setSaveError('');
    try {
      const addedItems: WeddingSettings['galleryPortraitGrid'] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const { dataUrl } = await optimizeImageToWebP(file, {
          maxDimension: 1440,
          quality: 0.88,
        });
        const cleanLabel = file.name.replace(/\.[^.]+$/, '') || 'Momen Bahagia';
        addedItems.push({
          id: `grid-${Date.now()}-${i}`,
          src: dataUrl,
          alt: `${draft.coupleShort} - ${cleanLabel}`,
          caption: cleanLabel,
          imgClass: 'object-top',
          fitMode: 'auto',
        });
        setBatchProgress({ done: i + 1, total: files.length });
      }
      updateDraft((prev) => ({
        ...prev,
        galleryPortraitGrid: [...prev.galleryPortraitGrid, ...addedItems],
      }));
    } catch {
      setSaveError(
        'Sebagian foto galeri gagal diproses. Coba pilih ulang foto Anda.'
      );
    } finally {
      setBatchTarget(null);
      setBatchProgress(null);
    }
  };

  const handleBatchAddCinematicSlides = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setBatchTarget('cinematic');
    setBatchProgress({ done: 0, total: files.length });
    setSaveError('');
    try {
      const addedSlides: CinematicSlideItem[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const { dataUrl } = await optimizeImageToWebP(file, {
          maxDimension: 1920,
          quality: 0.88,
        });
        const cleanLabel =
          file.name.replace(/\.[^.]+$/, '') || `Momen Cinematic ${i + 1}`;
        addedSlides.push({
          id: `cin-${Date.now()}-${i}`,
          src: dataUrl,
          alt: `${draft.coupleShort} - ${cleanLabel}`,
          phase: i < 2 ? 'smooth' : 'montage',
          grade: 'warm',
          fitMode: 'cover',
          objectPos: 'object-top',
        });
        setBatchProgress({ done: i + 1, total: files.length });
      }
      updateDraft((prev) => ({
        ...prev,
        cinematic: {
          ...prev.cinematic,
          slides: [
            ...(prev.cinematic.slides ??
              DEFAULT_WEDDING_SETTINGS.cinematic.slides ??
              []),
            ...addedSlides,
          ],
        },
      }));
    } catch {
      setSaveError(
        'Sebagian foto Cinematic gagal diproses. Coba pilih ulang foto Anda.'
      );
    } finally {
      setBatchTarget(null);
      setBatchProgress(null);
    }
  };

  const handleBatchAddLoveStorySlides = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setBatchTarget('lovestory');
    setBatchProgress({ done: 0, total: files.length });
    setSaveError('');
    try {
      const addedSlides: WeddingSettings['loveStorySlides'] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const { dataUrl } = await optimizeImageToWebP(file, {
          maxDimension: 1440,
          quality: 0.88,
        });
        const cleanLabel = file.name.replace(/\.[^.]+$/, '') || 'Momen Cinta';
        addedSlides.push({
          id: `story-photo-${Date.now()}-${i}`,
          src: dataUrl,
          alt: `${draft.coupleShort} - ${cleanLabel}`,
          label: cleanLabel,
          fitMode: 'auto',
        });
        setBatchProgress({ done: i + 1, total: files.length });
      }
      updateDraft((prev) => ({
        ...prev,
        loveStorySlides: [...prev.loveStorySlides, ...addedSlides],
      }));
    } catch {
      setSaveError(
        'Sebagian foto Love Story gagal diproses. Coba pilih ulang foto Anda.'
      );
    } finally {
      setBatchTarget(null);
      setBatchProgress(null);
    }
  };

  const toggleSection = (id: SectionGroupId) => {
    setOpenSection((prev) => (prev === id ? null : id));
  };

  const showFloatingSaveBar =
    activeTab === 'content' &&
    (hasUnsavedChanges || isSaving || saveSuccess || Boolean(saveError));

  // ================= LAYAR KUNCI PIN ADMIN =================
  if (!isUnlocked) {
    return (
      <div className="min-h-[100dvh] w-full bg-[#f8f5f0] flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-[390px] bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-6 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#68131d]/10 text-[#68131d] flex items-center justify-center">
            <Lock className="w-6 h-6" aria-hidden="true" />
          </div>

          <div>
            <h1 className="font-playfair text-[23px] font-bold text-[#241412]">
              Masuk Panel Admin
            </h1>
            <p className="text-[13px] text-[#705e56] mt-1 leading-relaxed">
              Masukkan 6 digit PIN pengelola untuk mengatur isi, tamu, dan tema undangan.
            </p>
          </div>

          <form onSubmit={handlePinSubmit} className="space-y-4 text-left" noValidate>
            <div>
              <label
                htmlFor="admin-pin-input"
                className="block text-[13px] font-semibold text-[#2e1b18] mb-1.5"
              >
                Kode PIN Admin
              </label>
              <div className="relative">
                <input
                  id="admin-pin-input"
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value.replace(/\D/g, ''));
                    setPinError('');
                  }}
                  placeholder="• • • • • •"
                  className="w-full h-12 rounded-xl border border-[#dfd5ca] bg-[#fcfbf9] px-4 pr-12 text-center text-[21px] font-bold tracking-[0.38em] tabular-nums text-[#241412] placeholder:text-[#bfaea5] placeholder:tracking-[0.25em] focus:outline-none focus:bg-white focus:border-[#68131d] focus:ring-2 focus:ring-[#68131d]/12"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  aria-label={showPin ? 'Sembunyikan PIN' : 'Lihat PIN'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg text-[#75625b] hover:bg-[#f2ece4] flex items-center justify-center cursor-pointer"
                >
                  {showPin ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {pinError && (
              <p
                role="alert"
                className="flex items-center gap-2 rounded-xl bg-[#fef2f2] border border-[#fecaca] px-3 py-2.5 text-[12.5px] font-medium text-[#991b1b]"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{pinError}</span>
              </p>
            )}

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#68131d] hover:bg-[#7d1824] active:scale-[0.98] text-white text-sm font-semibold shadow-xs transition-all cursor-pointer"
            >
              Buka Panel Admin
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full h-11 rounded-xl bg-[#f8f5f0] hover:bg-[#efe8de] border border-[#ece3d9] text-[#4d3732] text-[13.5px] font-medium transition-colors cursor-pointer"
            >
              Kembali ke Undangan
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ================= PANEL ADMIN UTAMA =================
  return (
    <div
      className={`min-h-[100dvh] w-full overflow-x-clip bg-[#f8f5f0] text-[#241412] font-sans ${
        showFloatingSaveBar ? 'pb-40' : 'pb-24'
      }`}
    >
      {/* Header Atas Bersih & Anti-Terpotong */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#eadfd5]">
        <div className="max-w-3xl mx-auto h-14 px-4 flex items-center justify-between gap-2">
          <h1 className="font-playfair text-[17px] sm:text-[19px] font-bold text-[#68131d] whitespace-nowrap">
            Admin Undangan
          </h1>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3 rounded-xl bg-[#68131d] hover:bg-[#7d1824] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shadow-xs cursor-pointer transition-colors"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Lihat Web</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveTab((prev) => (prev === 'audit' ? 'content' : 'audit'))
              }
              aria-label="Bot Uji Sistem & Audit"
              aria-pressed={activeTab === 'audit'}
              title="Bot Uji Sistem & Audit"
              className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                activeTab === 'audit'
                  ? 'bg-[#68131d] text-white border-[#68131d]'
                  : 'bg-[#fcfbf9] text-[#5e4b45] border-[#dfd5ca] hover:bg-[#f4ede4]'
              }`}
            >
              <Bot className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleLockSession}
              aria-label="Kunci dan keluar Admin"
              title="Keluar & Kunci Panel"
              className="w-9 h-9 rounded-xl border border-[#dfd5ca] bg-[#fcfbf9] hover:bg-[#f4ede4] text-[#5e4b45] flex items-center justify-center transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-4">
        {/* TAB 1: EDIT 100% SEMUA TULISAN, FOTO, VIDEO & MUSIK (7 ACCORDION TERTUTUP DEFAULT) */}
        {activeTab === 'content' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-playfair text-[18px] font-bold text-[#241412] leading-snug">
                  Edit Isi &amp; Foto Undangan
                </h2>
                <p className="text-[13px] text-[#705e56] mt-0.5 leading-relaxed">
                  Pilih salah satu bagian di bawah ini untuk mengubah teks, foto, video, atau musik latar.
                </p>
              </div>
            </div>

            {/* 1. SAMPUL & PEMBUKA */}
            <AdminAccordionCard
              icon={<ImageIcon className="w-5 h-5" />}
              title="Sampul & Pembuka"
              description="Foto sampul depan, nama pasangan, tanggal acara, dan ayat Al-Qur'an"
              isOpen={openSection === 'cover'}
              onToggle={() => toggleSection('cover')}
            >
              <AdminTextInput
                label="Nama Pasangan (Tampil di Sampul & Penutup)"
                value={draft.coupleShort}
                onChange={(val) =>
                  updateDraft((prev) => ({ ...prev, coupleShort: val }))
                }
                placeholder="Akram & Anni Mujahida"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <AdminTextInput
                  label="Judul Kecil Atas"
                  value={draft.openingKicker}
                  onChange={(val) =>
                    updateDraft((prev) => ({ ...prev, openingKicker: val }))
                  }
                  placeholder="THE WEDDING OF"
                />
                <AdminTextInput
                  label="Tulisan Tombol Sampul"
                  value={draft.openingButtonText}
                  onChange={(val) =>
                    updateDraft((prev) => ({ ...prev, openingButtonText: val }))
                  }
                  placeholder="Buka Undangan"
                />
              </div>

              <AdminTextInput
                label="Kalimat Sapaan Tamu di Sampul"
                value={draft.openingGreeting}
                onChange={(val) =>
                  updateDraft((prev) => ({ ...prev, openingGreeting: val }))
                }
                placeholder="Kepada Yth. Bapak/Ibu/Saudara/i"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <AdminTextInput
                  label="Tanggal Acara Tampil"
                  value={draft.dateDisplay}
                  onChange={(val) =>
                    updateDraft((prev) => ({ ...prev, dateDisplay: val }))
                  }
                  placeholder="Senin, 19 April 2027"
                />
                <AdminTextInput
                  label="Tanggal & Jam Hitung Mundur"
                  type="datetime-local"
                  value={toDatetimeLocalValue(draft.eventIsoDate)}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      eventIsoDate: fromDatetimeLocalValue(val),
                    }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <PhotoUploadField
                  label="Foto Sampul Depan"
                  hint="Foto penuh saat undangan pertama kali dibuka."
                  preset="fullscreen"
                  value={draft.media.coverPhoto}
                  defaultValue={GENERATED_ASSETS.couplePortrait}
                  fitMode={draft.mediaFit?.coverPhoto ?? 'auto'}
                  onFitModeChange={(mode) =>
                    updateDraft((prev) => ({
                      ...prev,
                      mediaFit: { ...prev.mediaFit, coverPhoto: mode },
                    }))
                  }
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      media: { ...prev.media, coverPhoto: val },
                    }))
                  }
                />
                <PhotoUploadField
                  label="Foto Latar Save The Date"
                  hint="Foto di belakang ayat Al-Qur'an dan hitung mundur."
                  preset="fullscreen"
                  value={draft.media.saveTheDatePhoto}
                  defaultValue={GENERATED_ASSETS.couplePortrait}
                  fitMode={draft.mediaFit?.saveTheDatePhoto ?? 'auto'}
                  onFitModeChange={(mode) =>
                    updateDraft((prev) => ({
                      ...prev,
                      mediaFit: { ...prev.mediaFit, saveTheDatePhoto: mode },
                    }))
                  }
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      media: { ...prev.media, saveTheDatePhoto: val },
                    }))
                  }
                />
                <PhotoUploadField
                  label="Latar Pemandangan Pembuka"
                  hint="Foto pegunungan / latar belakang panggung Pembuka & Penutup."
                  preset="fullscreen"
                  value={
                    draft.media.sceneryBackdrop ||
                    SCENERY_ASSETS.mountains
                  }
                  defaultValue={SCENERY_ASSETS.mountains}
                  fitMode={draft.mediaFit?.sceneryBackdrop ?? 'cover'}
                  onFitModeChange={(mode) =>
                    updateDraft((prev) => ({
                      ...prev,
                      mediaFit: { ...prev.mediaFit, sceneryBackdrop: mode },
                    }))
                  }
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      media: { ...prev.media, sceneryBackdrop: val },
                    }))
                  }
                />
                <PhotoUploadField
                  label="Rumah Adat Bugis (Opsional)"
                  hint="Ornamen rumah adat di Pembuka, Acara, Ucapan Doa & Penutup."
                  preset="standard"
                  value={
                    draft.media.bugisHouse ||
                    SCENERY_ASSETS.bugisHouse
                  }
                  defaultValue={SCENERY_ASSETS.bugisHouse}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      media: { ...prev.media, bugisHouse: val },
                    }))
                  }
                />
              </div>

              <AdminTextInput
                label="Nama Surat Al-Qur'an"
                value={draft.quranQuote.surah}
                onChange={(val) =>
                  updateDraft((prev) => ({
                    ...prev,
                    quranQuote: { ...prev.quranQuote, surah: val },
                  }))
                }
              />

              <AdminTextArea
                label="Teks Arab Ayat"
                dir="rtl"
                rows={3}
                value={draft.quranQuote.arabic}
                onChange={(val) =>
                  updateDraft((prev) => ({
                    ...prev,
                    quranQuote: { ...prev.quranQuote, arabic: val },
                  }))
                }
              />

              <AdminTextArea
                label="Arti / Terjemahan Ayat"
                rows={3}
                value={draft.quranQuote.translation}
                onChange={(val) =>
                  updateDraft((prev) => ({
                    ...prev,
                    quranQuote: { ...prev.quranQuote, translation: val },
                  }))
                }
              />
            </AdminAccordionCard>

            {/* 2. DATA MEMPELAI */}
            <AdminAccordionCard
              icon={<Heart className="w-5 h-5" />}
              title="Data Mempelai (Akram & Anni)"
              description="Nama lengkap, nama orang tua, Instagram, dan foto kedua mempelai"
              isOpen={openSection === 'couple'}
              onToggle={() => toggleSection('couple')}
            >
              <div className="rounded-xl bg-[#fcfaf7] border border-[#e7dfd5] p-3.5 space-y-3.5">
                <h3 className="text-[14px] font-bold text-[#68131d]">
                  Mempelai Pria
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <AdminTextInput
                    label="Nama Panggilan (Di Bingkai Pembuka)"
                    value={draft.groom.shortName}
                    onChange={(val) =>
                      updateDraft((prev) => ({
                        ...prev,
                        groom: { ...prev.groom, shortName: val },
                      }))
                    }
                  />
                  <AdminTextInput
                    label="Nama Lengkap (Di Profil)"
                    value={draft.groom.fullName}
                    onChange={(val) =>
                      updateDraft((prev) => ({
                        ...prev,
                        groom: { ...prev.groom, fullName: val },
                      }))
                    }
                  />
                </div>
                <AdminTextArea
                  label="Nama Kedua Orang Tua"
                  rows={2}
                  value={draft.groom.parents}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      groom: { ...prev.groom, parents: val },
                    }))
                  }
                />
                <AdminTextInput
                  label="Tautan Instagram Mempelai Pria"
                  type="url"
                  value={draft.groom.instagramUrl}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      groom: { ...prev.groom, instagramUrl: val },
                    }))
                  }
                />
                <PhotoUploadField
                  label="Foto Mempelai Pria"
                  preset="standard"
                  value={draft.groom.portrait}
                  defaultValue={GENERATED_ASSETS.akramPortrait}
                  fitMode={draft.mediaFit?.groomPortrait ?? 'auto'}
                  onFitModeChange={(mode) =>
                    updateDraft((prev) => ({
                      ...prev,
                      mediaFit: { ...prev.mediaFit, groomPortrait: mode },
                    }))
                  }
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      groom: { ...prev.groom, portrait: val },
                    }))
                  }
                />
              </div>

              <div className="rounded-xl bg-[#fcfaf7] border border-[#e7dfd5] p-3.5 space-y-3.5">
                <h3 className="text-[14px] font-bold text-[#68131d]">
                  Mempelai Wanita
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <AdminTextInput
                    label="Nama Panggilan (Di Bingkai Pembuka)"
                    value={draft.bride.shortName}
                    onChange={(val) =>
                      updateDraft((prev) => ({
                        ...prev,
                        bride: { ...prev.bride, shortName: val },
                      }))
                    }
                  />
                  <AdminTextInput
                    label="Nama Lengkap (Di Profil)"
                    value={draft.bride.fullName}
                    onChange={(val) =>
                      updateDraft((prev) => ({
                        ...prev,
                        bride: { ...prev.bride, fullName: val },
                      }))
                    }
                  />
                </div>
                <AdminTextArea
                  label="Nama Kedua Orang Tua"
                  rows={2}
                  value={draft.bride.parents}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      bride: { ...prev.bride, parents: val },
                    }))
                  }
                />
                <AdminTextInput
                  label="Tautan Instagram Mempelai Wanita"
                  type="url"
                  value={draft.bride.instagramUrl}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      bride: { ...prev.bride, instagramUrl: val },
                    }))
                  }
                />
                <PhotoUploadField
                  label="Foto Mempelai Wanita"
                  preset="standard"
                  value={draft.bride.portrait}
                  defaultValue={GENERATED_ASSETS.anniPortrait}
                  fitMode={draft.mediaFit?.bridePortrait ?? 'auto'}
                  onFitModeChange={(mode) =>
                    updateDraft((prev) => ({
                      ...prev,
                      mediaFit: { ...prev.mediaFit, bridePortrait: mode },
                    }))
                  }
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      bride: { ...prev.bride, portrait: val },
                    }))
                  }
                />
              </div>

              <AdminTextInput
                label="Tanggal di Bawah Simbol &"
                value={draft.texts.coupleDividerDate}
                onChange={(val) =>
                  updateDraft((prev) => ({
                    ...prev,
                    texts: { ...prev.texts, coupleDividerDate: val },
                  }))
                }
                placeholder="19 . 04 . 2027"
              />
            </AdminAccordionCard>

            {/* 3. JADWAL & LOKASI ACARA */}
            <AdminAccordionCard
              icon={<CalendarHeart className="w-5 h-5" />}
              title="Jadwal & Lokasi Acara"
              description="Atur jadwal Akad Nikah, Resepsi, alamat lengkap, dan tautan Google Maps"
              isOpen={openSection === 'events'}
              onToggle={() => toggleSection('events')}
            >
              <AdminTextInput
                label="Judul Bagian Acara"
                value={draft.texts.eventHeading}
                onChange={(val) =>
                  updateDraft((prev) => ({
                    ...prev,
                    texts: { ...prev.texts, eventHeading: val },
                  }))
                }
              />

              <AdminTextArea
                label="Kalimat Pembuka Acara"
                rows={2}
                value={draft.texts.eventIntro}
                onChange={(val) =>
                  updateDraft((prev) => ({
                    ...prev,
                    texts: { ...prev.texts, eventIntro: val },
                  }))
                }
              />

              <div className="space-y-4">
                {draft.events.map((evt, idx) => (
                  <div
                    key={evt.id}
                    className="rounded-xl bg-[#fcfaf7] border border-[#e7dfd5] p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[14px] font-bold text-[#68131d]">
                        Acara {idx + 1}: {evt.title || 'Acara Baru'}
                      </h3>
                      {draft.events.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((prev) => ({
                              ...prev,
                              events: prev.events.filter((_, i) => i !== idx),
                            }))
                          }
                          className="min-h-[36px] px-2.5 rounded-lg text-[12px] font-medium text-[#9b1c1c] hover:bg-[#fee2e2] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>

                    <AdminTextInput
                      label="Nama Acara"
                      value={evt.title}
                      onChange={(val) =>
                        updateDraft((prev) => ({
                          ...prev,
                          events: prev.events.map((item, i) =>
                            i === idx ? { ...item, title: val } : item
                          ),
                        }))
                      }
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <AdminTextInput
                        label="Hari & Tanggal"
                        value={evt.dayDate}
                        onChange={(val) =>
                          updateDraft((prev) => ({
                            ...prev,
                            events: prev.events.map((item, i) =>
                              i === idx ? { ...item, dayDate: val } : item
                            ),
                          }))
                        }
                      />
                      <AdminTextInput
                        label="Jam Acara"
                        value={evt.time}
                        onChange={(val) =>
                          updateDraft((prev) => ({
                            ...prev,
                            events: prev.events.map((item, i) =>
                              i === idx ? { ...item, time: val } : item
                            ),
                          }))
                        }
                      />
                    </div>

                    <AdminTextInput
                      label="Nama Tempat / Masjid / Gedung"
                      value={evt.venue}
                      onChange={(val) =>
                        updateDraft((prev) => ({
                          ...prev,
                          events: prev.events.map((item, i) =>
                            i === idx ? { ...item, venue: val } : item
                          ),
                        }))
                      }
                    />

                    <AdminTextArea
                      label="Alamat Lengkap"
                      rows={2}
                      value={evt.address}
                      onChange={(val) =>
                        updateDraft((prev) => ({
                          ...prev,
                          events: prev.events.map((item, i) =>
                            i === idx ? { ...item, address: val } : item
                          ),
                        }))
                      }
                    />

                    <AdminTextInput
                      label="Tautan Google Maps"
                      type="url"
                      value={evt.mapUrl}
                      onChange={(val) =>
                        updateDraft((prev) => ({
                          ...prev,
                          events: prev.events.map((item, i) =>
                            i === idx ? { ...item, mapUrl: val } : item
                          ),
                        }))
                      }
                    />
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    updateDraft((prev) => ({
                      ...prev,
                      events: [
                        ...prev.events,
                        {
                          id: `event-${Date.now()}`,
                          title: 'SYUKURAN / MAPPACCI',
                          dayDate: 'MINGGU, 18 APRIL 2027',
                          time: '19.00 – 21.00 WITA',
                          venue: 'Kediaman Mempelai',
                          address:
                            'Kabba, Kec. Minasatene, Kabupaten Pangkajene dan Kepulauan, Sulawesi Selatan 90613',
                          mapUrl:
                            'https://www.google.com/maps/search/?api=1&query=4HHR%2BGVF%2C+Kabba%2C+Kec.+Minasatene%2C+Kabupaten+Pangkajene+Dan+Kepulauan%2C+Sulawesi+Selatan+90613',
                        },
                      ],
                    }))
                  }
                  className="w-full min-h-[44px] rounded-xl border border-dashed border-[#c9b7a4] bg-[#fcfaf7] hover:bg-[#f4ede4] text-[#68131d] text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Tambah Rangkaian Acara</span>
                </button>
              </div>
            </AdminAccordionCard>

            {/* 4. GALERI FOTO & CINEMATIC */}
            <AdminAccordionCard
              icon={<Images className="w-5 h-5" />}
              title="Galeri Foto & Cinematic"
              description="Atur foto galeri utama, foto strip berjalan, dan tayangan cinematic 9:16"
              isOpen={openSection === 'gallery'}
              onToggle={() => toggleSection('gallery')}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[14px] font-bold text-[#68131d]">
                      Foto Utama Atas ({draft.galleryWide.length})
                    </h3>
                    <p className="text-[11.5px] text-[#705e56]">
                      Bisa tambah 1 atau banyak foto sekaligus dari galeri HP.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((prev) => ({
                          ...prev,
                          galleryWide: [
                            ...prev.galleryWide,
                            {
                              id: `wide-${Date.now()}`,
                              src: GENERATED_ASSETS.couplePortrait,
                              alt: prev.coupleShort,
                              caption: 'Momen Bahagia',
                              fitMode: 'auto',
                            },
                          ],
                        }))
                      }
                      className="min-h-[36px] px-3 rounded-lg bg-[#f6f1ea] hover:bg-[#ece3d6] text-[#68131d] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Tambah Slot</span>
                    </button>
                    <label className="min-h-[36px] px-3 rounded-lg bg-[#68131d] hover:bg-[#7d1824] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {batchTarget === 'wide' && batchProgress
                          ? `Memproses ${batchProgress.done}/${batchProgress.total}...`
                          : 'Unggah Foto'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={isBatchUploading}
                        onChange={handleBatchAddGalleryWide}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                {draft.galleryWide.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#fcfbf9] border border-[#e7dfd5] p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-bold text-[#4a3631]">
                        Foto Utama #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          aria-label="Pindah ke atas"
                          onClick={() =>
                            updateDraft((prev) => ({
                              ...prev,
                              galleryWide: moveArrayItem(
                                prev.galleryWide,
                                idx,
                                idx - 1
                              ),
                            }))
                          }
                          className="w-7 h-7 rounded-lg border border-[#dfd3c5] bg-white hover:bg-[#f6f1ea] disabled:opacity-35 text-[#4a3631] flex items-center justify-center cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.galleryWide.length - 1}
                          aria-label="Pindah ke bawah"
                          onClick={() =>
                            updateDraft((prev) => ({
                              ...prev,
                              galleryWide: moveArrayItem(
                                prev.galleryWide,
                                idx,
                                idx + 1
                              ),
                            }))
                          }
                          className="w-7 h-7 rounded-lg border border-[#dfd3c5] bg-white hover:bg-[#f6f1ea] disabled:opacity-35 text-[#4a3631] flex items-center justify-center cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        {draft.galleryWide.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((prev) => ({
                                ...prev,
                                galleryWide: prev.galleryWide.filter(
                                  (_, i) => i !== idx
                                ),
                              }))
                            }
                            className="ml-1 text-[12px] font-medium text-[#9b1c1c] hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <PhotoUploadField
                      compact
                      preset="standard"
                      label="Gambar"
                      value={item.src}
                      fitMode={item.fitMode ?? 'auto'}
                      onFitModeChange={(mode) =>
                        updateDraft((prev) => ({
                          ...prev,
                          galleryWide: prev.galleryWide.map((g, i) =>
                            i === idx ? { ...g, fitMode: mode } : g
                          ),
                        }))
                      }
                      onChange={(val) =>
                        updateDraft((prev) => ({
                          ...prev,
                          galleryWide: prev.galleryWide.map((g, i) =>
                            i === idx ? { ...g, src: val } : g
                          ),
                        }))
                      }
                    />
                    <AdminTextInput
                      label="Keterangan Foto"
                      value={item.caption}
                      onChange={(val) =>
                        updateDraft((prev) => ({
                          ...prev,
                          galleryWide: prev.galleryWide.map((g, i) =>
                            i === idx ? { ...g, caption: val, alt: val } : g
                          ),
                        }))
                      }
                    />
                  </div>
                ))}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <label className="min-h-[44px] px-3 rounded-xl border border-dashed border-[#68131d]/45 bg-[#fcfaf7] hover:bg-[#f4ede4] text-[#68131d] text-[12.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors">
                    <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {batchTarget === 'wide' && batchProgress
                        ? `Memproses ${batchProgress.done}/${batchProgress.total}...`
                        : '+ Unggah Foto Utama Lagi (Bisa Banyak)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isBatchUploading}
                      onChange={handleBatchAddGalleryWide}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((prev) => ({
                        ...prev,
                        galleryWide: [
                          ...prev.galleryWide,
                          {
                            id: `wide-${Date.now()}`,
                            src: GENERATED_ASSETS.couplePortrait,
                            alt: prev.coupleShort,
                            caption: 'Momen Bahagia',
                            fitMode: 'auto',
                          },
                        ],
                      }))
                    }
                    className="min-h-[44px] px-3 rounded-xl border border-dashed border-[#c9b7a4] bg-white hover:bg-[#f6f1ea] text-[#4d3732] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Tambah Slot Foto Utama</span>
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-[#efe8de] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[14px] font-bold text-[#68131d]">
                      Foto Strip Berjalan ({draft.galleryPortraitGrid.length})
                    </h3>
                    <p className="text-[11.5px] text-[#705e56]">
                      Tambah foto sebanyak yang diinginkan untuk strip berjalan & bundaran.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((prev) => ({
                          ...prev,
                          galleryPortraitGrid: [
                            ...prev.galleryPortraitGrid,
                            {
                              id: `grid-${Date.now()}`,
                              src: GENERATED_ASSETS.couplePortrait,
                              alt: prev.coupleShort,
                              caption: 'Momen Bahagia',
                              imgClass: 'object-top',
                              fitMode: 'auto',
                            },
                          ],
                        }))
                      }
                      className="min-h-[38px] px-3 rounded-xl bg-[#f6f1ea] hover:bg-[#ece3d6] text-[#68131d] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Tambah Slot</span>
                    </button>
                    <label className="min-h-[38px] px-3.5 rounded-xl bg-[#68131d] hover:bg-[#7d1824] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {batchTarget === 'strip' && batchProgress
                          ? `Memproses ${batchProgress.done}/${batchProgress.total}...`
                          : 'Unggah Foto Galeri'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={isBatchUploading}
                        onChange={handleBatchAddGalleryStrip}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div className="space-y-3">
                  {draft.galleryPortraitGrid.map((item, idx) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#fcfbf9] border border-[#e7dfd5] p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-bold text-[#4a3631]">
                          Foto Galeri #{idx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            aria-label="Pindah ke atas"
                            onClick={() =>
                              updateDraft((prev) => ({
                                ...prev,
                                galleryPortraitGrid: moveArrayItem(
                                  prev.galleryPortraitGrid,
                                  idx,
                                  idx - 1
                                ),
                              }))
                            }
                            className="w-7 h-7 rounded-lg border border-[#dfd3c5] bg-white hover:bg-[#f6f1ea] disabled:opacity-35 text-[#4a3631] flex items-center justify-center cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={
                              idx === draft.galleryPortraitGrid.length - 1
                            }
                            aria-label="Pindah ke bawah"
                            onClick={() =>
                              updateDraft((prev) => ({
                                ...prev,
                                galleryPortraitGrid: moveArrayItem(
                                  prev.galleryPortraitGrid,
                                  idx,
                                  idx + 1
                                ),
                              }))
                            }
                            className="w-7 h-7 rounded-lg border border-[#dfd3c5] bg-white hover:bg-[#f6f1ea] disabled:opacity-35 text-[#4a3631] flex items-center justify-center cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          {draft.galleryPortraitGrid.length > 2 && (
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((prev) => ({
                                  ...prev,
                                  galleryPortraitGrid:
                                    prev.galleryPortraitGrid.filter(
                                      (_, i) => i !== idx
                                    ),
                                }))
                              }
                              className="ml-1 text-[12px] font-medium text-[#9b1c1c] hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Hapus</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <PhotoUploadField
                        compact
                        preset="standard"
                        label="Gambar"
                        value={item.src}
                        onChange={(val) =>
                          updateDraft((prev) => ({
                            ...prev,
                            galleryPortraitGrid: prev.galleryPortraitGrid.map(
                              (g, i) => (i === idx ? { ...g, src: val } : g)
                            ),
                          }))
                        }
                      />

                      <AdminTextInput
                        label="Judul Foto"
                        value={item.caption}
                        onChange={(val) =>
                          updateDraft((prev) => ({
                            ...prev,
                            galleryPortraitGrid: prev.galleryPortraitGrid.map(
                              (g, i) =>
                                i === idx ? { ...g, caption: val, alt: val } : g
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <label className="min-h-[44px] px-3 rounded-xl border border-dashed border-[#68131d]/45 bg-[#fcfaf7] hover:bg-[#f4ede4] text-[#68131d] text-[12.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors">
                    <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {batchTarget === 'strip' && batchProgress
                        ? `Memproses ${batchProgress.done}/${batchProgress.total}...`
                        : '+ Unggah Foto Galeri Lagi (Bisa Banyak)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isBatchUploading}
                      onChange={handleBatchAddGalleryStrip}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((prev) => ({
                        ...prev,
                        galleryPortraitGrid: [
                          ...prev.galleryPortraitGrid,
                          {
                            id: `grid-${Date.now()}`,
                            src: GENERATED_ASSETS.couplePortrait,
                            alt: prev.coupleShort,
                            caption: 'Momen Bahagia',
                            imgClass: 'object-top',
                            fitMode: 'auto',
                          },
                        ],
                      }))
                    }
                    className="min-h-[44px] px-3 rounded-xl border border-dashed border-[#c9b7a4] bg-white hover:bg-[#f6f1ea] text-[#4d3732] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Tambah Slot Foto Galeri</span>
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-[#efe8de] space-y-3.5">
                <div className="flex items-center gap-2">
                  <Film className="w-4 h-4 text-[#68131d]" aria-hidden="true" />
                  <h3 className="text-[14px] font-bold text-[#68131d]">
                    Tayangan Cinematic Prewedding 9:16
                  </h3>
                </div>

                <AdminTextInput
                  label="Tulisan Bawah Layar Cinematic"
                  value={draft.cinematic.bottomCaption}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      cinematic: { ...prev.cinematic, bottomCaption: val },
                    }))
                  }
                />

                {/* Pemilih Mode Tayangan Cinematic */}
                <div className="rounded-xl bg-[#fcfaf7] border border-[#e7dfd5] p-3 space-y-2">
                  <p className="text-[12.5px] font-semibold text-[#2e1b18]">
                    Mode Tayangan Layar 9:16
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((prev) => ({
                          ...prev,
                          cinematic: { ...prev.cinematic, mode: 'photos' },
                        }))
                      }
                      className={`min-h-[42px] px-3 py-2 rounded-xl border text-[12px] font-semibold transition-all cursor-pointer ${
                        (draft.cinematic.mode ?? 'photos') !== 'video'
                          ? 'bg-[#68131d] text-white border-[#68131d] shadow-xs'
                          : 'bg-white text-[#4d3732] border-[#dfd3c5] hover:bg-[#f6f1ea]'
                      }`}
                    >
                      Rangkaian Foto Cinematic
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((prev) => ({
                          ...prev,
                          cinematic: { ...prev.cinematic, mode: 'video' },
                        }))
                      }
                      className={`min-h-[42px] px-3 py-2 rounded-xl border text-[12px] font-semibold transition-all cursor-pointer ${
                        draft.cinematic.mode === 'video'
                          ? 'bg-[#68131d] text-white border-[#68131d] shadow-xs'
                          : 'bg-white text-[#4d3732] border-[#dfd3c5] hover:bg-[#f6f1ea]'
                      }`}
                    >
                      Upload / Link Video MP4
                    </button>
                  </div>
                </div>

                {draft.cinematic.mode === 'video' ? (
                  <VideoUploadField
                    value={draft.cinematic.videoUrl ?? ''}
                    fitMode={draft.cinematic.videoFitMode ?? 'auto'}
                    onFitModeChange={(mode) =>
                      updateDraft((prev) => ({
                        ...prev,
                        cinematic: { ...prev.cinematic, videoFitMode: mode },
                      }))
                    }
                    onChange={(val) =>
                      updateDraft((prev) => ({
                        ...prev,
                        cinematic: { ...prev.cinematic, videoUrl: val },
                      }))
                    }
                  />
                ) : (
                  (() => {
                    const cinematicSlides =
                      draft.cinematic.slides &&
                      draft.cinematic.slides.length > 0
                        ? draft.cinematic.slides
                        : DEFAULT_WEDDING_SETTINGS.cinematic.slides ?? [];
                    return (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[12.5px] font-bold text-[#4a3631]">
                            Daftar Foto Cinematic ({cinematicSlides.length})
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((prev) => {
                                  const currentSlides =
                                    prev.cinematic.slides &&
                                    prev.cinematic.slides.length > 0
                                      ? prev.cinematic.slides
                                      : DEFAULT_WEDDING_SETTINGS.cinematic
                                          .slides ?? [];
                                  return {
                                    ...prev,
                                    cinematic: {
                                      ...prev.cinematic,
                                      slides: [
                                        ...currentSlides,
                                        {
                                          id: `cin-${Date.now()}`,
                                          src: GENERATED_ASSETS.couplePortrait,
                                          alt: prev.coupleShort,
                                          phase: 'montage',
                                          grade: 'warm',
                                          fitMode: 'cover',
                                          objectPos: 'object-top',
                                        },
                                      ],
                                    },
                                  };
                                })
                              }
                              className="min-h-[36px] px-3 rounded-lg bg-[#f6f1ea] hover:bg-[#ece3d6] text-[#68131d] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Tambah Slot</span>
                            </button>
                            <label className="min-h-[36px] px-3 rounded-lg bg-[#68131d] hover:bg-[#7d1824] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {batchTarget === 'cinematic' && batchProgress
                                  ? `Memproses ${batchProgress.done}/${batchProgress.total}...`
                                  : 'Unggah Banyak'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                multiple
                                disabled={isBatchUploading}
                                onChange={handleBatchAddCinematicSlides}
                                className="sr-only"
                              />
                            </label>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {cinematicSlides.map((slide, idx) => (
                            <div
                              key={slide.id}
                              className="rounded-xl bg-[#fcfbf9] border border-[#e7dfd5] p-3 space-y-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[12.5px] font-bold text-[#4a3631]">
                                  Adegan #{idx + 1} ·{' '}
                                  {slide.phase === 'smooth'
                                    ? 'Fase 1 (Sinematik Mulus)'
                                    : 'Fase 2 (Fast Montage)'}
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    aria-label="Pindah ke atas"
                                    onClick={() =>
                                      updateDraft((prev) => ({
                                        ...prev,
                                        cinematic: {
                                          ...prev.cinematic,
                                          slides: moveArrayItem(
                                            cinematicSlides,
                                            idx,
                                            idx - 1
                                          ),
                                        },
                                      }))
                                    }
                                    className="w-7 h-7 rounded-lg border border-[#dfd3c5] bg-white hover:bg-[#f6f1ea] disabled:opacity-35 text-[#4a3631] flex items-center justify-center cursor-pointer"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={
                                      idx === cinematicSlides.length - 1
                                    }
                                    aria-label="Pindah ke bawah"
                                    onClick={() =>
                                      updateDraft((prev) => ({
                                        ...prev,
                                        cinematic: {
                                          ...prev.cinematic,
                                          slides: moveArrayItem(
                                            cinematicSlides,
                                            idx,
                                            idx + 1
                                          ),
                                        },
                                      }))
                                    }
                                    className="w-7 h-7 rounded-lg border border-[#dfd3c5] bg-white hover:bg-[#f6f1ea] disabled:opacity-35 text-[#4a3631] flex items-center justify-center cursor-pointer"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                  {cinematicSlides.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateDraft((prev) => ({
                                          ...prev,
                                          cinematic: {
                                            ...prev.cinematic,
                                            slides: cinematicSlides.filter(
                                              (_, i) => i !== idx
                                            ),
                                          },
                                        }))
                                      }
                                      className="ml-1 text-[12px] font-medium text-[#9b1c1c] hover:underline inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Trash2
                                        className="w-3.5 h-3.5"
                                        aria-hidden="true"
                                      />
                                      <span>Hapus</span>
                                    </button>
                                  )}
                                </div>
                              </div>

                              <PhotoUploadField
                                compact
                                preset="fullscreen"
                                label="Foto Cinematic 9:16"
                                value={slide.src}
                                fitMode={slide.fitMode ?? 'auto'}
                                onFitModeChange={(mode) =>
                                  updateDraft((prev) => ({
                                    ...prev,
                                    cinematic: {
                                      ...prev.cinematic,
                                      slides: cinematicSlides.map((s, i) =>
                                        i === idx ? { ...s, fitMode: mode } : s
                                      ),
                                    },
                                  }))
                                }
                                onChange={(val) =>
                                  updateDraft((prev) => ({
                                    ...prev,
                                    cinematic: {
                                      ...prev.cinematic,
                                      slides: cinematicSlides.map((s, i) =>
                                        i === idx ? { ...s, src: val } : s
                                      ),
                                    },
                                  }))
                                }
                              />

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div>
                                  <label className="block text-[11.5px] font-semibold text-[#4a3631] mb-1">
                                    Bagian Alur
                                  </label>
                                  <select
                                    value={slide.phase}
                                    onChange={(e) =>
                                      updateDraft((prev) => ({
                                        ...prev,
                                        cinematic: {
                                          ...prev.cinematic,
                                          slides: cinematicSlides.map((s, i) =>
                                            i === idx
                                              ? {
                                                  ...s,
                                                  phase: e.target.value as
                                                    | 'smooth'
                                                    | 'montage',
                                                }
                                              : s
                                          ),
                                        },
                                      }))
                                    }
                                    className="w-full h-10 rounded-xl border border-[#dfd5ca] bg-white px-3 text-[12.5px] text-[#241412] focus:outline-none focus:border-[#68131d]"
                                  >
                                    <option value="smooth">
                                      Fase 1 · Sinematik Mulus
                                    </option>
                                    <option value="montage">
                                      Fase 2 · Fast Montage
                                    </option>
                                  </select>
                                </div>

                                <div>
                                  <label className="block text-[11.5px] font-semibold text-[#4a3631] mb-1">
                                    Nuansa Warna Film
                                  </label>
                                  <select
                                    value={slide.grade ?? 'warm'}
                                    onChange={(e) =>
                                      updateDraft((prev) => ({
                                        ...prev,
                                        cinematic: {
                                          ...prev.cinematic,
                                          slides: cinematicSlides.map((s, i) =>
                                            i === idx
                                              ? {
                                                  ...s,
                                                  grade: e.target
                                                    .value as CinematicColorGrade,
                                                }
                                              : s
                                          ),
                                        },
                                      }))
                                    }
                                    className="w-full h-10 rounded-xl border border-[#dfd5ca] bg-white px-3 text-[12.5px] text-[#241412] focus:outline-none focus:border-[#68131d]"
                                  >
                                    <option value="warm">Hangat Klasik</option>
                                    <option value="monochrome">
                                      Hitam Putih Elegan
                                    </option>
                                    <option value="golden-detail">
                                      Kilau Emas
                                    </option>
                                    <option value="serene-warm">
                                      Lembut Penutup
                                    </option>
                                  </select>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          <label className="min-h-[44px] px-3 rounded-xl border border-dashed border-[#68131d]/45 bg-[#fcfaf7] hover:bg-[#f4ede4] text-[#68131d] text-[12.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors">
                            <Upload
                              className="w-4 h-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {batchTarget === 'cinematic' && batchProgress
                                ? `Memproses ${batchProgress.done}/${batchProgress.total}...`
                                : '+ Unggah Foto Cinematic Lagi (Bisa Banyak)'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              disabled={isBatchUploading}
                              onChange={handleBatchAddCinematicSlides}
                              className="sr-only"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((prev) => {
                                const currentSlides =
                                  prev.cinematic.slides &&
                                  prev.cinematic.slides.length > 0
                                    ? prev.cinematic.slides
                                    : DEFAULT_WEDDING_SETTINGS.cinematic
                                        .slides ?? [];
                                return {
                                  ...prev,
                                  cinematic: {
                                    ...prev.cinematic,
                                    slides: [
                                      ...currentSlides,
                                      {
                                        id: `cin-${Date.now()}`,
                                        src: GENERATED_ASSETS.couplePortrait,
                                        alt: prev.coupleShort,
                                        phase: 'montage',
                                        grade: 'warm',
                                        fitMode: 'cover',
                                        objectPos: 'object-top',
                                      },
                                    ],
                                  },
                                };
                              })
                            }
                            className="min-h-[44px] px-3 rounded-xl border border-dashed border-[#c9b7a4] bg-white hover:bg-[#f6f1ea] text-[#4d3732] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Plus
                              className="w-4 h-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Tambah Slot Cinematic</span>
                          </button>
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
            </AdminAccordionCard>

            {/* 5. LIVE STREAMING & LOVE STORY */}
            <AdminAccordionCard
              icon={<Video className="w-5 h-5" />}
              title="Live Streaming & Love Story"
              description="Tautan YouTube Live, foto 3D berputar, dan kisah perjalanan cinta"
              isOpen={openSection === 'streaming'}
              onToggle={() => toggleSection('streaming')}
            >
              <div className="space-y-3.5">
                <h3 className="text-[14px] font-bold text-[#68131d]">
                  Siaran Langsung YouTube
                </h3>
                <AdminTextInput
                  label="Tautan Video YouTube Live Streaming"
                  hint="Tempel link video, youtu.be, atau siaran langsung YouTube Anda di sini."
                  type="url"
                  value={draft.liveStreaming.streamUrl}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      liveStreaming: { ...prev.liveStreaming, streamUrl: val },
                    }))
                  }
                />
                {(() => {
                  const detectedYtId = extractYoutubeVideoIdPreview(
                    draft.liveStreaming.streamUrl
                  );
                  return detectedYtId ? (
                    <p className="text-[12px] font-medium text-[#067647] bg-[#ecfdf3] border border-[#abefc6] rounded-xl px-3 py-2 flex items-center gap-1.5">
                      <CheckCircle2
                        className="w-3.5 h-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        ID YouTube siap putar otomatis:{' '}
                        <strong>{detectedYtId}</strong>
                      </span>
                    </p>
                  ) : (
                    <p className="text-[12px] font-medium text-[#92400e] bg-[#fef3c7] border border-[#fde68a] rounded-xl px-3 py-2">
                      Masukkan tautan YouTube lengkap (contoh:
                      https://www.youtube.com/watch?v=... atau https://youtu.be/...)
                    </p>
                  );
                })()}

                <AdminTextInput
                  label="Jadwal Siaran Langsung"
                  value={draft.liveStreaming.schedule}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      liveStreaming: { ...prev.liveStreaming, schedule: val },
                    }))
                  }
                />

                <AdminTextArea
                  label="Keterangan Live Streaming"
                  rows={3}
                  value={draft.liveStreaming.description}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      liveStreaming: { ...prev.liveStreaming, description: val },
                    }))
                  }
                />
              </div>

              <div className="pt-3 border-t border-[#efe8de] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[14px] font-bold text-[#68131d]">
                      Foto 3D Berputar ({draft.loveStorySlides.length})
                    </h3>
                    <p className="text-[11.5px] text-[#705e56]">
                      Bisa tambah 1 atau banyak foto sekaligus untuk galeri 3D Love Story.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((prev) => ({
                          ...prev,
                          loveStorySlides: [
                            ...prev.loveStorySlides,
                            {
                              id: `story-photo-${Date.now()}`,
                              src: GENERATED_ASSETS.couplePortrait,
                              alt: prev.coupleShort,
                              label: 'Momen Baru',
                              fitMode: 'auto',
                            },
                          ],
                        }))
                      }
                      className="min-h-[36px] px-3 rounded-lg bg-[#f6f1ea] hover:bg-[#ece3d6] text-[#68131d] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Tambah Slot</span>
                    </button>
                    <label className="min-h-[36px] px-3 rounded-lg bg-[#68131d] hover:bg-[#7d1824] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {batchTarget === 'lovestory' && batchProgress
                          ? `Memproses ${batchProgress.done}/${batchProgress.total}...`
                          : 'Unggah Banyak'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={isBatchUploading}
                        onChange={handleBatchAddLoveStorySlides}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                {draft.loveStorySlides.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className="rounded-xl bg-[#fcfbf9] border border-[#e7dfd5] p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-bold text-[#4a3631]">
                        Foto 3D #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          aria-label="Pindah ke atas"
                          onClick={() =>
                            updateDraft((prev) => ({
                              ...prev,
                              loveStorySlides: moveArrayItem(
                                prev.loveStorySlides,
                                idx,
                                idx - 1
                              ),
                            }))
                          }
                          className="w-7 h-7 rounded-lg border border-[#dfd3c5] bg-white hover:bg-[#f6f1ea] disabled:opacity-35 text-[#4a3631] flex items-center justify-center cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.loveStorySlides.length - 1}
                          aria-label="Pindah ke bawah"
                          onClick={() =>
                            updateDraft((prev) => ({
                              ...prev,
                              loveStorySlides: moveArrayItem(
                                prev.loveStorySlides,
                                idx,
                                idx + 1
                              ),
                            }))
                          }
                          className="w-7 h-7 rounded-lg border border-[#dfd3c5] bg-white hover:bg-[#f6f1ea] disabled:opacity-35 text-[#4a3631] flex items-center justify-center cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        {draft.loveStorySlides.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((prev) => ({
                                ...prev,
                                loveStorySlides: prev.loveStorySlides.filter(
                                  (_, i) => i !== idx
                                ),
                              }))
                            }
                            className="ml-1 text-[12px] font-medium text-[#9b1c1c] hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </div>
                    <PhotoUploadField
                      compact
                      preset="standard"
                      label="Foto"
                      value={slide.src}
                      fitMode={slide.fitMode ?? 'auto'}
                      onFitModeChange={(mode) =>
                        updateDraft((prev) => ({
                          ...prev,
                          loveStorySlides: prev.loveStorySlides.map((s, i) =>
                            i === idx ? { ...s, fitMode: mode } : s
                          ),
                        }))
                      }
                      onChange={(val) =>
                        updateDraft((prev) => ({
                          ...prev,
                          loveStorySlides: prev.loveStorySlides.map((s, i) =>
                            i === idx ? { ...s, src: val } : s
                          ),
                        }))
                      }
                    />
                    <AdminTextInput
                      label="Judul Singkat"
                      value={slide.label}
                      onChange={(val) =>
                        updateDraft((prev) => ({
                          ...prev,
                          loveStorySlides: prev.loveStorySlides.map((s, i) =>
                            i === idx ? { ...s, label: val, alt: val } : s
                          ),
                        }))
                      }
                    />
                  </div>
                ))}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <label className="min-h-[44px] px-3 rounded-xl border border-dashed border-[#68131d]/45 bg-[#fcfaf7] hover:bg-[#f4ede4] text-[#68131d] text-[12.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors">
                    <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {batchTarget === 'lovestory' && batchProgress
                        ? `Memproses ${batchProgress.done}/${batchProgress.total}...`
                        : '+ Unggah Foto 3D Lagi (Bisa Banyak)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isBatchUploading}
                      onChange={handleBatchAddLoveStorySlides}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((prev) => ({
                        ...prev,
                        loveStorySlides: [
                          ...prev.loveStorySlides,
                          {
                            id: `story-photo-${Date.now()}`,
                            src: GENERATED_ASSETS.couplePortrait,
                            alt: prev.coupleShort,
                            label: 'Momen Baru',
                            fitMode: 'auto',
                          },
                        ],
                      }))
                    }
                    className="min-h-[44px] px-3 rounded-xl border border-dashed border-[#c9b7a4] bg-white hover:bg-[#f6f1ea] text-[#4d3732] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Tambah Slot Foto 3D</span>
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-[#efe8de] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-bold text-[#68131d]">
                    Kartu Cerita Cinta ({draft.loveStoryChapters.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((prev) => ({
                        ...prev,
                        loveStoryChapters: [
                          ...prev.loveStoryChapters,
                          {
                            id: `chapter-${Date.now()}`,
                            title: 'BAB BARU',
                            period: '2027',
                            story: 'Tuliskan kisah singkat di sini...',
                          },
                        ],
                      }))
                    }
                    className="min-h-[36px] px-3 rounded-lg bg-[#f6f1ea] hover:bg-[#ece3d6] text-[#68131d] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Tambah Cerita</span>
                  </button>
                </div>

                {draft.loveStoryChapters.map((chap, idx) => (
                  <div
                    key={chap.id}
                    className="rounded-xl bg-[#fcfbf9] border border-[#e7dfd5] p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-[#68131d]">
                        Kisah #{idx + 1}: {chap.title}
                      </span>
                      {draft.loveStoryChapters.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((prev) => ({
                              ...prev,
                              loveStoryChapters: prev.loveStoryChapters.filter(
                                (_, i) => i !== idx
                              ),
                            }))
                          }
                          className="text-[12px] font-medium text-[#9b1c1c] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <AdminTextInput
                        label="Judul Kisah"
                        value={chap.title}
                        onChange={(val) =>
                          updateDraft((prev) => ({
                            ...prev,
                            loveStoryChapters: prev.loveStoryChapters.map(
                              (c, i) => (i === idx ? { ...c, title: val } : c)
                            ),
                          }))
                        }
                      />
                      <AdminTextInput
                        label="Tahun / Waktu"
                        value={chap.period}
                        onChange={(val) =>
                          updateDraft((prev) => ({
                            ...prev,
                            loveStoryChapters: prev.loveStoryChapters.map(
                              (c, i) => (i === idx ? { ...c, period: val } : c)
                            ),
                          }))
                        }
                      />
                    </div>

                    <AdminTextArea
                      label="Isi Cerita"
                      rows={3}
                      value={chap.story}
                      onChange={(val) =>
                        updateDraft((prev) => ({
                          ...prev,
                          loveStoryChapters: prev.loveStoryChapters.map(
                            (c, i) => (i === idx ? { ...c, story: val } : c)
                          ),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </AdminAccordionCard>

            {/* 6. WEDDING GIFT (REKENING & ALAMAT) */}
            <AdminAccordionCard
              icon={<Gift className="w-5 h-5" />}
              title="Wedding Gift (Rekening & Alamat)"
              description="Nomor rekening bank, alamat kirim kado fisik, dan nomor WhatsApp konfirmasi"
              isOpen={openSection === 'gift'}
              onToggle={() => toggleSection('gift')}
            >
              <AdminTextInput
                label="Nomor WhatsApp Tujuan Konfirmasi & RSVP"
                hint="Gunakan awalan 62 tanpa tanda + atau spasi (contoh: 6281234567890)."
                type="tel"
                value={draft.whatsappNumber}
                onChange={(val) =>
                  updateDraft((prev) => ({
                    ...prev,
                    whatsappNumber: val.replace(/\D/g, ''),
                  }))
                }
              />

              <AdminTextArea
                label="Kalimat Pembuka Wedding Gift"
                rows={2}
                value={draft.texts.giftIntro}
                onChange={(val) =>
                  updateDraft((prev) => ({
                    ...prev,
                    texts: { ...prev.texts, giftIntro: val },
                  }))
                }
              />

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-bold text-[#68131d]">
                    Daftar Rekening ({draft.weddingGift.accounts.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((prev) => ({
                        ...prev,
                        weddingGift: {
                          ...prev.weddingGift,
                          accounts: [
                            ...prev.weddingGift.accounts,
                            {
                              id: `acc-${Date.now()}`,
                              bank: 'Bank BRI',
                              accountNumber: '0000000000',
                              accountHolder: `a.n. ${prev.groom.shortName}`,
                            },
                          ],
                        },
                      }))
                    }
                    className="min-h-[36px] px-3 rounded-lg bg-[#f6f1ea] hover:bg-[#ece3d6] text-[#68131d] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Tambah Rekening</span>
                  </button>
                </div>

                {draft.weddingGift.accounts.map((acc, idx) => (
                  <div
                    key={acc.id}
                    className="rounded-xl bg-[#fcfaf7] border border-[#e7dfd5] p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-[#68131d]">
                        Rekening #{idx + 1}: {acc.bank}
                      </span>
                      {draft.weddingGift.accounts.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((prev) => ({
                              ...prev,
                              weddingGift: {
                                ...prev.weddingGift,
                                accounts: prev.weddingGift.accounts.filter(
                                  (_, i) => i !== idx
                                ),
                              },
                            }))
                          }
                          className="text-[12px] font-medium text-[#9b1c1c] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>

                    <AdminTextInput
                      label="Nama Bank / E-Wallet"
                      value={acc.bank}
                      onChange={(val) =>
                        updateDraft((prev) => ({
                          ...prev,
                          weddingGift: {
                            ...prev.weddingGift,
                            accounts: prev.weddingGift.accounts.map((a, i) =>
                              i === idx ? { ...a, bank: val } : a
                            ),
                          },
                        }))
                      }
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <AdminTextInput
                        label="Nomor Rekening"
                        value={acc.accountNumber}
                        onChange={(val) =>
                          updateDraft((prev) => ({
                            ...prev,
                            weddingGift: {
                              ...prev.weddingGift,
                              accounts: prev.weddingGift.accounts.map((a, i) =>
                                i === idx ? { ...a, accountNumber: val } : a
                              ),
                            },
                          }))
                        }
                      />
                      <AdminTextInput
                        label="Atas Nama"
                        value={acc.accountHolder}
                        onChange={(val) =>
                          updateDraft((prev) => ({
                            ...prev,
                            weddingGift: {
                              ...prev.weddingGift,
                              accounts: prev.weddingGift.accounts.map((a, i) =>
                                i === idx ? { ...a, accountHolder: val } : a
                              ),
                            },
                          }))
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-[#fcfaf7] border border-[#e7dfd5] p-3.5 space-y-3">
                <h3 className="text-[14px] font-bold text-[#68131d]">
                  Alamat Kirim Kado Fisik
                </h3>
                <AdminTextInput
                  label="Nama Penerima"
                  value={draft.weddingGift.shippingAddress.recipient}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      weddingGift: {
                        ...prev.weddingGift,
                        shippingAddress: {
                          ...prev.weddingGift.shippingAddress,
                          recipient: val,
                        },
                      },
                    }))
                  }
                />
                <AdminTextArea
                  label="Alamat Lengkap Penerima"
                  rows={2}
                  value={draft.weddingGift.shippingAddress.address}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      weddingGift: {
                        ...prev.weddingGift,
                        shippingAddress: {
                          ...prev.weddingGift.shippingAddress,
                          address: val,
                        },
                      },
                    }))
                  }
                />
              </div>

              <AdminTextArea
                label="Kalimat Pembuka Gift Confirm"
                rows={2}
                value={draft.texts.giftConfirmIntro}
                onChange={(val) =>
                  updateDraft((prev) => ({
                    ...prev,
                    texts: { ...prev.texts, giftConfirmIntro: val },
                  }))
                }
              />
            </AdminAccordionCard>

            {/* 7. PENUTUP, FOOTER & MUSIK */}
            <AdminAccordionCard
              icon={<Sparkles className="w-5 h-5" />}
              title="Penutup, Footer & Musik"
              description="Foto latar RSVP & Ucapan Doa, penutup, teks footer, serta musik latar"
              isOpen={openSection === 'closing'}
              onToggle={() => toggleSection('closing')}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <PhotoUploadField
                  label="Foto Latar RSVP"
                  hint="Foto hitam-putih elegan di belakang formulir kehadiran."
                  preset="fullscreen"
                  value={draft.media.rsvpPhoto}
                  defaultValue={GENERATED_ASSETS.couplePortrait}
                  fitMode={draft.mediaFit?.rsvpPhoto ?? 'auto'}
                  onFitModeChange={(mode) =>
                    updateDraft((prev) => ({
                      ...prev,
                      mediaFit: { ...prev.mediaFit, rsvpPhoto: mode },
                    }))
                  }
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      media: { ...prev.media, rsvpPhoto: val },
                    }))
                  }
                />
                <PhotoUploadField
                  label="Foto Latar Ucapan Doa"
                  hint="Foto cerah penuh warna di belakang kartu Ucapan Doa."
                  preset="fullscreen"
                  value={draft.media.wishesPhoto}
                  defaultValue={GENERATED_ASSETS.loveStoryTwilight}
                  fitMode={draft.mediaFit?.wishesPhoto ?? 'auto'}
                  onFitModeChange={(mode) =>
                    updateDraft((prev) => ({
                      ...prev,
                      mediaFit: { ...prev.mediaFit, wishesPhoto: mode },
                    }))
                  }
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      media: { ...prev.media, wishesPhoto: val },
                    }))
                  }
                />
              </div>

              <AdminTextArea
                label="Kalimat Ajakan RSVP"
                rows={2}
                value={draft.texts.rsvpSubtitle}
                onChange={(val) =>
                  updateDraft((prev) => ({
                    ...prev,
                    texts: { ...prev.texts, rsvpSubtitle: val },
                  }))
                }
              />

              <AdminTextArea
                label="Kalimat Ajakan Ucapan Doa"
                rows={2}
                value={draft.texts.wishesSubtitle}
                onChange={(val) =>
                  updateDraft((prev) => ({
                    ...prev,
                    texts: { ...prev.texts, wishesSubtitle: val },
                  }))
                }
              />

              <div className="pt-3 border-t border-[#efe8de] space-y-3">
                <h3 className="text-[14px] font-bold text-[#68131d]">
                  Bagian Penutup Undangan
                </h3>
                <PhotoUploadField
                  label="Foto dalam Bingkai Penutup"
                  hint="Nama mempelai otomatis mengikuti Nama Pasangan di bagian Sampul."
                  preset="standard"
                  value={draft.media.closingPhoto}
                  defaultValue={GENERATED_ASSETS.couplePortrait}
                  fitMode={draft.mediaFit?.closingPhoto ?? 'auto'}
                  onFitModeChange={(mode) =>
                    updateDraft((prev) => ({
                      ...prev,
                      mediaFit: { ...prev.mediaFit, closingPhoto: mode },
                    }))
                  }
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      media: { ...prev.media, closingPhoto: val },
                    }))
                  }
                />

                <AdminTextInput
                  label="Teks Ucapan Penutup"
                  value={draft.texts.closingGreeting}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      texts: { ...prev.texts, closingGreeting: val },
                    }))
                  }
                  placeholder="TERIMA KASIH"
                />
              </div>

              <div className="pt-3 border-t border-[#efe8de] space-y-3">
                <h3 className="text-[14px] font-bold text-[#68131d]">
                  Bagian Paling Bawah (Footer)
                </h3>
                <PhotoUploadField
                  compact
                  preset="standard"
                  label="Foto Kecil di Footer"
                  value={draft.footer.photoUrl}
                  defaultValue={GENERATED_ASSETS.footerPhoto}
                  fitMode={draft.mediaFit?.footerPhoto ?? 'auto'}
                  onFitModeChange={(mode) =>
                    updateDraft((prev) => ({
                      ...prev,
                      mediaFit: { ...prev.mediaFit, footerPhoto: mode },
                    }))
                  }
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      footer: { ...prev.footer, photoUrl: val },
                    }))
                  }
                />

                <AdminTextInput
                  label="Teks Animasi Mengetik"
                  value={draft.footer.typingText}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      footer: { ...prev.footer, typingText: val },
                    }))
                  }
                  placeholder="Special from Kewa The Gang · Happy Wedding Akram & Anni Mujahida"
                />

                <AdminTextInput
                  label="Kalimat Doa Mewah di Bawah"
                  value={draft.footer.prayerText}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      footer: { ...prev.footer, prayerText: val },
                    }))
                  }
                  placeholder="Insya Allah Sakinah, Mawaddah, Warahmah"
                />
              </div>

              <div className="pt-3 border-t border-[#efe8de] space-y-3">
                <h3 className="text-[14px] font-bold text-[#68131d]">
                  Musik Latar Undangan
                </h3>
                <AudioUploadField
                  src={draft.music.src}
                  trackName={draft.music.trackName}
                  introStartSec={draft.music.introStartSec}
                  defaultMusic={DEFAULT_WEDDING_SETTINGS.music}
                  onChange={(nextMusic) =>
                    updateDraft((prev) => ({
                      ...prev,
                      music: nextMusic,
                    }))
                  }
                />
              </div>
            </AdminAccordionCard>
          </div>
        )}

        {/* TAB 2 — DAFTAR TAMU & KIRIM WA */}
        {activeTab === 'guests' && <AdminGuestsTab />}

        {/* TAB 3 — GANTI WARNA TEMA */}
        {activeTab === 'theme' && (
          <AdminThemeTab
            selectedThemeId={
              resolveWeddingTheme(draft.themeId ?? settings.themeId).id
            }
            isSavingTheme={isSavingTheme}
            themeSuccessMsg={themeSuccessMsg}
            themeErrorMsg={themeErrorMsg}
            onSelectTheme={handleSelectTheme}
          />
        )}

        {/* TAB 4 — UCAPAN & KEHADIRAN */}
        {activeTab === 'wishes' && <AdminWishesRsvpTab />}

        {/* TAB AUDIT — BOT PENGUJI SISTEM OTOMATIS */}
        {activeTab === 'audit' && <AdminQaBotTab settings={draft} />}
      </main>

      {/* BAR SIMPAN PERUBAHAN MELAYANG DI ATAS BOTTOM NAV (HANYA SAAT ADA PERUBAHAN) */}
      {showFloatingSaveBar && (
        <div className="fixed inset-x-0 bottom-16 z-40 bg-white/95 backdrop-blur border-t border-[#eadfd5] shadow-[0_-6px_20px_rgba(36,20,18,0.08)]">
          <div className="max-w-3xl mx-auto px-4 py-2.5 space-y-2">
            {saveSuccess && (
              <div
                role="status"
                className="rounded-xl bg-[#ecfdf3] border border-[#abefc6] text-[#067647] px-3.5 py-2 text-[13px] font-semibold flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Perubahan berhasil disimpan ke server!</span>
              </div>
            )}

            {saveError && (
              <div
                role="alert"
                className="rounded-xl bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] px-3.5 py-2 text-[13px] font-medium flex items-center justify-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{saveError}</span>
              </div>
            )}

            {(hasUnsavedChanges || isSaving) && (
              <button
                type="button"
                disabled={isSaving || isBatchUploading}
                onClick={handleSaveChanges}
                className="w-full h-11 rounded-xl bg-[#68131d] hover:bg-[#7d1824] active:scale-[0.99] disabled:opacity-65 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {isSaving
                    ? saveProgressText || 'Menyimpan perubahan...'
                    : 'Simpan Perubahan'}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* NAVIGASI MENU BAWAH ALA APLIKASI HP */}
      <nav
        aria-label="Menu Navigasi Panel Admin"
        className="fixed bottom-0 inset-x-0 bg-white border-t border-[#eadfd5] h-16 z-50 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]"
      >
        <div className="max-w-3xl mx-auto h-full grid grid-cols-4">
          {(
            [
              { id: 'content', label: 'Isi & Foto', icon: FileText },
              { id: 'guests', label: 'Tamu & WA', icon: Users },
              { id: 'theme', label: 'Tema', icon: Palette },
              { id: 'wishes', label: 'Ucapan', icon: MessageSquareHeart },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#68131d]'
                    : 'text-[#847269] hover:text-[#4d3732]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-4 h-[2.5px] rounded-b-full bg-[#68131d]"
                  />
                )}
                <Icon
                  className={`w-5 h-5 shrink-0 ${
                    isActive ? 'stroke-[2.2]' : 'stroke-[1.8]'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`text-[11px] leading-none whitespace-nowrap ${
                    isActive ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
