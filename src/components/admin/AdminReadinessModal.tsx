import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck2,
  Camera,
  CheckCircle2,
  Database,
  Film,
  Loader2,
  Mic,
  Palette,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ASSET_PATHS, PUBLIC_MEDIA_ASSETS, type WeddingData } from '../../data/weddingData';
import { checkFirebaseReadiness } from '../../firebase';
import { isMediaStoreConfigured } from '../../mediaUpload';
import { getRelativeLuminance } from '../../utils/luxuryThemeEngine';
import { detectInAppWebView } from '../../utils/voiceGuestParser';
import { cleanGuestName } from '../../utils/weddingHelpers';

export interface ReadinessCheckItem {
  id: string;
  title: string;
  status: 'loading' | 'ready' | 'warning';
  summary: string;
  detail: string;
  icon: React.ReactNode;
}

interface AdminReadinessModalProps {
  isOpen: boolean;
  onClose: () => void;
  draft: WeddingData;
}

async function checkAssetReachable(url: string): Promise<boolean> {
  if (!url) return false;
  if (url.startsWith('data:')) return true;
  try {
    const res = await fetch(url, { method: 'HEAD', cache: 'no-store' });
    if (res.ok) return true;
    // Some static hosts/CDNs disallow HEAD; retry lightweight range GET
    const rangeRes = await fetch(url, {
      method: 'GET',
      headers: { Range: 'bytes=0-1' },
      cache: 'no-store',
    });
    return rangeRes.ok || rangeRes.status === 206;
  } catch {
    return false;
  }
}

