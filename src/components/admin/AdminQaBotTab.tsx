import { useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Database,
  Image as ImageIcon,
  Loader2,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
} from 'firebase/firestore/lite';
import {
  SCENERY_ASSETS,
  WeddingSettings,
} from '../../data/weddingData';
import { db, isBrowserOnline } from '../../lib/firebase';
import {
  buildGuestInvitationUrl,
  buildGuestWhatsAppUrl,
  DEFAULT_GUEST_TEMPLATES,
  parseVoiceGuestTranscript,
  renderGuestMessage,
} from '../../lib/guestBook';
import { WEDDING_THEMES } from '../../lib/themes';

type CheckStatus = 'idle' | 'running' | 'pass' | 'fail';

type CheckCategory = 'media' | 'firebase' | 'features' | 'mobile';

interface QaCheckItem {
  id: string;
  category: CheckCategory;
  title: string;
  description: string;
  status: CheckStatus;
  detail?: string;
}

const INITIAL_QA_CHECKS: QaCheckItem[] = [
  {
    id: 'media-ornaments',
    category: 'media',
    title: 'Foto Latar, Ornamen & Rumah Bugis',
    description: 'Memastikan semua aset pembuka, bingkai, bunga, dan tekstur kertas tanpa error 404.',
    status: 'idle',
  },
  {
    id: 'media-couple-gallery',
    category: 'media',
    title: 'Foto Sampul, Mempelai, Cinematic & Galeri',
    description: 'Menguji seluruh foto aktif undangan dan foto footer dapat dimuat sempurna.',
    status: 'idle',
  },
  {
    id: 'media-audio',
    category: 'media',
    title: 'File Musik Latar Aktif',
    description: 'Memeriksa ketersediaan lagu latar undangan dan kesiapan pemutar audio browser.',
    status: 'idle',
  },
  {
    id: 'fb-read-settings',
    category: 'firebase',
    title: 'Baca Konten Undangan & Tema Warna',
    description: 'Menguji pembacaan data undangan dari Firebase Firestore secara langsung.',
    status: 'idle',
  },
  {
    id: 'fb-read-collections',
    category: 'firebase',
    title: 'Baca Daftar Tamu, Template WA, RSVP & Ucapan Doa',
    description: 'Memastikan seluruh koleksi tamu, ucapan doa, dan konfirmasi kehadiran dapat diakses.',
    status: 'idle',
  },
  {
    id: 'fb-write-sync',
    category: 'firebase',
    title: 'Uji Tulis & Sinkronisasi Database',
    description: 'Menguji kirim data ringan ke Firebase Firestore lalu membersihkan data uji otomatis.',
    status: 'idle',
  },
  {
    id: 'feat-cover-music',
    category: 'features',
    title: 'Tombol "Buka Undangan" & Pemutar Musik',
    description: 'Memverifikasi teks tombol sampul, tanggal acara, dan kontrol putar musik latar.',
    status: 'idle',
  },
  {
    id: 'feat-youtube-gallery',
    category: 'features',
    title: 'YouTube Live Streaming, Lightbox Galeri & Love Story',
    description: 'Memastikan tautan YouTube valid serta koleksi foto galeri & Love Story lengkap.',
    status: 'idle',
  },
  {
    id: 'feat-guest-wa',
    category: 'features',
    title: 'Link ?to=Nama%20Tamu & Template WA 3 Kategori',
    description: 'Menguji pembuat link undangan unik serta template Personal, Grup Keluarga, dan Grup Alumni.',
    status: 'idle',
  },
  {
    id: 'feat-voice-ocr',
    category: 'features',
    title: 'Kesiapan Voice Chat & Scan Buku Tamu (OCR)',
    description: 'Memeriksa parser suara nama/nomor WA serta kesiapan layanan scan foto daftar nama.',
    status: 'idle',
  },
  {
    id: 'feat-themes',
    category: 'features',
    title: 'Sistem 6 Tema Warna (CSS Variables)',
    description: 'Memastikan 6 palet warna mewah dan variabel warna halaman aktif terbaca sempurna.',
    status: 'idle',
  },
  {
    id: 'mob-overflow',
    category: 'mobile',
    title: 'Tampilan HP Bebas Geser Samping',
    description: 'Memastikan layar tidak melebar ke samping (0 horizontal overflow) dan scroll halus.',
    status: 'idle',
  },
  {
    id: 'mob-fonts-console',
    category: 'mobile',
    title: 'Ketajaman Font & Kebersihan Error JavaScript',
    description: 'Memastikan font undangan termuat tajam dan 0 error pada sistem aplikasi.',
    status: 'idle',
  },
];

