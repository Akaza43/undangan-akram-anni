import { useCallback, useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore/lite';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  Link2,
  MessageCircle,
  MessageSquareText,
  Mic,
  MicOff,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  Settings,
  Trash2,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { db, isBrowserOnline, withFirestoreRetry } from '../../lib/firebase';
import {
  buildGuestInvitationUrl,
  DEFAULT_GUEST_TEMPLATES,
  getGuestCategoryMeta,
  GUEST_CATEGORY_OPTIONS,
  GuestCategory,
  GuestEntry,
  GuestSentStatus,
  GuestTemplates,
  normalizeIndonesianPhone,
  parseVoiceGuestTranscript,
  renderGuestMessage,
} from '../../lib/guestBook';
import { GuestBulkSendModal } from './GuestBulkSendModal';
import { GuestPhotoScannerCard } from './GuestPhotoScannerCard';

const GUEST_LIST_CACHE_KEY = 'akram_anni_guest_list_v1';
const GUEST_TEMPLATES_CACHE_KEY = 'akram_anni_guest_templates_v1';

interface BrowserSpeechRecognitionResultItem {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  0: BrowserSpeechRecognitionResultItem;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error?: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function toIsoString(raw: unknown): string {
  if (raw instanceof Timestamp) {
    return raw.toDate().toISOString();
  }
  if (typeof raw === 'string' && raw.length > 0) {
    return raw;
  }
  return '';
}

async function copyTextSafely(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }
}

type GuestsSubTabId = 'add' | 'list' | 'templates';

function getCategoryIconComponent(category: GuestCategory) {
  if (category === 'keluarga') return Users;
  if (category === 'alumni') return GraduationCap;
  return User;
}

export function AdminGuestsTab() {
  const [subTab, setSubTab] = useState<GuestsSubTabId>('add');

  // Daftar tamu & filter
  const [guests, setGuests] = useState<GuestEntry[]>(() => {
    try {
      const cached = window.localStorage.getItem(GUEST_LIST_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Abaikan error cache
    }
    return [];
  });
  const [isLoadingGuests, setIsLoadingGuests] = useState(true);
  const [filterCategory, setFilterCategory] = useState<'all' | GuestCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form tambah tamu
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestCategory, setGuestCategory] = useState<GuestCategory>('personal');
  const [isAddingGuest, setIsAddingGuest] = useState(false);

  // Voice Chat (Suara)
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [voicePreviewText, setVoicePreviewText] = useState('');
  const [voiceFeedback, setVoiceFeedback] = useState('');
  const [voiceIframeNotice, setVoiceIframeNotice] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const [canRetryMic, setCanRetryMic] = useState(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  // Template pesan WhatsApp per kategori (bisa diedit admin)
  const [templates, setTemplates] = useState<GuestTemplates>(() => {
    try {
      const cached = window.localStorage.getItem(GUEST_TEMPLATES_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as Partial<GuestTemplates>;
        return {
          personal: parsed.personal || DEFAULT_GUEST_TEMPLATES.personal,
          keluarga: parsed.keluarga || DEFAULT_GUEST_TEMPLATES.keluarga,
          alumni: parsed.alumni || DEFAULT_GUEST_TEMPLATES.alumni,
        };
      }
    } catch {
      // Abaikan error cache
    }
    return DEFAULT_GUEST_TEMPLATES;
  });
  const [editingTemplateCategory, setEditingTemplateCategory] =
    useState<GuestCategory>('alumni');
  const [isSavingTemplates, setIsSavingTemplates] = useState(false);
  const [templateNotice, setTemplateNotice] = useState('');

  // Notifikasi & aksi daftar
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedState, setCopiedState] = useState<{
    id: string;
    kind: 'message' | 'link';
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Kirim massal cepat & WA Gateway opsional
  const [bulkSendState, setBulkSendState] = useState<{
    isOpen: boolean;
    titleLabel: string;
    queue: GuestEntry[];
  }>({
    isOpen: false,
    titleLabel: '',
    queue: [],
  });
  const [isGatewayOpen, setIsGatewayOpen] = useState(false);
  const [gatewayToken, setGatewayToken] = useState('');
  const [showGatewayToken, setShowGatewayToken] = useState(false);

  const persistGuestsCache = (next: GuestEntry[]) => {
    try {
      window.localStorage.setItem(GUEST_LIST_CACHE_KEY, JSON.stringify(next));
    } catch {
      // Abaikan batas kuota cache
    }
  };

  const persistTemplatesCache = (next: GuestTemplates) => {
    try {
      window.localStorage.setItem(
        GUEST_TEMPLATES_CACHE_KEY,
        JSON.stringify(next)
      );
    } catch {
      // Abaikan batas kuota cache
    }
  };

  const loadGuestsAndTemplates = useCallback(async () => {
    if (!isBrowserOnline()) {
      setIsLoadingGuests(false);
      return;
    }

    setIsLoadingGuests(true);
    setErrorMsg('');

    try {
      const [guestsSnap, templateSnap] = await Promise.all([
        withFirestoreRetry(() =>
          getDocs(
            query(
              collection(db, 'wedding_guests'),
              orderBy('createdAt', 'desc'),
              limit(500)
            )
          )
        ),
        withFirestoreRetry(() =>
          getDoc(doc(db, 'wedding_settings', 'akram_anni_guest_templates'))
        ),
      ]);

      const nextGuests: GuestEntry[] = guestsSnap.docs.map((docSnap) => {
        const d = docSnap.data();
        const rawCat = d.category;
        const category: GuestCategory =
          rawCat === 'keluarga' || rawCat === 'alumni' ? rawCat : 'personal';
        const name = typeof d.name === 'string' ? d.name : 'Tamu Undangan';
        return {
          id: docSnap.id,
          name,
          phone: typeof d.phone === 'string' ? d.phone : '',
          category,
          invitationLink:
            typeof d.invitationLink === 'string' && d.invitationLink.trim()
              ? d.invitationLink
              : buildGuestInvitationUrl(name),
          createdAtIso: toIsoString(d.createdAtIso ?? d.createdAt),
          sentStatus: d.sentStatus === 'sudah' ? 'sudah' : 'belum',
          sentAtIso: typeof d.sentAtIso === 'string' ? d.sentAtIso : '',
        };
      });

      setGuests(nextGuests);
      persistGuestsCache(nextGuests);

      if (templateSnap.exists()) {
        const td = templateSnap.data() as Partial<GuestTemplates>;
        const mergedTemplates: GuestTemplates = {
          personal:
            typeof td.personal === 'string' && td.personal.trim()
              ? td.personal
              : DEFAULT_GUEST_TEMPLATES.personal,
          keluarga:
            typeof td.keluarga === 'string' && td.keluarga.trim()
              ? td.keluarga
              : DEFAULT_GUEST_TEMPLATES.keluarga,
          alumni:
            typeof td.alumni === 'string' && td.alumni.trim()
              ? td.alumni
              : DEFAULT_GUEST_TEMPLATES.alumni,
        };
        setTemplates(mergedTemplates);
        persistTemplatesCache(mergedTemplates);
      }
    } catch {
      setErrorMsg(
        'Gagal memuat daftar tamu terbaru. Periksa koneksi internet lalu tekan Muat Ulang.'
      );
    } finally {
      setIsLoadingGuests(false);
    }
  }, []);

  useEffect(() => {
    void loadGuestsAndTemplates();
    return () => {
      recognitionRef.current?.abort();
    };
  }, [loadGuestsAndTemplates]);

  const stopVoiceInput = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Abaikan
    }
    setIsListeningVoice(false);
  };

  const handleToggleVoiceInput = async () => {
    if (isListeningVoice) {
      stopVoiceInput();
      return;
    }

    setVoiceError('');
    setVoiceIframeNotice('');
    setVoiceFeedback('');
    setVoicePreviewText('');
    setCanRetryMic(false);

    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor) {
      setVoiceError(
        'Browser HP Anda belum mendukung fitur suara. Gunakan Chrome terbaru atau ketik langsung di kolom Nama Tamu.'
      );
      return;
    }

    // Minta izin mikrofon resmi browser HP sebelum menyalakan SpeechRecognition
    if (
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function'
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch (err) {
        const errName = err instanceof DOMException ? err.name : '';
        const errMsg = err instanceof Error ? err.message : '';
        const isPermissionBlocked =
          errName === 'NotAllowedError' ||
          errName === 'PermissionDeniedError' ||
          errName === 'SecurityError' ||
          /denied|not-allowed|permission|blocked/i.test(errMsg);

        if (isEmbeddedIframe() && (isPermissionBlocked || errName === 'NotFoundError')) {
          setVoiceIframeNotice(
            'Mode Preview membatasi akses mikrofon. Buka lewat link Vercel di Chrome untuk langsung memakai fitur suara.'
          );
          return;
        }

        setVoiceError(
          isPermissionBlocked
            ? 'Izin mikrofon belum aktif. Izinkan akses mikrofon di browser Anda lalu coba lagi.'
            : 'Mikrofon belum siap digunakan di perangkat ini. Pastikan mikrofon terhubung dan izin aktif.'
        );
        setCanRetryMic(!isEmbeddedIframe());
        return;
      }
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = 'id-ID';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      recognition.onstart = () => {
        setIsListeningVoice(true);
      };

      recognition.onresult = (event) => {
        let combined = '';
        let hasFinal = false;

        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          combined += res[0]?.transcript ?? '';
          if (res.isFinal) {
            hasFinal = true;
          }
        }

        const spokenText = combined.trim();
        setVoicePreviewText(spokenText);

        if (hasFinal && spokenText) {
          const parsed = parseVoiceGuestTranscript(spokenText);
          if (parsed.name) {
            setGuestName(parsed.name);
          }
          if (parsed.phone) {
            setGuestPhone(parsed.phone);
          }
          setVoiceFeedback(
            parsed.phone
              ? `Terisi otomatis: "${parsed.name}" & No. WA ${parsed.phone}`
              : `Nama terisi otomatis: "${parsed.name}". Silakan pilih kategori lalu Tambah Tamu.`
          );
        }
      };

      recognition.onerror = (event) => {
        setIsListeningVoice(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          if (isEmbeddedIframe()) {
            setVoiceIframeNotice(
              'Mode Preview membatasi akses mikrofon. Buka lewat link Vercel di Chrome untuk langsung memakai fitur suara.'
            );
          } else {
            setVoiceError(
              'Izin mikrofon ditolak. Aktifkan izin mikrofon di pengaturan browser agar fitur suara bisa dipakai.'
            );
            setCanRetryMic(true);
          }
        } else if (event.error === 'no-speech') {
          setVoiceError(
            'Suara belum terdengar. Dekatkan mulut ke mikrofon lalu coba ucapkan lagi.'
          );
        } else if (event.error !== 'aborted') {
          setVoiceError(
            'Suara belum terbaca dengan jelas. Silakan coba tekan tombol mikrofon lagi.'
          );
        }
      };

      recognition.onend = () => {
        setIsListeningVoice(false);
      };

      recognition.start();
    } catch {
      setIsListeningVoice(false);
      if (isEmbeddedIframe()) {
        setVoiceIframeNotice(
          'Mode Preview membatasi akses mikrofon. Buka lewat link Vercel di Chrome untuk langsung memakai fitur suara.'
        );
      } else {
        setVoiceError('Tidak bisa membuka mikrofon. Pastikan izin mikrofon aktif.');
        setCanRetryMic(true);
      }
    }
  };

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = guestName.trim();
    if (!cleanedName) {
      setErrorMsg('Mohon isi Nama Tamu terlebih dahulu.');
      return;
    }

    if (!isBrowserOnline()) {
      setErrorMsg(
        'Sedang tidak ada internet. Sambungkan internet untuk menyimpan tamu.'
      );
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setIsAddingGuest(true);

    const normalizedPhone = normalizeIndonesianPhone(guestPhone);
    const invitationLink = buildGuestInvitationUrl(cleanedName);
    const createdAtIso = new Date().toISOString();

    try {
      const docRef = await withFirestoreRetry(() =>
        addDoc(collection(db, 'wedding_guests'), {
          name: cleanedName,
          phone: normalizedPhone,
          category: guestCategory,
          invitationLink,
          sentStatus: 'belum',
          createdAt: serverTimestamp(),
          createdAtIso,
        })
      );

      const newEntry: GuestEntry = {
        id: docRef.id,
        name: cleanedName,
        phone: normalizedPhone,
        category: guestCategory,
        invitationLink,
        createdAtIso,
        sentStatus: 'belum',
      };

      const nextGuests = [newEntry, ...guests];
      setGuests(nextGuests);
      persistGuestsCache(nextGuests);

      setGuestName('');
      setGuestPhone('');
      setVoicePreviewText('');
      setVoiceFeedback('');
      setSuccessMsg(`"${cleanedName}" berhasil ditambahkan ke daftar tamu!`);
      window.setTimeout(() => setSuccessMsg(''), 3500);
    } catch {
      setErrorMsg(
        'Gagal menyimpan tamu ke server. Periksa koneksi internet Anda lalu coba kembali.'
      );
    } finally {
      setIsAddingGuest(false);
    }
  };

  const handleSaveTemplates = async () => {
    if (!isBrowserOnline()) {
      setErrorMsg(
        'Sedang tidak ada internet. Sambungkan internet untuk menyimpan template pesan.'
      );
      return;
    }

    setIsSavingTemplates(true);
    setTemplateNotice('');
    setErrorMsg('');

    try {
      await withFirestoreRetry(() =>
        setDoc(
          doc(db, 'wedding_settings', 'akram_anni_guest_templates'),
          {
            ...templates,
            updatedAtIso: new Date().toISOString(),
          },
          { merge: true }
        )
      );
      persistTemplatesCache(templates);
      setTemplateNotice('Template pesan WhatsApp berhasil disimpan!');
      window.setTimeout(() => setTemplateNotice(''), 3500);
    } catch {
      setErrorMsg('Gagal menyimpan template pesan. Silakan coba lagi.');
    } finally {
      setIsSavingTemplates(false);
    }
  };

  const handleCopyGuestMessage = async (guest: GuestEntry) => {
    const template = templates[guest.category] || DEFAULT_GUEST_TEMPLATES.personal;
    const messageText = renderGuestMessage(
      template,
      guest.name,
      guest.invitationLink
    );
    await copyTextSafely(messageText);
    setCopiedState({ id: guest.id, kind: 'message' });
    window.setTimeout(() => {
      setCopiedState((curr) => (curr?.id === guest.id ? null : curr));
    }, 2400);
  };

  const handleCopyGuestLink = async (guest: GuestEntry) => {
    await copyTextSafely(guest.invitationLink);
    setCopiedState({ id: guest.id, kind: 'link' });
    window.setTimeout(() => {
      setCopiedState((curr) => (curr?.id === guest.id ? null : curr));
    }, 2400);
  };

  const handleDeleteGuest = async (guest: GuestEntry) => {
    if (!isBrowserOnline()) {
      setErrorMsg('Sambungkan internet sebelum menghapus data tamu.');
      return;
    }

    setDeletingId(guest.id);
    setErrorMsg('');
    try {
      await withFirestoreRetry(() =>
        deleteDoc(doc(db, 'wedding_guests', guest.id))
      );
      const nextGuests = guests.filter((g) => g.id !== guest.id);
      setGuests(nextGuests);
      persistGuestsCache(nextGuests);
      setConfirmDeleteId(null);
      setSuccessMsg(`Tamu "${guest.name}" berhasil dihapus.`);
      window.setTimeout(() => setSuccessMsg(''), 3000);
    } catch {
      setErrorMsg('Gagal menghapus tamu. Silakan coba beberapa saat lagi.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleImportBatchGuests = async (
    rows: Array<{ nama: string; whatsapp: string }>,
    category: GuestCategory
  ): Promise<number> => {
    if (!isBrowserOnline()) {
      throw new Error('offline');
    }

    const baseTime = Date.now();
    const createdEntries: GuestEntry[] = [];
    const chunkSize = 400;

    for (let start = 0; start < rows.length; start += chunkSize) {
      const chunk = rows.slice(start, start + chunkSize);
      const batch = writeBatch(db);

      for (let idx = 0; idx < chunk.length; idx++) {
        const row = chunk[idx];
        const cleanedName = row.nama.trim();
        if (!cleanedName) continue;
        const normalizedPhone = normalizeIndonesianPhone(row.whatsapp);
        const invitationLink = buildGuestInvitationUrl(cleanedName);
        const createdAtIso = new Date(baseTime + start + idx).toISOString();
        const newDocRef = doc(collection(db, 'wedding_guests'));

        batch.set(newDocRef, {
          name: cleanedName,
          phone: normalizedPhone,
          category,
          invitationLink,
          sentStatus: 'belum',
          createdAt: serverTimestamp(),
          createdAtIso,
        });

        createdEntries.push({
          id: newDocRef.id,
          name: cleanedName,
          phone: normalizedPhone,
          category,
          invitationLink,
          createdAtIso,
          sentStatus: 'belum',
        });
      }

      await withFirestoreRetry(() => batch.commit());
    }

    if (createdEntries.length > 0) {
      setGuests((prev) => {
        const next = [...createdEntries.reverse(), ...prev];
        persistGuestsCache(next);
        return next;
      });
    }

    return createdEntries.length;
  };

  const handleSetGuestSentStatus = async (
    guestId: string,
    nextStatus: GuestSentStatus
  ) => {
    const sentAtIso = nextStatus === 'sudah' ? new Date().toISOString() : '';

    setGuests((prev) => {
      const next = prev.map((g) =>
        g.id === guestId ? { ...g, sentStatus: nextStatus, sentAtIso } : g
      );
      persistGuestsCache(next);
      return next;
    });

    if (!isBrowserOnline()) return;

    try {
      await withFirestoreRetry(() =>
        updateDoc(doc(db, 'wedding_guests', guestId), {
          sentStatus: nextStatus,
          sentAtIso,
        })
      );
    } catch {
      // Tetap terjaga di state lokal agar antrean tidak macet
    }
  };

  const handleOpenBulkSendQueue = (
    targetCategory: 'all' | GuestCategory,
    resendAll = false
  ) => {
    const scopedGuests =
      targetCategory === 'all'
        ? guests
        : guests.filter((g) => g.category === targetCategory);

    const queue = resendAll
      ? scopedGuests
      : scopedGuests.filter((g) => g.sentStatus !== 'sudah');

    const titleLabel =
      targetCategory === 'all'
        ? 'Semua Kategori'
        : getGuestCategoryMeta(targetCategory).label;

    setBulkSendState({
      isOpen: true,
      titleLabel,
      queue,
    });
  };

  const normalizedPhonePreview = normalizeIndonesianPhone(guestPhone);
  const generatedLinkPreview = guestName.trim()
    ? buildGuestInvitationUrl(guestName)
    : '';

  const counts = {
    all: guests.length,
    personal: guests.filter((g) => g.category === 'personal').length,
    keluarga: guests.filter((g) => g.category === 'keluarga').length,
    alumni: guests.filter((g) => g.category === 'alumni').length,
  };

  const filteredGuests = guests.filter((guest) => {
    const matchesCategory =
      filterCategory === 'all' || guest.category === filterCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      guest.name.toLowerCase().includes(q) ||
      guest.phone.includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-4">
      {/* 3 SUB-TAB PILL ATAS: TAMBAH TAMU | DAFTAR & KIRIM | TEMPLATE PESAN */}
      <div
        role="tablist"
        aria-label="Sub-menu Daftar Tamu dan Kirim WhatsApp"
        className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-1.5 grid grid-cols-3 gap-1.5"
      >
        {(
          [
            { id: 'add', label: 'Tambah Tamu', icon: UserPlus },
            {
              id: 'list',
              label: `Daftar & Kirim${guests.length > 0 ? ` (${guests.length})` : ''}`,
              icon: Users,
            },
            { id: 'templates', label: 'Template Pesan', icon: MessageSquareText },
          ] as const
        ).map((tab) => {
          const TabIcon = tab.icon;
          const isSelected = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSubTab(tab.id)}
              className={`min-h-[42px] px-2 py-2 rounded-xl text-[12px] sm:text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#68131d] text-white shadow-xs'
                  : 'text-[#5e4b45] hover:bg-[#f8f5f0]'
              }`}
            >
              <TabIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================= SUB-TAB 1: TAMBAH TAMU ================= */}
      {subTab === 'add' && (
        <div className="space-y-4">
          {/* KARTU TAMBAH TAMU MANUAL & VOICE CHAT (SUARA) */}
          <section className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-4 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#68131d]/10 text-[#68131d] flex items-center justify-center shrink-0">
                <UserPlus className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-playfair text-[19px] font-bold text-[#241412] leading-snug">
                  Tambah Tamu Undangan
                </h2>
                <p className="text-[13px] text-[#705e56] mt-0.5 leading-relaxed">
                  Sebutkan nama lewat mikrofon atau ketik manual untuk membuat link undangan pribadi otomatis.
                </p>
              </div>
            </div>

            {/* TOMBOL VOICE CHAT (ISI PAKAI SUARA) */}
            <div className="rounded-xl bg-[#fcfbf9] border border-[#ece3d9] p-3.5 space-y-2.5">
              <button
                type="button"
                onClick={() => void handleToggleVoiceInput()}
                className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 border transition-all cursor-pointer shadow-xs ${
                  isListeningVoice
                    ? 'bg-[#b42318] hover:bg-[#991b1b] text-white border-[#991b1b] animate-pulse'
                    : 'bg-white hover:bg-[#f8f5f0] text-[#68131d] border-[#dfd5ca]'
                }`}
              >
                {isListeningVoice ? (
                  <>
                    <MicOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Sedang Mendengarkan... Ketuk untuk Berhenti</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Bicara untuk Isi Nama</span>
                  </>
                )}
              </button>

              <p className="text-[12px] text-[#6d5950] text-center leading-relaxed">
                Contoh ucapkan: <strong className="text-[#3f2c27]">"Budi Santoso nomor 081234567890"</strong> atau <strong className="text-[#3f2c27]">"Kewa The Gang"</strong>
              </p>

              {voicePreviewText && (
                <div className="rounded-xl bg-white border border-[#e5d9ca] px-3 py-2 text-[12.5px] text-[#3a2824]">
                  <span className="font-semibold text-[#7a6359]">Suara terdengar: </span>
                  <span>“{voicePreviewText}”</span>
                </div>
              )}

              {voiceFeedback && (
                <div
                  role="status"
                  className="rounded-xl bg-[#ecfdf3] border border-[#abefc6] text-[#067647] px-3 py-2 text-[12.5px] font-semibold flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{voiceFeedback}</span>
                </div>
              )}

              {voiceIframeNotice && (
                <div
                  role="status"
                  className="rounded-xl bg-[#fef9ec] border border-[#f2dca0] text-[#7a5813] px-3.5 py-2.5 text-[12.5px] font-medium flex items-start gap-2 leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#a16207]" aria-hidden="true" />
                  <span>{voiceIframeNotice}</span>
                </div>
              )}

              {voiceError && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] px-3.5 py-2.5 text-[12.5px] font-medium space-y-2"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{voiceError}</span>
                  </div>
                  {canRetryMic && (
                    <button
                      type="button"
                      onClick={() => void handleToggleVoiceInput()}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white hover:bg-[#fff5f5] border border-[#f5b8b8] text-[#991b1b] text-[12.5px] font-semibold shadow-xs cursor-pointer transition-colors"
                    >
                      <Mic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Coba Aktifkan Mikrofon Lagi</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* FORM INPUT MANUAL */}
            <form onSubmit={handleAddGuest} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="guest-name-input"
                    className="block text-[13px] font-semibold text-[#3f2c27] mb-1.5"
                  >
                    Nama Tamu / Nama Grup <span className="text-[#b42318]">*</span>
                  </label>
                  <input
                    id="guest-name-input"
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Contoh: Budi Santoso atau Kewa The Gang"
                    required
                    className="w-full h-11 px-3.5 rounded-xl border border-[#dfd5ca] bg-[#fcfbf9] text-sm text-[#241412] placeholder:text-[#a6978f] focus:outline-none focus:bg-white focus:border-[#68131d] focus:ring-2 focus:ring-[#68131d]/12"
                  />
                </div>

                <div>
                  <label
                    htmlFor="guest-phone-input"
                    className="block text-[13px] font-semibold text-[#3f2c27] mb-1.5"
                  >
                    Nomor WhatsApp <span className="text-[#8a776e] font-normal">(Opsional)</span>
                  </label>
                  <input
                    id="guest-phone-input"
                    type="tel"
                    inputMode="tel"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    onBlur={() => {
                      if (guestPhone.trim()) {
                        setGuestPhone(normalizeIndonesianPhone(guestPhone));
                      }
                    }}
                    placeholder="Contoh: 081234567890"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#dfd5ca] bg-[#fcfbf9] text-sm text-[#241412] placeholder:text-[#a6978f] focus:outline-none focus:bg-white focus:border-[#68131d] focus:ring-2 focus:ring-[#68131d]/12"
                  />
                  {normalizedPhonePreview &&
                    guestPhone.trim() !== normalizedPhonePreview && (
                      <p className="text-[11.5px] text-[#0c6b3b] mt-1 font-medium">
                        Otomatis tersimpan sebagai: {normalizedPhonePreview}
                      </p>
                    )}
                </div>
              </div>

              {/* PILIH KATEGORI TAMU */}
              <div>
                <span className="block text-[13px] font-semibold text-[#3f2c27] mb-1.5">
                  Pilih Kategori Tamu
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {GUEST_CATEGORY_OPTIONS.map((cat) => {
                    const isSelected = guestCategory === cat.id;
                    const CatIcon = getCategoryIconComponent(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setGuestCategory(cat.id)}
                        aria-pressed={isSelected}
                        className={`min-h-[52px] px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                          isSelected
                            ? 'bg-[#68131d] text-white border-[#68131d] shadow-xs'
                            : 'bg-[#fcfbf9] text-[#3f2c27] border-[#dfd5ca] hover:bg-[#f5eee4]'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-white/15 text-white'
                              : 'bg-[#68131d]/10 text-[#68131d]'
                          }`}
                        >
                          <CatIcon className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-bold leading-tight">
                            {cat.label}
                          </p>
                          <p
                            className={`text-[11px] leading-tight mt-0.5 line-clamp-1 ${
                              isSelected ? 'text-white/80' : 'text-[#7b675e]'
                            }`}
                          >
                            {cat.hint}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* PRATINJAU LINK OTOMATIS */}
              {generatedLinkPreview && (
                <div className="rounded-xl bg-[#f9f4ec] border border-[#e3d4c1] px-3.5 py-2.5 flex items-center gap-2.5">
                  <Link2 className="w-4 h-4 text-[#68131d] shrink-0" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#7d6255]">
                      Link Undangan Otomatis
                    </p>
                    <p className="text-[12.5px] text-[#2d1a16] font-medium truncate">
                      {generatedLinkPreview}
                    </p>
                  </div>
                </div>
              )}

              {successMsg && (
                <div
                  role="status"
                  className="rounded-xl bg-[#ecfdf3] border border-[#abefc6] text-[#067647] px-3.5 py-2.5 text-[13px] font-semibold flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{successMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] px-3.5 py-2.5 text-[13px] font-medium flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isAddingGuest}
                className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#68131d] hover:bg-[#7d1824] active:scale-[0.99] disabled:opacity-65 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isAddingGuest ? 'Menyimpan Tamu...' : 'Tambah Tamu'}</span>
              </button>
            </form>
          </section>

          {/* KARTU SCAN BUKU / FOTO DAFTAR NAMA */}
          <GuestPhotoScannerCard onImportBatch={handleImportBatchGuests} />
        </div>
      )}

      {/* ================= SUB-TAB 2: DAFTAR & KIRIM ================= */}
      {subTab === 'list' && (
        <section className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h2 className="font-playfair text-[19px] font-bold text-[#241412] leading-tight">
                Daftar Tamu Tersimpan ({guests.length})
              </h2>
              <p className="text-[12.5px] text-[#705e56] mt-0.5">
                Salin pesan atau kirim undangan satu per satu dengan cepat melalui WhatsApp.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadGuestsAndTemplates()}
              disabled={isLoadingGuests}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#dfd5ca] bg-[#fcfbf9] hover:bg-[#f3ebe1] text-[#3f2c27] text-[12.5px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingGuests ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Muat Ulang</span>
            </button>
          </div>

          {successMsg && (
            <div
              role="status"
              className="rounded-xl bg-[#ecfdf3] border border-[#abefc6] text-[#067647] px-3.5 py-2.5 text-[13px] font-semibold flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] px-3.5 py-2.5 text-[13px] font-medium flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Filter Kategori & Cari Nama */}
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setFilterCategory('all')}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-[12.5px] font-semibold border transition-colors cursor-pointer ${
                  filterCategory === 'all'
                    ? 'bg-[#68131d] text-white border-[#68131d]'
                    : 'bg-[#fcfbf9] text-[#4d3732] border-[#dfd5ca] hover:bg-[#f4ede4]'
                }`}
              >
                Semua ({counts.all})
              </button>
              {GUEST_CATEGORY_OPTIONS.map((cat) => {
                const CatIcon = getCategoryIconComponent(cat.id);
                const isSelected = filterCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFilterCategory(cat.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-[12.5px] font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-[#68131d] text-white border-[#68131d]'
                        : 'bg-[#fcfbf9] text-[#4d3732] border-[#dfd5ca] hover:bg-[#f4ede4]'
                    }`}
                  >
                    <CatIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {cat.label} ({counts[cat.id]})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <Search
                className="w-4 h-4 text-[#8c786f] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama tamu atau nomor WhatsApp..."
                className="w-full h-11 rounded-xl border border-[#dfd5ca] bg-[#fcfbf9] pl-10 pr-3.5 text-sm text-[#241412] placeholder:text-[#a6978f] focus:outline-none focus:bg-white focus:border-[#68131d]"
              />
            </div>

            {/* TOMBOL KIRIM MASSAL CEPAT PER KATEGORI */}
            {(() => {
              const scoped =
                filterCategory === 'all'
                  ? guests
                  : guests.filter((g) => g.category === filterCategory);
              const pendingCount = scoped.filter(
                (g) => g.sentStatus !== 'sudah'
              ).length;
              const sentCount = scoped.length - pendingCount;
              const activeCategoryLabel =
                filterCategory === 'all'
                  ? 'Semua Tamu'
                  : getGuestCategoryMeta(filterCategory).label;

              if (scoped.length === 0) return null;

              return (
                <div className="rounded-xl bg-[#fbf7f0] border border-[#e3d4c1] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-[#241412]">
                      Kirim Cepat {activeCategoryLabel}
                    </p>
                    <p className="text-[12px] text-[#6d5950]">
                      Belum dikirim: <strong>{pendingCount}</strong> • Sudah dikirim:{' '}
                      <strong className="text-[#0c6b3b]">{sentCount}</strong>
                    </p>
                  </div>

                  {pendingCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => handleOpenBulkSendQueue(filterCategory, false)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0c6b3b] hover:bg-[#09552e] text-white text-[13px] font-bold inline-flex items-center justify-center gap-2 shadow-xs shrink-0 cursor-pointer"
                    >
                      <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Mulai Kirim Semua ({pendingCount})</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenBulkSendQueue(filterCategory, true)}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-white hover:bg-[#f4ede4] border border-[#d9c8b4] text-[#4d3732] text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Kirim Ulang Semua ({scoped.length})</span>
                    </button>
                  )}
                </div>
              );
            })()}
          </div>

          {/* List Kartu Tamu */}
          {isLoadingGuests && guests.length === 0 ? (
            <p className="text-[13.5px] text-[#7a6962] py-8 text-center">
              Sedang memuat daftar tamu...
            </p>
          ) : filteredGuests.length === 0 ? (
            <div className="text-[13.5px] text-[#7a6962] py-8 px-4 text-center bg-[#fcfbf9] rounded-xl border border-dashed border-[#e2d7ca]">
              {guests.length === 0
                ? 'Belum ada tamu yang ditambahkan. Buka sub-menu Tambah Tamu untuk mengisi daftar tamu.'
                : 'Tidak ada tamu yang cocok dengan filter atau pencarian saat ini.'}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredGuests.map((guest) => {
                const catMeta = getGuestCategoryMeta(guest.category);
                const CatIcon = getCategoryIconComponent(guest.category);
                const isSent = guest.sentStatus === 'sudah';
                const isMsgCopied =
                  copiedState?.id === guest.id && copiedState.kind === 'message';
                const isLinkCopied =
                  copiedState?.id === guest.id && copiedState.kind === 'link';
                const isConfirmingDel = confirmDeleteId === guest.id;
                const isDeleting = deletingId === guest.id;

                return (
                  <article
                    key={guest.id}
                    className="rounded-xl bg-[#fcfbf9] border border-[#ece3d9] p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-[15.5px] font-bold text-[#241412] break-words">
                            {guest.name}
                          </h3>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold bg-white text-[#5c3e35] border border-[#e2d4c3]">
                            <CatIcon className="w-3 h-3 text-[#68131d]" aria-hidden="true" />
                            <span>{catMeta.label}</span>
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11.5px] font-bold border ${
                              isSent
                                ? 'bg-[#e7f8ef] text-[#0c6b3b] border-[#b7ebc9]'
                                : 'bg-[#fef6e7] text-[#8f5b0c] border-[#f4dba8]'
                            }`}
                          >
                            {isSent && <Check className="w-3 h-3 shrink-0" aria-hidden="true" />}
                            <span>{isSent ? 'Sudah Dikirim' : 'Belum Dikirim'}</span>
                          </span>
                        </div>

                        {guest.phone && (
                          <p className="text-[12.5px] text-[#5e4b45] mt-1 font-medium tabular-nums">
                            No. WhatsApp: {guest.phone}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Link Undangan Unik */}
                    <div className="rounded-lg bg-white border border-[#eae0d3] px-3 py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex items-center gap-2">
                        <Link2
                          className="w-3.5 h-3.5 text-[#68131d] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-[12px] text-[#4c3933] truncate">
                          {guest.invitationLink}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopyGuestLink(guest)}
                        className="shrink-0 min-h-[30px] px-2.5 py-1 rounded-md bg-[#f7f2eb] hover:bg-[#ede3d6] text-[#4c3933] text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {isLinkCopied ? (
                          <>
                            <Check className="w-3 h-3 text-[#0c6b3b]" aria-hidden="true" />
                            <span className="text-[#0c6b3b]">Link Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            <span>Salin Link</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Tombol Aksi: Salin Pesan, Ubah Status Kirim & Hapus */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopyGuestMessage(guest)}
                          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-[12.5px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                            isMsgCopied
                              ? 'bg-[#0c6b3b] text-white shadow-xs'
                              : 'bg-[#68131d] hover:bg-[#7d1824] text-white shadow-xs'
                          }`}
                        >
                          {isMsgCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Pesan Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Salin Pesan</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void handleSetGuestSentStatus(
                              guest.id,
                              isSent ? 'belum' : 'sudah'
                            )
                          }
                          className="min-h-[40px] px-3 py-2 rounded-xl bg-white hover:bg-[#f4ede4] border border-[#dfd5ca] text-[#4d3732] text-[12px] font-semibold cursor-pointer"
                        >
                          {isSent ? 'Tandai Belum' : 'Tandai Terkirim'}
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        {isConfirmingDel ? (
                          <>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => void handleDeleteGuest(guest)}
                              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#b42318] hover:bg-[#912018] text-white text-[12px] font-bold disabled:opacity-60 cursor-pointer"
                            >
                              {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[#dfd5ca] text-[#4d3732] text-[12px] font-semibold cursor-pointer"
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(guest.id)}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white hover:bg-[#fef2f2] border border-[#e6d7d5] text-[#9b1c1c] text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ================= SUB-TAB 3: TEMPLATE PESAN ================= */}
      {subTab === 'templates' && (
        <div className="space-y-4">
          {/* KARTU EDITOR TEMPLATE PESAN WHATSAPP */}
          <section className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-4 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#68131d]/10 text-[#68131d] flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-playfair text-[19px] font-bold text-[#241412] leading-snug">
                  Template Pesan WhatsApp
                </h2>
                <p className="text-[13px] text-[#705e56] mt-0.5 leading-relaxed">
                  Atur susunan kata undangan otomatis untuk kategori Personal, Grup Keluarga, dan Grup Alumni.
                </p>
              </div>
            </div>

            {/* Pilih kategori template yang ingin diedit */}
            <div className="grid grid-cols-3 gap-1.5">
              {GUEST_CATEGORY_OPTIONS.map((cat) => {
                const isSelected = editingTemplateCategory === cat.id;
                const CatIcon = getCategoryIconComponent(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setEditingTemplateCategory(cat.id)}
                    className={`min-h-[40px] px-2.5 py-1.5 rounded-xl text-[12px] sm:text-[13px] font-semibold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                      isSelected
                        ? 'bg-[#68131d] text-white border-[#68131d]'
                        : 'bg-[#fcfbf9] text-[#4d3732] border-[#dfd5ca] hover:bg-[#f4ede4]'
                    }`}
                  >
                    <CatIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl bg-[#fbf7f0] border border-[#e5d9ca] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#5e4b45]">
              <p>
                Link &amp; nama tamu akan terisi otomatis saat dikirim. Cukup ubah kata-katanya saja jika perlu (jangan hapus tulisan{' '}
                <strong className="text-[#68131d]">[NAMA_TAMU]</strong> dan{' '}
                <strong className="text-[#68131d]">[LINK_UNDANGAN]</strong>).
              </p>
            </div>

            <div>
              <label
                htmlFor="guest-template-textarea"
                className="block text-[13px] font-semibold text-[#3f2c27] mb-1.5"
              >
                Isi Pesan Kategori {getGuestCategoryMeta(editingTemplateCategory).label}
              </label>
              <textarea
                id="guest-template-textarea"
                rows={12}
                value={templates[editingTemplateCategory]}
                onChange={(e) => {
                  const val = e.target.value;
                  setTemplates((prev) => ({
                    ...prev,
                    [editingTemplateCategory]: val,
                  }));
                }}
                className="w-full rounded-xl border border-[#dfd5ca] bg-[#fcfbf9] px-3.5 py-2.5 text-sm leading-relaxed text-[#241412] focus:outline-none focus:bg-white focus:border-[#68131d] focus:ring-2 focus:ring-[#68131d]/12"
              />
            </div>

            {/* Contoh hasil pesan otomatis untuk nama "Budi Santoso" */}
            <div className="rounded-xl bg-[#f5fbf7] border border-[#cde6d5] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#d9eee0]">
                <span className="text-[12.5px] font-bold text-[#14532d]">
                  Contoh Hasil Pesan
                </span>
                <span className="text-[11.5px] text-[#3b6e50]">
                  Contoh tamu: Budi Santoso
                </span>
              </div>
              <div className="rounded-lg bg-white border border-[#dcefe3] px-3 py-2.5 text-[12.5px] leading-relaxed text-[#241412] whitespace-pre-line break-words max-h-[220px] overflow-y-auto">
                {renderGuestMessage(
                  templates[editingTemplateCategory],
                  'Budi Santoso',
                  buildGuestInvitationUrl('Budi Santoso')
                )}
              </div>
            </div>

            {templateNotice && (
              <div
                role="status"
                className="rounded-xl bg-[#ecfdf3] border border-[#abefc6] text-[#067647] px-3.5 py-2.5 text-[13px] font-semibold flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{templateNotice}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setTemplates((prev) => ({
                    ...prev,
                    [editingTemplateCategory]:
                      DEFAULT_GUEST_TEMPLATES[editingTemplateCategory],
                  }))
                }
                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#dfd5ca] bg-[#fcfbf9] hover:bg-[#f3ebe1] text-[#5e4b45] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kembalikan Teks Bawaan</span>
              </button>

              <button
                type="button"
                disabled={isSavingTemplates}
                onClick={() => void handleSaveTemplates()}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#68131d] hover:bg-[#7d1824] disabled:opacity-65 text-white text-[13.5px] font-bold inline-flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isSavingTemplates ? 'Menyimpan...' : 'Simpan Template Pesan'}
                </span>
              </button>
            </div>
          </section>

          {/* KARTU PENGATURAN KIRIM OTOMATIS / WA GATEWAY (OPSIONAL) */}
          <section className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => setIsGatewayOpen((v) => !v)}
              aria-expanded={isGatewayOpen}
              className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-[#fcfbf9] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#68131d]/10 text-[#68131d] flex items-center justify-center shrink-0">
                  <Settings className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-playfair text-[17px] font-bold text-[#241412] leading-tight">
                    Kirim Otomatis / WA Gateway (Opsional)
                  </h2>
                  <p className="text-[12.5px] text-[#705e56] mt-0.5">
                    Masukkan token layanan WhatsApp jika ingin mengirim pesan otomatis di belakang layar.
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-[#68131d] shrink-0 transition-transform duration-200 ${
                  isGatewayOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {isGatewayOpen && (
              <div className="p-4 pt-3 border-t border-[#efe8de] space-y-3">
                <p className="text-[12.5px] text-[#5e4b45] leading-relaxed bg-[#fbf7f0] rounded-xl border border-[#e5d9ca] p-3">
                  Opsional: jika Anda berlangganan layanan kirim pesan seperti <strong>Fonnte</strong>, masukkan token di bawah ini agar tombol <strong>Kirim Otomatis</strong> tersedia. Token hanya tersimpan sementara selama halaman terbuka.
                </p>

                <div>
                  <label
                    htmlFor="wa-gateway-token-input"
                    className="block text-[13px] font-semibold text-[#3f2c27] mb-1.5"
                  >
                    Token Layanan WA Gateway (Fonnte)
                  </label>
                  <div className="relative">
                    <input
                      id="wa-gateway-token-input"
                      type={showGatewayToken ? 'text' : 'password'}
                      value={gatewayToken}
                      onChange={(e) => setGatewayToken(e.target.value)}
                      placeholder="Tempel Token Fonnte di sini (opsional)"
                      autoComplete="off"
                      className="w-full h-11 rounded-xl border border-[#dfd5ca] bg-[#fcfbf9] pl-3.5 pr-11 text-sm text-[#241412] placeholder:text-[#a6978f] focus:outline-none focus:bg-white focus:border-[#68131d]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowGatewayToken((v) => !v)}
                      aria-label={showGatewayToken ? 'Sembunyikan Token' : 'Lihat Token'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg text-[#6d5950] hover:bg-[#efe8de] flex items-center justify-center cursor-pointer"
                    >
                      {showGatewayToken ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {gatewayToken.trim() && (
                  <p className="text-[12px] font-semibold text-[#0c6b3b] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      Token aktif sementara. Gunakan tombol Mulai Kirim Semua di sub-menu Daftar &amp; Kirim.
                    </span>
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      <GuestBulkSendModal
        isOpen={bulkSendState.isOpen}
        titleLabel={bulkSendState.titleLabel}
        queue={bulkSendState.queue}
        templates={templates}
        gatewayToken={gatewayToken}
        onMarkSent={(id) => handleSetGuestSentStatus(id, 'sudah')}
        onClose={() =>
          setBulkSendState((prev) => ({
            ...prev,
            isOpen: false,
          }))
        }
      />
    </div>
  );
}