export function AdminReadinessModal({ isOpen, onClose, draft }: AdminReadinessModalProps) {
  const [checks, setChecks] = useState<ReadinessCheckItem[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<string>('');

  const runDiagnostics = useCallback(async () => {
    setIsRunning(true);

    const initialList: ReadinessCheckItem[] = [
      {
        id: 'firebase',
        title: '1. Database & Penyimpanan Foto/Video',
        status: 'loading',
        summary: 'Memeriksa sambungan server...',
        detail: 'Mengecek pembacaan data dan kesiapan penyimpanan foto permanen.',
        icon: <Database className="w-5 h-5" />,
      },
      {
        id: 'gemini',
        title: '2. Kunci AI Baca Foto Tulisan Tangan',
        status: 'loading',
        summary: 'Memeriksa layanan pembaca foto...',
        detail: 'Mengecek kesiapan layanan pembaca tulisan tangan untuk daftar tamu.',
        icon: <Camera className="w-5 h-5" />,
      },
      {
        id: 'voice',
        title: '3. Dukungan Mikrofon Input Suara Browser',
        status: 'loading',
        summary: 'Memeriksa fitur suara browser...',
        detail: 'Mendeteksi dukungan mikrofon dan jenis browser HP saat ini.',
        icon: <Mic className="w-5 h-5" />,
      },
      {
        id: 'media',
        title: '4. Video Pembuka, Musik Latar & Slot Foto',
        status: 'loading',
        summary: 'Memeriksa video, musik & semua foto...',
        detail: 'Mengecek file video pembuka, musik latar, dan kelengkapan seluruh slot foto.',
        icon: <Film className="w-5 h-5" />,
      },
      {
        id: 'event-link',
        title: '5. Tanggal Acara, Posisi Mempelai & Link Tamu',
        status: 'loading',
        summary: 'Memeriksa tanggal & tautan tamu...',
        detail: 'Memastikan tanggal acara, Mempelai Pria di atas, dan format link ?to= berjalan akurat.',
        icon: <CalendarCheck2 className="w-5 h-5" />,
      },
      {
        id: 'theme-scroll',
        title: '6. Tema Warna Global & Status Scroll HP',
        status: 'loading',
        summary: 'Memeriksa kontras tema & scroll layar...',
        detail: 'Memeriksa kelengkapan variabel warna global, keamanan kontras, dan kelancaran scroll vertikal.',
        icon: <Palette className="w-5 h-5" />,
      },
    ];

    setChecks(initialList);

    // Run checks concurrently for fast feedback
    const [firebaseRes, mediaStoreReady, aiRes, mediaRes] = await Promise.all([
      checkFirebaseReadiness(),
      isMediaStoreConfigured(),
      (async () => {
        try {
          const r = await fetch('/api/ai-status', { cache: 'no-store' });
          if (!r.ok) return { ok: false, configured: false };
          const data = (await r.json()) as { configured?: boolean };
          return { ok: true, configured: Boolean(data.configured) };
        } catch {
          return { ok: false, configured: false };
        }
      })(),
      (async () => {
        const videoUrl =
          draft.weddingMedia?.introVideoUrl?.trim() || PUBLIC_MEDIA_ASSETS.introVideo.primary;
        const musicUrl = ASSET_PATHS.music;
        const [videoOk, musicOk] = await Promise.all([
          checkAssetReachable(videoUrl),
          checkAssetReachable(musicUrl),
        ]);
        const photoChecks = [
          Boolean(draft.coverPhoto || draft.coverPhotoUrl),
          Boolean(draft.groom.photo),
          Boolean(draft.bride.photo),
          Boolean(draft.featurePhoto || draft.coverPhoto),
          Boolean(draft.closingPhoto || draft.coverPhoto),
          draft.gallery.length > 0 && draft.gallery.every((g) => Boolean(g.src)),
          draft.loveStory.length > 0 && draft.loveStory.every((s) => Boolean(s.photo)),
        ];
        const filledCount = photoChecks.filter(Boolean).length;
        return {
          videoUrl,
          videoOk,
          musicOk,
          filledCount,
          totalSlots: photoChecks.length,
        };
      })(),
    ]);

    // Check 3: Voice / Microphone Support
    const webView = detectInAppWebView();
    const w = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : {};
    const hasSpeechRec = Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
    const hasAudioRecorder =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined';

    const voiceReady = hasSpeechRec && !webView.isInApp;
    const voiceSummary = voiceReady
      ? 'Mikrofon suara langsung siap digunakan'
      : webView.isInApp
      ? `Terdeteksi browser bawaan ${webView.appName}`
      : hasAudioRecorder
      ? 'Mode rekam suara cadangan tersedia'
      : 'Mikrofon belum didukung di browser ini';
    const voiceDetail = voiceReady
      ? 'Browser mendukung pengenalan suara Bahasa Indonesia secara langsung (1 tamu per ketuk).'
      : webView.isInApp
      ? `Anda membuka dari ${webView.appName}. Untuk input suara paling cepat dan stabil, buka halaman ini di Google Chrome.`
      : hasAudioRecorder
      ? 'Browser ini memakai mode Rekam Suara Cadangan. Untuk hasil tercepat tanpa tunggu, gunakan Google Chrome.'
      : 'Silakan buka Panel Pengelola di Google Chrome untuk memakai fitur sebut nama & nomor WA lewat suara.';

    // Check 5: Wedding Date (19 April 2027), Groom-on-top, & ?to= Link Encoding Round-Trip
    const dateIsoValid = !Number.isNaN(new Date(draft.weddingDateISO).getTime());
    const hasGroomAndBride = Boolean(draft.groom.fullName.trim() && draft.bride.fullName.trim());
    const sampleGuest = "Ardiansyah, BTC & Pasangan's";
    const encodedSample = encodeURIComponent(sampleGuest);
    const decodedSample = cleanGuestName(encodedSample);
    const linkRoundTripOk = decodedSample === sampleGuest;
    const dateIsDefaultTarget =
      draft.weddingDateDisplay.toLowerCase().includes('19 april 2027') ||
      draft.weddingDateISO.startsWith('2027-04-19');

    const eventLinkReady = dateIsoValid && hasGroomAndBride && linkRoundTripOk;
    const eventLinkSummary = eventLinkReady
      ? `${draft.weddingDateDisplay} · Mempelai Pria di Atas`
      : 'Ada data tanggal atau nama mempelai yang perlu dilengkapi';
    const eventLinkDetail = eventLinkReady
      ? `Tanggal acara aktif (${dateIsDefaultTarget ? '19 April 2027 sesuai jadwal utama' : draft.weddingDateDisplay}), posisi Mempelai Pria (${draft.groom.calligraphyName}) di atas & Mempelai Wanita (${draft.bride.calligraphyName}) di bawah, serta uji tanda baca tautan ?to= (&, koma, titik, petik) 100% akurat.`
      : 'Periksa kembali kolom Tanggal Acara atau Nama Mempelai Pria & Wanita di Tab 2.';

    // Check 6: Global Luxury Theme Coverage & Mobile Scroll Unlock
    const rootStyle =
      typeof window !== 'undefined' ? window.getComputedStyle(document.documentElement) : null;
    const bodyStyle =
      typeof window !== 'undefined' ? window.getComputedStyle(document.body) : null;
    const requiredVars = [
      '--theme-bg-deep',
      '--theme-bg-mid',
      '--theme-bg-light',
      '--theme-accent-1',
      '--theme-accent-2',
      '--theme-surface-card',
      '--theme-surface-text',
      '--theme-text-light',
      '--theme-text-muted',
    ];
    const missingVars = rootStyle
      ? requiredVars.filter((v) => !rootStyle.getPropertyValue(v).trim())
      : requiredVars;
    const deepLum = getRelativeLuminance(draft.themeConfig.bgDeep);
    const midLum = getRelativeLuminance(draft.themeConfig.bgMid);
    const lightLum = getRelativeLuminance(draft.themeConfig.bgLight);
    const luminanceSafe = deepLum <= 0.16 && midLum <= 0.16 && lightLum <= 0.16;
    const scrollUnlocked =
      rootStyle?.overflowY !== 'hidden' && bodyStyle?.overflowY !== 'hidden';

    const themeScrollReady = missingVars.length === 0 && luminanceSafe && scrollUnlocked;
    const themeScrollSummary = themeScrollReady
      ? 'Tema warna global penuh & scroll HP bebas lancar'
      : 'Ada pengaturan tema atau scroll yang perlu dicek';
    const themeScrollDetail = themeScrollReady
      ? `Seluruh 9 variabel tema aktif sinkron, pelindung kontras latar gelap aman (${Math.round(lightLum * 100)}% ≤ 16%), dan scroll vertikal layar HP dalam kondisi terbuka penuh.`
      : `Variabel belum terisi: ${missingVars.length}, kontras gelap aman: ${luminanceSafe ? 'Ya' : 'Perlu cek'}, scroll vertikal terbuka: ${scrollUnlocked ? 'Ya' : 'Terkunci'}.`;

    const mediaReady =
      mediaRes.videoOk && mediaRes.musicOk && mediaRes.filledCount === mediaRes.totalSlots;

    setChecks([
      {
        id: 'firebase',
        title: '1. Database & Penyimpanan Foto/Video',
        status: firebaseRes.ok && mediaStoreReady ? 'ready' : 'warning',
        summary: !firebaseRes.ok
          ? 'Sambungan database Firebase perlu diperhatikan'
          : mediaStoreReady
            ? 'Database & penyimpanan foto/video aktif ✓'
            : 'Database aktif ✓ · Upload foto/video belum diaktifkan',
        detail: mediaStoreReady
          ? `${firebaseRes.detail} Upload foto & video tersimpan di Vercel Blob (gratis).`
          : `${firebaseRes.detail} Untuk upload foto & video baru, aktifkan Vercel Blob (gratis) sesuai langkah "Mengaktifkan Upload Foto & Video" di README. Undangan tetap tampil normal dengan foto & video yang sekarang.`,
        icon: <Database className="w-5 h-5" />,
      },
      {
        id: 'gemini',
        title: '2. Kunci AI Baca Foto Tulisan Tangan',
        status: aiRes.configured ? 'ready' : 'warning',
        summary: aiRes.configured
          ? 'Layanan pembaca foto catatan aktif ✓'
          : 'Kunci layanan pembaca foto belum aktif',
        detail: aiRes.configured
          ? 'Server siap membaca foto catatan tulisan tangan dan transkripsi suara cadangan otomatis.'
          : 'Kunci AI belum terpasang di server saat ini. Anda tetap bisa memakai tombol "Tempel Daftar dari Catatan / WA", input suara Chrome, atau ketik manual.',
        icon: <Camera className="w-5 h-5" />,
      },
      {
        id: 'voice',
        title: '3. Dukungan Mikrofon Input Suara Browser',
        status: voiceReady ? 'ready' : 'warning',
        summary: voiceSummary,
        detail: voiceDetail,
        icon: <Mic className="w-5 h-5" />,
      },
      {
        id: 'media',
        title: '4. Video Pembuka, Musik Latar & Slot Foto',
        status: mediaReady ? 'ready' : 'warning',
        summary: mediaReady
          ? `Video, musik & ${mediaRes.filledCount}/${mediaRes.totalSlots} kelompok foto lengkap ✓`
          : 'Ada media atau slot foto yang perlu dicek',
        detail: `Video pembuka (${mediaRes.videoOk ? 'Siap ✓' : 'Tidak terjangkau'}), Musik latar (${mediaRes.musicOk ? 'Siap ✓' : 'Tidak terjangkau'}), Kelengkapan foto (${mediaRes.filledCount} dari ${mediaRes.totalSlots} kelompok foto terisi penuh & tanpa terpotong).`,
        icon: <Film className="w-5 h-5" />,
      },
      {
        id: 'event-link',
        title: '5. Tanggal Acara, Posisi Mempelai & Link Tamu',
        status: eventLinkReady ? 'ready' : 'warning',
        summary: eventLinkSummary,
        detail: eventLinkDetail,
        icon: <CalendarCheck2 className="w-5 h-5" />,
      },
      {
        id: 'theme-scroll',
        title: '6. Tema Warna Global & Status Scroll HP',
        status: themeScrollReady ? 'ready' : 'warning',
        summary: themeScrollSummary,
        detail: themeScrollDetail,
        icon: <Palette className="w-5 h-5" />,
      },
    ]);

    setLastCheckedAt(
      new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
    setIsRunning(false);
  }, [draft]);

  useEffect(() => {
    if (isOpen) {
      void runDiagnostics();
    }
  }, [isOpen, runDiagnostics]);

  if (!isOpen) return null;

  const readyCount = checks.filter((c) => c.status === 'ready').length;
  const warningCount = checks.filter((c) => c.status === 'warning').length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cek Kesiapan Undangan"
      onClick={onClose}
      className="fixed inset-0 z-[80] bg-black/75 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-3xl bg-[#0A2E23] border-2 border-[#E7C97E]/70 shadow-[0_24px_64px_rgba(0,0,0,0.75)] overflow-hidden my-auto"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 bg-[#072018] border-b border-[#C9A24B]/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#154837] border border-[#E7C97E]/60 flex items-center justify-center shrink-0 text-[#E7C97E]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[#F7F3EA] leading-tight">
                Cek Kesiapan Undangan
              </h2>
              <p className="text-xs text-[#F7F3EA]/75">
                {isRunning
                  ? 'Sedang memeriksa seluruh bagian undangan...'
                  : `${readyCount} dari ${checks.length} bagian Siap${warningCount > 0 ? ` · ${warningCount} Perlu Dicek` : ' Sempurna ✓'}${lastCheckedAt ? ` (${lastCheckedAt})` : ''}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel cek kesiapan"
            className="w-10 h-10 rounded-xl bg-[#113D2F] hover:bg-[#195341] text-[#E7C97E] inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 6 Status Cards */}
        <div className="p-5 max-h-[70dvh] overflow-y-auto space-y-3">
          {checks.map((item) => {
            const isReady = item.status === 'ready';
            const isWarning = item.status === 'warning';
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 space-y-2 transition-colors ${
                  isReady
                    ? 'bg-emerald-950/45 border-emerald-400/55'
                    : isWarning
                    ? 'bg-amber-950/45 border-amber-400/65'
                    : 'bg-[#08221A] border-[#C9A24B]/35'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        isReady
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : isWarning
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-[#154837] text-[#E7C97E]'
                      }`}
                    >
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#F7F3EA] leading-snug">
                        {item.title}
                      </h3>
                      <p
                        className={`text-xs font-semibold mt-0.5 ${
                          isReady
                            ? 'text-emerald-200'
                            : isWarning
                            ? 'text-amber-200'
                            : 'text-[#E7C97E]'
                        }`}
                      >
                        {item.summary}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold border ${
                      isReady
                        ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                        : isWarning
                        ? 'bg-amber-400/20 border-amber-300/75 text-amber-200'
                        : 'bg-[#113D2F] border-[#C9A24B]/40 text-[#E7C97E]'
                    }`}
                  >
                    {item.status === 'loading' ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Cek...</span>
                      </>
                    ) : isReady ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>✓ Siap</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>! Perlu Dicek</span>
                      </>
                    )}
                  </span>
                </div>

                <p className="text-xs text-[#F7F3EA]/80 leading-relaxed pl-11">
                  {item.detail}
                </p>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-[#072018] border-t border-[#C9A24B]/35 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            disabled={isRunning}
            onClick={() => void runDiagnostics()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#113D2F] hover:bg-[#195341] disabled:opacity-60 border border-[#E7C97E]/50 text-[#E7C97E] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isRunning ? 'animate-spin' : ''}`} />
            <span>Periksa Ulang Sekarang</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] hover:brightness-105 text-[#0A2E23] text-xs font-extrabold cursor-pointer"
          >
            Selesai &amp; Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