function pauseMs(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function testImageLoad(src: string, timeoutMs = 8000): Promise<boolean> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(false);
      return;
    }
    if (src.startsWith('data:image/')) {
      const img = new Image();
      img.onload = () => resolve(img.naturalWidth > 0);
      img.onerror = () => resolve(false);
      img.src = src;
      return;
    }

    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(false);
      }
    }, timeoutMs);

    const img = new Image();
    img.onload = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(img.naturalWidth > 0);
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(false);
      }
    };
    img.src = src;
  });
}

function extractYoutubeIdForAudit(rawUrl: string | undefined): string | null {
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

export function AdminQaBotTab({ settings }: { settings: WeddingSettings }) {
  const [checks, setChecks] = useState<QaCheckItem[]>(INITIAL_QA_CHECKS);
  const [isRunning, setIsRunning] = useState(false);
  const [lastRunAt, setLastRunAt] = useState<string>('');

  const updateCheck = (
    id: string,
    status: CheckStatus,
    detail?: string
  ) => {
    setChecks((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status, detail } : item
      )
    );
  };

  const runDiagnosticBot = async () => {
    if (isRunning) return;
    setIsRunning(true);
    setChecks(INITIAL_QA_CHECKS.map((c) => ({ ...c, status: 'idle', detail: undefined })));

    const runStep = async (
      id: string,
      fn: () => Promise<{ ok: boolean; detail: string }>
    ) => {
      updateCheck(id, 'running');
      await pauseMs(90);
      try {
        const res = await fn();
        updateCheck(id, res.ok ? 'pass' : 'fail', res.detail);
      } catch (err) {
        updateCheck(
          id,
          'fail',
          err instanceof Error ? err.message : 'Terjadi kendala saat pengujian.'
        );
      }
    };

    try {
      // 1. Tes Ornamen Utama & Latar
      await runStep('media-ornaments', async () => {
        const ornamentUrls = [
          SCENERY_ASSETS.mountains,
          SCENERY_ASSETS.bambooDecoration,
          SCENERY_ASSETS.framingTree,
          SCENERY_ASSETS.pinkSideFlowers,
          SCENERY_ASSETS.bottomMaroonBush,
          SCENERY_ASSETS.middleRoseBranch,
          SCENERY_ASSETS.mainFrame,
          SCENERY_ASSETS.bugisHouse,
          SCENERY_ASSETS.bottomMaroonFlowers,
          SCENERY_ASSETS.paperTexture,
        ];
        const results = await Promise.all(
          ornamentUrls.map(async (url) => ({
            url,
            ok: await testImageLoad(url),
          }))
        );
        const failed = results.filter((r) => !r.ok);
        if (failed.length > 0) {
          return {
            ok: false,
            detail: `${failed.length} aset gagal dimuat (${failed[0].url}).`,
          };
        }
        return {
          ok: true,
          detail: `${results.length} aset ornamen & latar utama aktif tanpa error 404.`,
        };
      });

      // 2. Tes Foto Sampul, Mempelai, Cinematic, Galeri & Footer
      await runStep('media-couple-gallery', async () => {
        const activePhotoSet = new Set<string>([
          settings.media.coverPhoto,
          settings.media.sceneryBackdrop ?? '',
          settings.media.bugisHouse ?? '',
          settings.media.saveTheDatePhoto,
          settings.media.rsvpPhoto,
          settings.media.wishesPhoto,
          settings.media.closingPhoto,
          settings.groom.portrait,
          settings.bride.portrait,
          settings.footer.photoUrl,
          ...(settings.cinematic.slides?.map((s) => s.src) ?? []),
          ...Object.values(settings.cinematic.photos),
          ...settings.galleryWide.map((g) => g.src),
          ...settings.galleryPortraitGrid.map((g) => g.src),
          ...settings.loveStorySlides.map((s) => s.src),
        ]);
        const uniquePhotos = Array.from(activePhotoSet).filter(Boolean);
        const results = await Promise.all(
          uniquePhotos.map(async (url) => ({
            url,
            ok: await testImageLoad(url),
          }))
        );
        const failed = results.filter((r) => !r.ok);
        if (failed.length > 0) {
          return {
            ok: false,
            detail: `${failed.length} foto gagal dimuat (${failed[0].url.slice(0, 60)}).`,
          };
        }
        return {
          ok: true,
          detail: `${uniquePhotos.length} foto unik (sampul, mempelai, galeri, cinematic, footer) siap 100%.`,
        };
      });

      // 3. Tes Audio Musik Latar
      await runStep('media-audio', async () => {
        const audioSrc = settings.music.src;
        if (!audioSrc) {
          return { ok: false, detail: 'Alamat file musik latar masih kosong.' };
        }
        let reachable = false;
        if (audioSrc.startsWith('data:audio/')) {
          reachable = audioSrc.length > 100;
        } else if (audioSrc.startsWith('blob:')) {
          const blob = await fetch(audioSrc).then((r) => r.blob()).catch(() => null);
          reachable = Boolean(blob && blob.size > 100);
        } else {
          const resp = await fetch(audioSrc, { method: 'HEAD' }).catch(() => null);
          reachable = Boolean(resp && resp.ok);
        }
        const audioProbe = typeof Audio !== 'undefined' ? new Audio() : null;
        const formatSupported = Boolean(
          audioProbe &&
            (audioProbe.canPlayType('audio/aac') ||
              audioProbe.canPlayType('audio/mp4') ||
              audioProbe.canPlayType('audio/mpeg'))
        );
        if (!reachable) {
          return {
            ok: false,
            detail: 'File musik latar tidak merespons (periksa kembali unggahan lagu).',
          };
        }
        return {
          ok: true,
          detail: `Lagu "${settings.music.trackName}" tersedia (${formatSupported ? 'didukung pemutar browser' : 'siap putar'}).`,
        };
      });

      // 4. Tes Baca Firebase Settings & Tema
      await runStep('fb-read-settings', async () => {
        if (!isBrowserOnline()) {
          return { ok: false, detail: 'Perangkat sedang offline.' };
        }
        const snap = await getDoc(doc(db, 'wedding_settings', 'akram_anni'));
        return {
          ok: true,
          detail: snap.exists()
            ? 'Terhubung ke dokumen pengaturan & tema warna di Firebase Firestore.'
            : 'Koneksi Firestore aktif (memakai setelan bawaan sampai Admin menyimpan perubahan).',
        };
      });

      // 5. Tes Baca Koleksi Tamu, Template, RSVP & Ucapan
      await runStep('fb-read-collections', async () => {
        if (!isBrowserOnline()) {
          return { ok: false, detail: 'Perangkat sedang offline.' };
        }
        const [guestsSnap, rsvpSnap, wishesSnap, tplSnap] = await Promise.all([
          getDocs(query(collection(db, 'wedding_guests'), limit(1))),
          getDocs(query(collection(db, 'rsvp_submissions'), limit(1))),
          getDocs(query(collection(db, 'ucapan_doa'), limit(1))),
          getDoc(doc(db, 'wedding_settings', 'akram_anni_guest_templates')),
        ]);
        return {
          ok: true,
          detail: `Semua koleksi terbaca lancar (Tamu: ${guestsSnap.size > 0 ? 'Ada data' : 'Siap'}, RSVP: ${rsvpSnap.size > 0 ? 'Ada data' : 'Siap'}, Doa: ${wishesSnap.size > 0 ? 'Ada data' : 'Siap'}, Template WA: ${tplSnap.exists() ? 'Tersimpan' : 'Bawaan'}).`,
        };
      });

      // 6. Tes Tulis & Verifikasi Sinkronisasi Database
      await runStep('fb-write-sync', async () => {
        if (!isBrowserOnline()) {
          return { ok: false, detail: 'Perangkat sedang offline.' };
        }
        const qaRef = doc(db, 'wedding_settings', 'akram_anni_qa_check');
        const token = `qa-${Date.now()}`;
        await setDoc(qaRef, { checkedAt: new Date().toISOString(), token });
        const verify = await getDoc(qaRef);
        const match = verify.exists() && verify.data()?.token === token;
        await deleteDoc(qaRef).catch(() => {});
        if (!match) {
          return {
            ok: false,
            detail: 'Penulisan uji ke database tidak terbaca kembali.',
          };
        }

        // Formulir Gift Confirm memakai koleksi sendiri, jadi izinnya diuji terpisah
        const giftQaRef = doc(db, 'gift_confirmations', 'qa_check');
        const giftReady = await setDoc(giftQaRef, { token })
          .then(() => getDoc(giftQaRef))
          .then((snap) => snap.data()?.token === token)
          .catch(() => false);
        await deleteDoc(giftQaRef).catch(() => {});
        if (!giftReady) {
          return {
            ok: false,
            detail:
              'Formulir Gift Confirm belum bisa menyimpan. Izinkan koleksi gift_confirmations di aturan Firestore.',
          };
        }
        return {
          ok: true,
          detail: 'Baca, tulis, dan bersihkan data uji (termasuk Gift Confirm) di Firebase Firestore berhasil.',
        };
      });

      // 7. Tes Tombol Buka Undangan & Musik
      await runStep('feat-cover-music', async () => {
        const hasBtn = Boolean(settings.openingButtonText?.trim());
        const hasDate = !Number.isNaN(new Date(settings.eventIsoDate).getTime());
        if (!hasBtn || !hasDate) {
          return {
            ok: false,
            detail: 'Teks tombol sampul atau jadwal tanggal acara belum valid.',
          };
        }
        return {
          ok: true,
          detail: `Tombol "${settings.openingButtonText}" & hitung mundur tanggal acara valid.`,
        };
      });

      // 8. Tes YouTube Live Streaming, Galeri & Love Story
      await runStep('feat-youtube-gallery', async () => {
        const ytId = extractYoutubeIdForAudit(settings.liveStreaming.streamUrl);
        const totalGallery =
          settings.galleryWide.length + settings.galleryPortraitGrid.length;
        const totalStory = settings.loveStoryChapters.length;
        if (!ytId) {
          return {
            ok: false,
            detail: 'Link YouTube Live Streaming belum berupa tautan video YouTube yang valid.',
          };
        }
        if (totalGallery === 0 || totalStory === 0) {
          return {
            ok: false,
            detail: 'Koleksi foto Galeri atau bab Love Story masih kosong.',
          };
        }
        return {
          ok: true,
          detail: `YouTube ID "${ytId}" valid, ${totalGallery} foto Galeri & ${totalStory} bab Love Story siap.`,
        };
      });

      // 9. Tes Generator Link ?to= & Template WA 3 Kategori
      await runStep('feat-guest-wa', async () => {
        const sampleName = 'Akram & Anni';
        const link = buildGuestInvitationUrl(sampleName);
        const hasEncodedParam = link.includes('?to=Akram%20%26%20Anni');
        const msgPersonal = renderGuestMessage(
          DEFAULT_GUEST_TEMPLATES.personal,
          sampleName,
          link
        );
        const msgKeluarga = renderGuestMessage(
          DEFAULT_GUEST_TEMPLATES.keluarga,
          sampleName,
          link
        );
        const msgAlumni = renderGuestMessage(
          DEFAULT_GUEST_TEMPLATES.alumni,
          sampleName,
          link
        );
        const waPersonal = buildGuestWhatsAppUrl(
          { category: 'personal', phone: '081234567890' },
          msgPersonal
        );
        const waGroup = buildGuestWhatsAppUrl(
          { category: 'alumni', phone: '' },
          msgAlumni
        );

        const valid =
          hasEncodedParam &&
          msgPersonal.includes(link) &&
          msgKeluarga.includes(link) &&
          msgAlumni.includes(link) &&
          waPersonal.startsWith('https://wa.me/6281234567890?text=') &&
          waGroup.startsWith('https://wa.me/?text=');

        return valid
          ? {
              ok: true,
              detail: 'Link ?to=Nama%20Tamu & pesan otomatis 3 kategori WhatsApp berfungsi akurat.',
            }
          : {
              ok: false,
              detail: 'Format link undangan atau placeholder pesan WA belum cocok.',
            };
      });

      // 10. Tes Kesiapan Voice Chat & Scan Buku Tamu (OCR)
      await runStep('feat-voice-ocr', async () => {
        const voiceParsed = parseVoiceGuestTranscript(
          'Budi Santoso nomor 081234567890'
        );
        const voiceParserOk =
          voiceParsed.name === 'Budi Santoso' &&
          voiceParsed.phone === '6281234567890';

        const win = window as unknown as {
          SpeechRecognition?: unknown;
          webkitSpeechRecognition?: unknown;
        };
        const hasSpeechApi = Boolean(
          win.SpeechRecognition || win.webkitSpeechRecognition
        );

        // Uji respons rute server OCR tanpa mengirim gambar besar agar hemat kuota AI
        const ocrProbe = await fetch('/api/guests/scan-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        }).catch(() => null);
        const ocrEndpointReady = Boolean(ocrProbe && ocrProbe.status === 400);

        if (!voiceParserOk || !ocrEndpointReady) {
          return {
            ok: false,
            detail: !ocrEndpointReady
              ? 'Layanan server pembaca foto daftar tamu belum merespons.'
              : 'Pemisah suara nama & nomor telepon gagal diuji.',
          };
        }

        return {
          ok: true,
          detail: `Layanan Scan Foto (OCR) siap & pemisah suara akurat (${hasSpeechApi ? 'Mikrofon suara didukung penuh di browser ini' : 'Browser saat ini tidak menyediakan mikrofon suara, silakan pakai Chrome/Safari HP'}).`,
        };
      });

      // 11. Tes 6 Tema Warna (CSS Variables)
      await runStep('feat-themes', async () => {
        const styles = getComputedStyle(document.documentElement);
        const primary = styles.getPropertyValue('--theme-primary').trim();
        const dark = styles.getPropertyValue('--theme-primary-dark').trim();
        const accent = styles.getPropertyValue('--theme-accent').trim();
        const bg = styles.getPropertyValue('--theme-bg').trim();
        const grad = styles.getPropertyValue('--theme-gradient').trim();

        const valid =
          WEDDING_THEMES.length === 6 &&
          Boolean(primary && dark && accent && bg && grad);

        return valid
          ? {
              ok: true,
              detail: `6 pilihan tema warna lengkap & variabel aktif (${primary} / ${accent}) terpasang.`,
            }
          : {
              ok: false,
              detail: 'Sebagian variabel warna tema belum terpasang di halaman.',
            };
      });

      // 12. Tes Responsif HP & Bebas Geser Samping
      await runStep('mob-overflow', async () => {
        const docEl = document.documentElement;
        const overflowPx = Math.max(0, docEl.scrollWidth - window.innerWidth);
        const scrollBehavior = getComputedStyle(docEl).scrollBehavior;
        if (overflowPx > 1) {
          return {
            ok: false,
            detail: `Terdeteksi layar melebar ke samping sebesar ${overflowPx}px.`,
          };
        }
        return {
          ok: true,
          detail: `0 horizontal overflow (layar pas) & scroll halaman ${scrollBehavior === 'smooth' ? 'halus (smooth)' : 'normal'}.`,
        };
      });

      // 13. Tes Ketajaman Font & Bebas Error JavaScript
      await runStep('mob-fonts-console', async () => {
        if (document.fonts?.ready) {
          await document.fonts.ready;
        }
        const ignoredPatterns = [
          'websocket',
          'closed without opened',
          'vite',
          'hmr',
          'resizeobserver loop',
        ];
        const runtimeErrors = (window.__QA_RUNTIME_ERRORS__ ?? []).filter((msg) => {
          const lower = String(msg).toLowerCase();
          return !ignoredPatterns.some((pattern) => lower.includes(pattern));
        });
        const loadedFamilies = new Set<string>();
        document.fonts?.forEach((face) => {
          if (face.status === 'loaded') {
            loadedFamilies.add(face.family.replace(/['"]/g, ''));
          }
        });

        if (runtimeErrors.length > 0) {
          return {
            ok: false,
            detail: `Ditemukan ${runtimeErrors.length} error sistem: ${runtimeErrors[0]}`,
          };
        }
        return {
          ok: true,
          detail: `0 error JavaScript & ${loadedFamilies.size} gaya huruf mewah (${Array.from(loadedFamilies).slice(0, 4).join(', ')}) termuat tajam.`,
        };
      });

      setLastRunAt(
        new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    } finally {
      setIsRunning(false);
    }
  };

  const passCount = checks.filter((c) => c.status === 'pass').length;
  const failCount = checks.filter((c) => c.status === 'fail').length;
  const completedCount = passCount + failCount;
  const allPassed = completedCount === checks.length && failCount === 0;

  const groups: Array<{
    key: CheckCategory;
    title: string;
    icon: typeof ImageIcon;
  }> = [
    { key: 'media', title: '1. Tes Media, Foto & Musik (Anti 404)', icon: ImageIcon },
    { key: 'firebase', title: '2. Tes Koneksi Firebase Firestore', icon: Database },
    { key: 'features', title: '3. Tes Fitur Undangan & Panel Admin', icon: Sparkles },
    { key: 'mobile', title: '4. Tes Responsif HP, Font & Error Sistem', icon: Smartphone },
  ];

  return (
    <div className="space-y-4">
      {/* KARTU ATAS: TOMBOL BOT UJI SISTEM */}
      <section className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#68131d]/10 text-[#68131d] flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-playfair text-[19px] font-bold text-[#241412] leading-snug">
                Bot Penguji Sistem Otomatis
              </h2>
              <p className="text-[13px] text-[#705e56] mt-0.5 leading-relaxed">
                Periksa seluruh foto, musik, koneksi server, link tamu WA, tema warna, dan tampilan HP dalam satu ketukan.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isRunning}
            onClick={runDiagnosticBot}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#68131d] hover:bg-[#7d1824] active:scale-[0.98] disabled:opacity-65 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-all shrink-0 cursor-pointer"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                <span>Menguji Sistem ({completedCount}/{checks.length})...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                <span>Jalankan Bot Uji Sistem</span>
              </>
            )}
          </button>
        </div>

        {/* RINGKASAN HASIL REAL-TIME */}
        {completedCount > 0 && (
          <div
            className={`mt-4 rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[13.5px] font-semibold ${
              allPassed
                ? 'bg-[#ecfdf3] border-[#abefc6] text-[#067647]'
                : failCount > 0
                ? 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
                : 'bg-[#fef9ec] border-[#f2dca0] text-[#7a5813]'
            }`}
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {isRunning
                  ? `Sedang memeriksa langkah ke-${Math.min(completedCount + 1, checks.length)} dari ${checks.length}...`
                  : allPassed
                  ? `Semua ${checks.length} Pemeriksaan 100% Lulus Uji!`
                  : `${passCount} Lulus · ${failCount} Perlu Cek`}
              </span>
            </div>
            {lastRunAt && !isRunning && (
              <span className="text-[12px] font-medium opacity-80">
                Terakhir dicek pukul {lastRunAt}
              </span>
            )}
          </div>
        )}
      </section>

      {/* DAFTAR LAPORAN PENGUJIAN BERKELOMPOK */}
      <div className="space-y-4">
        {groups.map((group) => {
          const GroupIcon = group.icon;
          const items = checks.filter((c) => c.category === group.key);
          return (
            <section
              key={group.key}
              className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs overflow-hidden"
            >
              <div className="px-4 py-3 bg-[#fcfbf9] border-b border-[#efe8de] flex items-center gap-2.5">
                <GroupIcon className="w-4 h-4 text-[#68131d] shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[#241412]">
                  {group.title}
                </h3>
              </div>

              <div className="divide-y divide-[#f2ece3]">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="px-4 py-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-semibold text-[#241412]">
                        {item.title}
                      </p>
                      <p className="text-[12.5px] text-[#75625b] mt-0.5 leading-snug">
                        {item.detail || item.description}
                      </p>
                    </div>

                    <div className="shrink-0 pt-0.5">
                      {item.status === 'idle' && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#f5efe6] text-[#7c6960] text-[11.5px] font-semibold">
                          Siap Diuji
                        </span>
                      )}
                      {item.status === 'running' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#fef9ec] text-[#8a6112] text-[11.5px] font-semibold">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          Menguji
                        </span>
                      )}
                      {item.status === 'pass' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ecfdf3] text-[#067647] border border-[#abefc6] text-[11.5px] font-bold whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Lulus
                        </span>
                      )}
                      {item.status === 'fail' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#fef2f2] text-[#991b1b] border border-[#fecaca] text-[11.5px] font-bold whitespace-nowrap">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Perlu Cek
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
