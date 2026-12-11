import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Edit3,
  HeartHandshake,
  ImagePlus,
  Link2,
  Loader2,
  Mic,
  MicOff,
  Phone,
  RotateCcw,
  Search,
  Send,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { WEDDING_DATA, type WeddingData } from '../../data/weddingData';
import {
  addBulkGuestsToFirestore,
  addGuestToFirestore,
  createGuestDocId,
  deleteGuestFromFirestore,
  formatFirestoreErrorIndonesian,
  subscribeGuestList,
  updateGuestInFirestore,
  updateGuestStatusInFirestore,
  type GuestRecord,
  type GuestSendStatus,
  type NewGuestPayload,
} from '../../firebase';
import { bugisInstrument } from '../../utils/bugisInstrument';
import { copyTextToClipboard, normalizeWhatsappNumber } from '../../utils/weddingHelpers';
import {
  detectInAppWebView,
  evaluateGuestPhone,
  parseBulkGuestNotes,
  parseIndonesianVoiceGuest,
  type ParsedGuestRow,
} from '../../utils/voiceGuestParser';
import {
  scanHandwritingGuestPhoto,
  transcribeGuestVoiceAudio,
} from '../../utils/handwritingScanner';

interface AdminGuestLinkTabProps {
  draft: WeddingData;
  onChange: (updater: (prev: WeddingData) => WeddingData) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

type SenderSubTab = 'personal' | 'keluarga' | 'alumni';
type QuickToolPanel = 'none' | 'photo' | 'paste' | 'voice';

const LOCAL_GUEST_STORAGE_KEY = 'saoraja_daftar_tamu_cache_v1';

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: {
    results: ArrayLike<ArrayLike<{ transcript: string }>>;
  }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionConstructor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

// Guest links only ever point at the invitation itself: the website address plus
// "/" (or "/akram-anni/"). Any other path — such as the secret admin address — is
// dropped, so guests can never receive a way into the admin page.
function toGuestInvitationBase(rawUrl: string): string {
  try {
    const url = new URL(rawUrl.trim());
    const keepsPrefix = url.pathname.toLowerCase().startsWith('/akram-anni');
    return `${url.origin}${keepsPrefix ? '/akram-anni/' : '/'}`;
  } catch {
    return getDefaultBaseUrl();
  }
}

function getDefaultBaseUrl(): string {
  if (typeof window === 'undefined') return 'https://undangan.vercel.app/';
  const keepsPrefix = window.location.pathname.toLowerCase().startsWith('/akram-anni');
  return `${window.location.origin}${keepsPrefix ? '/akram-anni/' : '/'}`;
}

function buildInvitationLink(baseUrl: string, recipientName: string): string {
  const cleanBase = toGuestInvitationBase(baseUrl || getDefaultBaseUrl());
  return `${cleanBase}?to=${encodeURIComponent(recipientName.trim() || 'Tamu Undangan')}`;
}

const EXACT_PERSONAL_TEMPLATE = [
  `_Assalamualaikum Warahmatullahi Wabarakatuh_`,
  ``,
  `Tanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i *[NAMA_TAMU]* untuk menghadiri acara kami.`,
  ``,
  `*Berikut link undangan kami*, untuk info lengkap dari acara bisa kunjungi :`,
  ``,
  `[LINK_UNDANGAN_OTOMATIS]`,
  ``,
  `*Harap dibuka dengan chrome*`,
  ``,
  `Merupakan suatu kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan untuk hadir dan memberikan doa restu.`,
  ``,
  `*Mohon maaf perihal undangan hanya di bagikan melalui pesan ini.*`,
  ``,
  `Terima kasih banyak atas perhatiannya.`,
  ``,
  `_Wassalamualaikum Warahmatullahi Wabarakatuh_`,
  ``,
  `Salam Hormat`,
  `Anni & Akram`,
].join('\n');

const EXACT_FAMILY_TEMPLATE = WEDDING_DATA.waTemplates.keluarga;
const EXACT_ALUMNI_TEMPLATE = WEDDING_DATA.waTemplates.alumni;

const INITIAL_SAMPLE_GUESTS: GuestRecord[] = [
  {
    id: 'sample-personal-1',
    nama: 'Ardiansyah, BTC & Pasangan',
    nomorWa: '6281328032906',
    kategori: 'personal',
    statusKirim: 'belum',
    dibuatPada: null,
    createdAtMs: Date.now() - 20000,
  },
];

function loadSavedGuests(): GuestRecord[] {
  if (typeof window === 'undefined') return INITIAL_SAMPLE_GUESTS;
  try {
    const raw = window.localStorage.getItem(LOCAL_GUEST_STORAGE_KEY);
    if (!raw) return INITIAL_SAMPLE_GUESTS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_SAMPLE_GUESTS;
  } catch {
    return INITIAL_SAMPLE_GUESTS;
  }
}

function persistGuestsLocally(items: GuestRecord[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_GUEST_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function AdminGuestLinkTab({ draft, onChange, onNotify }: AdminGuestLinkTabProps) {
  const [activeSubTab, setActiveSubTab] = useState<SenderSubTab>('personal');
  const [activeTool, setActiveTool] = useState<QuickToolPanel>('none');

  // Guest Queue State
  const [guests, setGuests] = useState<GuestRecord[]>(() => loadSavedGuests());
  const [isQueueCloudSynced, setIsQueueCloudSynced] = useState(false);
  const [queueSyncError, setQueueSyncError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | GuestSendStatus>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showBaseUrlBox, setShowBaseUrlBox] = useState(false);

  // Manual Personal Entry State
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [isAddingManual, setIsAddingManual] = useState(false);

  // Inline Edit Phone inside Queue
  const [editingGuestId, setEditingGuestId] = useState<string | null>(null);
  const [editingGuestName, setEditingGuestName] = useState('');
  const [editingGuestPhone, setEditingGuestPhone] = useState('');

  // Photo Scanner State
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const [isScanningPhoto, setIsScanningPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoReviewRows, setPhotoReviewRows] = useState<ParsedGuestRow[]>([]);

  // Bulk Paste Notes State
  const [pasteText, setPasteText] = useState('');
  const [pasteReviewRows, setPasteReviewRows] = useState<ParsedGuestRow[]>([]);

  // 1-Guest Voice Input State
  const speechRecRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribingAudio, setIsTranscribingAudio] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceName, setVoiceName] = useState('');
  const [voicePhone, setVoicePhone] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [useAudioFallback, setUseAudioFallback] = useState(false);

  // Sub-Tab B (Grup Keluarga) & Sub-Tab C (Grup Alumni) State
  const [familyGroupName, setFamilyGroupName] = useState('Keluarga Besar');
  const [familyTemplate, setFamilyTemplate] = useState(
    () => draft.waTemplates?.keluarga || EXACT_FAMILY_TEMPLATE
  );
  const [alumniGroupName, setAlumniGroupName] = useState('Rekan-rekan Alumni');
  const [alumniTemplate, setAlumniTemplate] = useState(
    () => draft.waTemplates?.alumni || EXACT_ALUMNI_TEMPLATE
  );

  const webViewInfo = useMemo(() => detectInAppWebView(), []);
  const hasBrowserSpeech = useMemo(() => Boolean(getSpeechRecognitionConstructor()), []);
  const hasReceivedCloudSnapshotRef = useRef(false);

  // Subscribe to saved guest queue in Firestore
  useEffect(() => {
    const unsub = subscribeGuestList(
      (remoteItems) => {
        setIsQueueCloudSynced(true);
        setQueueSyncError(null);
        // Preserve initial sample row only on first empty snapshot if no real cloud guests exist yet
        if (remoteItems.length > 0 || hasReceivedCloudSnapshotRef.current) {
          hasReceivedCloudSnapshotRef.current = true;
          setGuests(remoteItems);
          persistGuestsLocally(remoteItems);
        } else {
          hasReceivedCloudSnapshotRef.current = true;
        }
      },
      (err) => {
        setIsQueueCloudSynced(false);
        setQueueSyncError(formatFirestoreErrorIndonesian(err));
      }
    );
    return () => unsub();
  }, []);

  // Release microphone cleanly whenever switching sub-tabs, switching tools, or unmounting
  useEffect(() => {
    if (activeSubTab !== 'personal' || activeTool !== 'voice') {
      try {
        speechRecRef.current?.stop();
      } catch {
        // Ignore
      }
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // Ignore
      }
      setIsListening(false);
    }
  }, [activeSubTab, activeTool]);

  useEffect(() => {
    return () => {
      try {
        speechRecRef.current?.stop();
      } catch {
        // Ignore
      }
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // Ignore
      }
    };
  }, []);

  const baseUrl = useMemo(() => {
    const configured = draft.waTemplates?.baseUrl?.trim();
    return configured && configured.length > 0 ? toGuestInvitationBase(configured) : getDefaultBaseUrl();
  }, [draft.waTemplates?.baseUrl]);

  // Build exact personal WhatsApp message & wa.me link
  const buildPersonalMessageAndUrl = (guestName: string, rawPhone: string) => {
    const personalLink = buildInvitationLink(baseUrl, guestName);
    const message = EXACT_PERSONAL_TEMPLATE.replace(/\[NAMA_TAMU\]/g, guestName.trim())
      .replace(/\[LINK_UNDANGAN_OTOMATIS\]/g, personalLink)
      .replace(/\[LINK_UNDANGAN\]/g, personalLink);
    const normalizedPhone = normalizeWhatsappNumber(rawPhone);
    const whatsappUrl = normalizedPhone
      ? `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    return { personalLink, message, normalizedPhone, whatsappUrl };
  };

  // Build Family Group message & WhatsApp share URL
  const familyDispatch = useMemo(() => {
    const cleanGroup = familyGroupName.trim() || 'Keluarga Besar';
    const link = buildInvitationLink(baseUrl, cleanGroup);
    const message = familyTemplate
      .replace(/\[SEBUTAN_GRUP_KELUARGA\]/g, cleanGroup)
      .replace(/\[NAMA_TAMU\]/g, cleanGroup)
      .replace(/\[LINK_UNDANGAN_OTOMATIS\]/g, link)
      .replace(/\[LINK_UNDANGAN\]/g, link);
    const shareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    return { cleanGroup, link, message, shareUrl };
  }, [baseUrl, familyGroupName, familyTemplate]);

  // Build Alumni Group message & WhatsApp share URL
  const alumniDispatch = useMemo(() => {
    const cleanGroup = alumniGroupName.trim() || 'Rekan-rekan Alumni';
    const link = buildInvitationLink(baseUrl, cleanGroup);
    const message = alumniTemplate
      .replace(/\[NAMA_GRUP_ALUMNI\]/g, cleanGroup)
      .replace(/\[NAMA_TAMU\]/g, cleanGroup)
      .replace(/\[LINK_UNDANGAN_OTOMATIS\]/g, link)
      .replace(/\[LINK_UNDANGAN\]/g, link);
    const shareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    return { cleanGroup, link, message, shareUrl };
  }, [alumniGroupName, alumniTemplate, baseUrl]);

  // Copy Helper
  const handleCopy = async (key: string, text: string, label: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      onNotify(`${label} berhasil disalin.`);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 2200);
    } else {
      onNotify('Gagal menyalin otomatis. Silakan salin manual.', 'error');
    }
  };

  // Add batch of verified rows to "Daftar Tamu Siap Kirim" with deterministic Firestore IDs
  const pushRowsToQueue = async (
    rowsToAdd: { name: string; phone: string }[],
    sourceLabel: string
  ) => {
    const cleaned = rowsToAdd
      .map((row) => ({
        id: createGuestDocId(),
        nama: row.name.trim(),
        nomorWa: normalizeWhatsappNumber(row.phone),
        kategori: 'personal' as const,
      }))
      .filter((item) => item.nama.length > 0);

    if (cleaned.length === 0) {
      onNotify('Belum ada nama tamu yang siap dimasukkan.', 'error');
      return;
    }

    const now = Date.now();
    const optimistic: GuestRecord[] = cleaned.map((item, idx) => ({
      id: item.id,
      nama: item.nama,
      nomorWa: item.nomorWa,
      kategori: 'personal',
      statusKirim: 'belum',
      dibuatPada: null,
      createdAtMs: now + idx,
    }));

    setGuests((prev) => {
      const withoutSample = prev.filter((g) => !g.id.startsWith('sample-'));
      const next = [...optimistic, ...withoutSample];
      persistGuestsLocally(next);
      return next;
    });

    try {
      const payloads: NewGuestPayload[] = cleaned;
      if (payloads.length === 1) {
        await addGuestToFirestore(payloads[0]);
      } else {
        await addBulkGuestsToFirestore(payloads);
      }
      setIsQueueCloudSynced(true);
      setQueueSyncError(null);
      onNotify(`${cleaned.length} tamu dari ${sourceLabel} Tersimpan Permanen ✓`);
    } catch (err) {
      const errMsg = formatFirestoreErrorIndonesian(err);
      setQueueSyncError(errMsg);
      onNotify(`${cleaned.length} tamu masuk di perangkat ini. ${errMsg}`, 'error');
    }
  };

  // Manual 1-guest submit
  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim()) {
      onNotify('Tuliskan nama tamu terlebih dahulu.', 'error');
      return;
    }
    setIsAddingManual(true);
    try {
      await pushRowsToQueue(
        [{ name: manualName.trim(), phone: manualPhone.trim() }],
        'ketikan manual'
      );
      setManualName('');
      setManualPhone('');
    } finally {
      setIsAddingManual(false);
    }
  };

  // =========================================================================
  // TOOL 1: HANDWRITING PHOTO SCANNER
  // =========================================================================
  const handlePhotoFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoError(null);
    setIsScanningPhoto(true);
    setActiveTool('photo');

    try {
      const extracted = await scanHandwritingGuestPhoto(file);
      setPhotoReviewRows(extracted);
      const warningCount = extracted.filter((r) => r.needsPhoneCheck).length;
      if (warningCount > 0) {
        onNotify(
          `${extracted.length} baris terbaca! Periksa ${warningCount} nomor bertanda kuning sebelum simpan.`
        );
      } else {
        onNotify(`${extracted.length} baris catatan tamu berhasil dibaca!`);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Foto catatan belum bisa dibaca. Coba foto di tempat terang dan tidak buram.';
      setPhotoError(msg);
      onNotify(msg, 'error');
    } finally {
      setIsScanningPhoto(false);
    }
  };

  const updatePhotoReviewRow = (id: string, field: 'name' | 'phone', value: string) => {
    setPhotoReviewRows((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        if (field === 'name') {
          return { ...row, name: value };
        }
        const evalRes = evaluateGuestPhone(value);
        return {
          ...row,
          phone: value,
          normalizedPhone: evalRes.normalizedPhone,
          digitCount: evalRes.digitCount,
          needsPhoneCheck: evalRes.needsPhoneCheck,
        };
      })
    );
  };

  const handleCommitPhotoRows = async () => {
    if (photoReviewRows.length === 0) return;
    await pushRowsToQueue(
      photoReviewRows.map((r) => ({ name: r.name, phone: r.phone })),
      'foto catatan'
    );
    setPhotoReviewRows([]);
    setActiveTool('none');
  };

  // =========================================================================
  // TOOL 2: BULK PASTE FROM WHATSAPP / PHONE NOTES
  // =========================================================================
  const handlePasteTextChange = (val: string) => {
    setPasteText(val);
    setPasteReviewRows(parseBulkGuestNotes(val));
  };

  const updatePasteReviewRow = (id: string, field: 'name' | 'phone', value: string) => {
    setPasteReviewRows((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        if (field === 'name') return { ...row, name: value };
        const evalRes = evaluateGuestPhone(value);
        return {
          ...row,
          phone: value,
          normalizedPhone: evalRes.normalizedPhone,
          digitCount: evalRes.digitCount,
          needsPhoneCheck: evalRes.needsPhoneCheck,
        };
      })
    );
  };

  const handleCommitPasteRows = async () => {
    if (pasteReviewRows.length === 0) {
      onNotify('Tempel daftar tamu terlebih dahulu di kotak atas.', 'error');
      return;
    }
    await pushRowsToQueue(
      pasteReviewRows.map((r) => ({ name: r.name, phone: r.phone })),
      'tempelan catatan'
    );
    setPasteText('');
    setPasteReviewRows([]);
    setActiveTool('none');
  };

  // =========================================================================
  // TOOL 3: 1-GUEST-PER-TAP INDONESIAN VOICE INPUT
  // =========================================================================
  const stopVoiceCapture = () => {
    try {
      speechRecRef.current?.stop();
    } catch {
      // Ignore
    }
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch {
      // Ignore
    }
    setIsListening(false);
  };

  const startBrowserSpeechRecognition = () => {
    const SpeechRec = getSpeechRecognitionConstructor();
    if (!SpeechRec) {
      setUseAudioFallback(true);
      void startAudioFallbackRecording();
      return;
    }

    // Pause background music so microphone captures voice cleanly
    bugisInstrument.pause();

    setVoiceError(null);
    setVoiceTranscript('');

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'id-ID';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0]?.transcript || '';
        }
        const cleanTranscript = combined.trim();
        setVoiceTranscript(cleanTranscript);
        const parsed = parseIndonesianVoiceGuest(cleanTranscript);
        setVoiceName(parsed.name);
        setVoicePhone(parsed.normalizedPhone || parsed.phone);
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceError(
            'Izin mikrofon belum diaktifkan. Tekan "Izinkan" di browser atau buka link ini di Google Chrome.'
          );
        } else if (event.error === 'no-speech') {
          setVoiceError(
            'Suara belum terdengar. Tekan tombol mikrofon lalu sebutkan 1 nama & nomor HP dengan jelas.'
          );
        } else {
          setVoiceError(
            'Mikrofon browser terkendala. Coba pakai mode Rekam Suara Cadangan atau buka lewat Google Chrome.'
          );
          setUseAudioFallback(true);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      speechRecRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setUseAudioFallback(true);
      setVoiceError(
        'Browser ini tidak mendukung mikrofon langsung. Tekan tombol di bawah untuk rekam suara cadangan.'
      );
    }
  };

  const startAudioFallbackRecording = async () => {
    setVoiceError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setVoiceError(
        'Browser ini tidak mengizinkan rekaman mikrofon. Silakan buka halaman ini di Google Chrome.'
      );
      return;
    }

    // Pause background music before recording microphone audio
    bugisInstrument.pause();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setIsListening(false);
        const blob = new Blob(audioChunksRef.current, {
          type: preferredMime || 'audio/webm',
        });
        if (blob.size < 400) {
          setVoiceError('Rekaman terlalu singkat. Tekan tombol lalu sebutkan nama & nomor WA.');
          return;
        }
        setIsTranscribingAudio(true);
        try {
          const parsed = await transcribeGuestVoiceAudio(blob);
          setVoiceTranscript(parsed.rawTranscript);
          setVoiceName(parsed.name);
          setVoicePhone(parsed.normalizedPhone || parsed.phone);
          onNotify('Suara berhasil diubah jadi teks! Periksa sebentar lalu simpan.');
        } catch (err) {
          const msg =
            err instanceof Error
              ? err.message
              : 'Suara belum terbaca. Coba ulangi atau ketik manual.';
          setVoiceError(msg);
          onNotify(msg, 'error');
        } finally {
          setIsTranscribingAudio(false);
        }
      };

      mediaRecorderRef.current = recorder;
      setIsListening(true);
      recorder.start();
    } catch {
      setIsListening(false);
      setVoiceError(
        'Izin mikrofon ditolak atau tidak tersedia. Buka halaman ini di Google Chrome untuk merekam suara.'
      );
    }
  };

  const handleToggleVoiceButton = () => {
    if (isListening) {
      stopVoiceCapture();
      return;
    }
    if (useAudioFallback || !hasBrowserSpeech || webViewInfo.isInApp) {
      void startAudioFallbackRecording();
    } else {
      startBrowserSpeechRecognition();
    }
  };

  const voicePhoneEval = useMemo(() => evaluateGuestPhone(voicePhone), [voicePhone]);
  const manualPhoneEval = useMemo(() => evaluateGuestPhone(manualPhone), [manualPhone]);

  const handleCommitVoiceGuest = async () => {
    if (!voiceName.trim()) {
      onNotify('Nama tamu masih kosong. Silakan isi atau sebutkan ulang.', 'error');
      return;
    }
    await pushRowsToQueue(
      [{ name: voiceName.trim(), phone: voicePhone.trim() }],
      'input suara'
    );
    setVoiceTranscript('');
    setVoiceName('');
    setVoicePhone('');
    setVoiceError(null);
  };

  // =========================================================================
  // QUEUE ACTIONS (MARK SENT, INLINE EDIT, DELETE)
  // =========================================================================
  const handleMarkStatus = async (guest: GuestRecord, nextStatus: GuestSendStatus) => {
    setGuests((prev) => {
      const next = prev.map((item) =>
        item.id === guest.id ? { ...item, statusKirim: nextStatus } : item
      );
      persistGuestsLocally(next);
      return next;
    });
    try {
      if (!guest.id.startsWith('local-') && !guest.id.startsWith('sample-')) {
        await updateGuestStatusInFirestore(guest.id, nextStatus);
      }
    } catch (err) {
      setQueueSyncError(formatFirestoreErrorIndonesian(err));
    }
  };

  const handleDeleteGuest = async (guest: GuestRecord) => {
    if (!window.confirm(`Hapus "${guest.nama}" dari daftar tamu?`)) return;
    setGuests((prev) => {
      const next = prev.filter((item) => item.id !== guest.id);
      persistGuestsLocally(next);
      return next;
    });
    try {
      if (!guest.id.startsWith('local-') && !guest.id.startsWith('sample-')) {
        await deleteGuestFromFirestore(guest.id);
      }
    } catch (err) {
      setQueueSyncError(formatFirestoreErrorIndonesian(err));
    }
    onNotify(`"${guest.nama}" dihapus dari daftar.`);
  };

  const handleSaveInlineEdit = async (guestId: string) => {
    const cleanName = editingGuestName.trim();
    if (!cleanName) {
      onNotify('Nama tamu tidak boleh kosong.', 'error');
      return;
    }
    const cleanPhone = normalizeWhatsappNumber(editingGuestPhone);
    setGuests((prev) => {
      const next = prev.map((g) =>
        g.id === guestId ? { ...g, nama: cleanName, nomorWa: cleanPhone } : g
      );
      persistGuestsLocally(next);
      return next;
    });
    setEditingGuestId(null);

    try {
      if (!guestId.startsWith('local-') && !guestId.startsWith('sample-')) {
        await updateGuestInFirestore(guestId, { nama: cleanName, nomorWa: cleanPhone });
      }
      onNotify('Perubahan data tamu Tersimpan Permanen ✓');
    } catch (err) {
      const errMsg = formatFirestoreErrorIndonesian(err);
      setQueueSyncError(errMsg);
      onNotify(errMsg, 'error');
    }
  };

  // Filtered personal queue
  const personalGuests = useMemo(() => {
    return guests.filter((g) => {
      if (statusFilter !== 'all' && g.statusKirim !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return g.nama.toLowerCase().includes(q) || g.nomorWa.toLowerCase().includes(q);
      }
      return true;
    });
  }, [guests, searchQuery, statusFilter]);

  const sentCount = guests.filter((g) => g.statusKirim === 'terkirim').length;
  const unsentCount = guests.length - sentCount;

  return (
    <div className="space-y-6">
      {/* ================================================================== */}
      {/* 3 SUB-TABS: TAMU PERSONAL · GRUP KELUARGA · GRUP ALUMNI            */}
      {/* ================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {(
          [
            {
              id: 'personal',
              title: 'Tamu Personal',
              subtitle: 'Kirim 1 per 1 ke nomor WA',
              icon: <User className="w-5 h-5 shrink-0" />,
            },
            {
              id: 'keluarga',
              title: 'Grup Keluarga',
              subtitle: 'Bagikan ke grup keluarga besar',
              icon: <HeartHandshake className="w-5 h-5 shrink-0" />,
            },
            {
              id: 'alumni',
              title: 'Grup Alumni / Komunitas',
              subtitle: 'Bagikan ke grup teman & rekan',
              icon: <Building2 className="w-5 h-5 shrink-0" />,
            },
          ] as const
        ).map((tab) => {
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              className={`min-h-[60px] p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                active
                  ? 'bg-[#E7C97E] text-[#0A2E23] border-[#FFFDF8] shadow-[0_10px_24px_rgba(0,0,0,0.35)]'
                  : 'bg-[#0D3528] text-[#F7F3EA] border-[#C9A24B]/35 hover:border-[#E7C97E]/75'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  active ? 'bg-[#0A2E23]/15 text-[#0A2E23]' : 'bg-[#154837] text-[#E7C97E]'
                }`}
              >
                {tab.icon}
              </div>
              <div className="min-w-0">
                <p className="font-sans text-sm font-extrabold leading-tight">{tab.title}</p>
                <p
                  className={`text-xs mt-0.5 leading-snug ${
                    active ? 'text-[#0A2E23]/80' : 'text-[#F7F3EA]/70'
                  }`}
                >
                  {tab.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Optional Editable Invitation Web Address (Collapsed by default so UI stays clean) */}
      <div className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/35 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#F7F3EA]/85 min-w-0">
            <Link2 className="w-4 h-4 text-[#E7C97E] shrink-0" />
            <span className="truncate">
              Alamat undangan otomatis: <strong className="text-[#E7C97E]">{baseUrl}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowBaseUrlBox((prev) => !prev)}
            className="text-xs font-bold text-[#E7C97E] underline underline-offset-4 cursor-pointer shrink-0 py-1"
          >
            {showBaseUrlBox ? 'Tutup' : 'Ubah Alamat Website'}
          </button>
        </div>

        {showBaseUrlBox && (
          <div className="mt-3 pt-3 border-t border-[#C9A24B]/25 space-y-1.5">
            <label className="block text-xs font-semibold text-[#E7C97E]">
              Alamat Website Undangan Anda (Opsional)
            </label>
            <input
              type="url"
              value={draft.waTemplates?.baseUrl ?? baseUrl}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  waTemplates: {
                    ...prev.waTemplates,
                    baseUrl: e.target.value,
                  },
                }))
              }
              placeholder="https://nama-undangan-anda.com/"
              className="w-full min-h-[46px] rounded-xl bg-[#072018] border border-[#C9A24B]/45 px-3.5 py-2 text-sm text-[#F7F3EA] focus:outline-none focus:border-[#E7C97E]"
            />
            <p className="text-xs text-[#F7F3EA]/65">
              Biarkan otomatis sesuai alamat saat ini jika sudah benar. Nama tamu akan ditambahkan otomatis di belakang link.
            </p>
          </div>
        )}
      </div>

      {/* ================================================================== */}
      {/* SUB-TAB A — TAMU PERSONAL (KIRIM 1 PER 1)                          */}
      {/* ================================================================== */}
      {activeSubTab === 'personal' && (
        <div className="space-y-6">
          {/* LANGKAH 1: 3 CARA CEPAT MASUKKAN TAMU */}
          <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/45 p-5 space-y-4">
            <div className="space-y-1">
              <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#E7C97E]/20 border border-[#E7C97E]/50 text-xs font-bold text-[#E7C97E]">
                Langkah 1
              </span>
              <h3 className="font-serif text-xl font-semibold text-[#F7F3EA]">
                Cara Cepat Masukkan Daftar Tamu
              </h3>
              <p className="text-sm text-[#F7F3EA]/75">
                Pilih salah satu cara termudah di bawah ini: foto buku catatan, tempel dari WhatsApp/Catatan HP, atau sebutkan pakai suara.
              </p>
            </div>

            {/* Hidden File Inputs for Photo Scanner (Camera + Gallery) */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoFileSelected}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoFileSelected}
              className="hidden"
            />

            {/* 3 Big Beginner-Friendly Quick-Input Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* 1. Foto Catatan Tamu */}
              <button
                type="button"
                onClick={() =>
                  setActiveTool((prev) => (prev === 'photo' ? 'none' : 'photo'))
                }
                className={`min-h-[76px] p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3 ${
                  activeTool === 'photo'
                    ? 'bg-[#17523E] border-[#E7C97E] shadow-lg'
                    : 'bg-[#08221A] border-[#C9A24B]/40 hover:border-[#E7C97E]'
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-[#E7C97E] text-[#0A2E23] flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#F7F3EA] leading-snug">
                    📷 Foto Catatan Tamu (Baca Tulisan Tangan)
                  </p>
                  <p className="text-xs text-[#F7F3EA]/70 mt-1">
                    Foto daftar tamu di kertas, otomatis terbaca nama &amp; nomornya.
                  </p>
                </div>
              </button>

              {/* 2. Tempel Daftar dari Catatan / WA */}
              <button
                type="button"
                onClick={() =>
                  setActiveTool((prev) => (prev === 'paste' ? 'none' : 'paste'))
                }
                className={`min-h-[76px] p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3 ${
                  activeTool === 'paste'
                    ? 'bg-[#17523E] border-[#E7C97E] shadow-lg'
                    : 'bg-[#08221A] border-[#C9A24B]/40 hover:border-[#E7C97E]'
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-[#E7C97E] text-[#0A2E23] flex items-center justify-center shrink-0">
                  <ClipboardPaste className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#F7F3EA] leading-snug">
                    📋 Tempel Daftar dari Catatan / WA
                  </p>
                  <p className="text-xs text-[#F7F3EA]/70 mt-1">
                    Salin daftar dari chat WA atau Catatan HP lalu tempel sekaligus.
                  </p>
                </div>
              </button>

              {/* 3. Sebut 1 Nama & Nomor WA (Suara) */}
              <button
                type="button"
                onClick={() => {
                  setActiveTool((prev) => (prev === 'voice' ? 'none' : 'voice'));
                  setVoiceError(null);
                }}
                className={`min-h-[76px] p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3 ${
                  activeTool === 'voice'
                    ? 'bg-[#17523E] border-[#E7C97E] shadow-lg'
                    : 'bg-[#08221A] border-[#C9A24B]/40 hover:border-[#E7C97E]'
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-[#E7C97E] text-[#0A2E23] flex items-center justify-center shrink-0">
                  <Mic className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#F7F3EA] leading-snug">
                    🎤 Sebut 1 Nama &amp; Nomor WA (Suara)
                  </p>
                  <p className="text-xs text-[#F7F3EA]/70 mt-1">
                    Tekan mikrofon, ucapkan 1 nama &amp; nomornya, langsung terisi.
                  </p>
                </div>
              </button>
            </div>

            {/* -------------------------------------------------------------- */}
            {/* PANEL A: PHOTO HANDWRITING SCANNER                             */}
            {/* -------------------------------------------------------------- */}
            {activeTool === 'photo' && (
              <div className="rounded-2xl bg-[#071D16] border-2 border-[#E7C97E]/65 p-4 sm:p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-serif text-lg font-semibold text-[#E7C97E]">
                      📷 Baca Tulisan Tangan dari Foto Catatan
                    </h4>
                    <p className="text-xs text-[#F7F3EA]/75 mt-0.5">
                      Foto kertas daftar tamu di tempat terang agar nama dan nomor HP di baris yang sama terbaca rapi.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTool('none')}
                    aria-label="Tutup panel foto"
                    className="p-2 rounded-lg text-[#F7F3EA]/70 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={isScanningPhoto}
                    onClick={() => cameraInputRef.current?.click()}
                    className="min-h-[52px] px-4 py-3 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] hover:brightness-105 disabled:opacity-60 text-[#0A2E23] text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-5 h-5 shrink-0" />
                    <span>Ambil Foto dari Kamera HP</span>
                  </button>
                  <button
                    type="button"
                    disabled={isScanningPhoto}
                    onClick={() => galleryInputRef.current?.click()}
                    className="min-h-[52px] px-4 py-3 rounded-xl bg-[#113D2F] hover:bg-[#195341] disabled:opacity-60 border border-[#E7C97E]/70 text-[#F7F3EA] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ImagePlus className="w-5 h-5 text-[#E7C97E] shrink-0" />
                    <span>Pilih Foto dari Galeri HP</span>
                  </button>
                </div>

                {isScanningPhoto && (
                  <div className="rounded-xl bg-[#0D3528] border border-[#E7C97E]/45 p-5 text-center space-y-2">
                    <Loader2 className="w-7 h-7 animate-spin text-[#E7C97E] mx-auto" />
                    <p className="text-sm font-bold text-[#F7F3EA]">
                      Sedang membaca tulisan tangan di foto...
                    </p>
                    <p className="text-xs text-[#F7F3EA]/70">
                      Mohon tunggu beberapa detik, foto sedang diperjelas dan dipasangkan per baris.
                    </p>
                  </div>
                )}

                {photoError && (
                  <div className="rounded-xl bg-amber-950/75 border border-amber-400/60 p-4 text-sm text-amber-100 flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">{photoError}</p>
                  </div>
                )}

                {/* Interactive Review List */}
                {photoReviewRows.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-[#C9A24B]/30">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h5 className="text-sm font-extrabold text-[#E7C97E]">
                          Hasil Bacaan Foto — Periksa Sebelum Simpan ({photoReviewRows.length} Tamu)
                        </h5>
                        <p className="text-xs text-[#F7F3EA]/75">
                          Cek sebentar nama &amp; nomor di bawah. Jika ada tanda kuning <strong>&quot;Periksa Nomor&quot;</strong>, perbaiki angkanya sebelum disimpan.
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                      {photoReviewRows.map((row, idx) => (
                        <div
                          key={row.id}
                          className={`rounded-xl border p-3 space-y-2.5 ${
                            row.needsPhoneCheck
                              ? 'bg-amber-950/35 border-amber-400/75'
                              : 'bg-[#0D3528] border-[#C9A24B]/35'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#E7C97E]">
                              Baris #{idx + 1}
                            </span>
                            <div className="flex items-center gap-2">
                              {row.needsPhoneCheck && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-400 text-[#2A0A00] text-xs font-extrabold">
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  Periksa Nomor ({row.digitCount} digit)
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setPhotoReviewRows((prev) =>
                                    prev.filter((item) => item.id !== row.id)
                                  )
                                }
                                aria-label="Hapus baris ini"
                                className="p-1.5 rounded-lg bg-red-950/70 text-red-200 hover:bg-red-900 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              value={row.name}
                              onChange={(e) =>
                                updatePhotoReviewRow(row.id, 'name', e.target.value)
                              }
                              placeholder="Nama Tamu"
                              className="w-full min-h-[44px] rounded-xl bg-[#FFFDF9] text-[#1A1A1A] border border-[#D4AF37] px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#E7C97E]"
                            />
                            <input
                              type="tel"
                              value={row.phone}
                              onChange={(e) =>
                                updatePhotoReviewRow(row.id, 'phone', e.target.value)
                              }
                              placeholder="Nomor WA (628...)"
                              className="w-full min-h-[44px] rounded-xl bg-[#FFFDF9] text-[#1A1A1A] border border-[#D4AF37] px-3 py-2 text-sm font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-[#E7C97E]"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={handleCommitPhotoRows}
                        className="flex-1 min-h-[50px] px-5 py-3 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] hover:brightness-105 text-[#0A2E23] text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                      >
                        <CheckCircle2 className="w-5 h-5" />
                        <span>Masukkan ke Daftar Kirim WA ({photoReviewRows.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPhotoReviewRows([])}
                        className="min-h-[50px] px-4 py-3 rounded-xl bg-[#0D3528] border border-[#C9A24B]/35 text-[#F7F3EA]/80 text-sm font-semibold cursor-pointer"
                      >
                        Kosongkan
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* -------------------------------------------------------------- */}
            {/* PANEL B: BULK PASTE FROM WHATSAPP / PHONE NOTES                */}
            {/* -------------------------------------------------------------- */}
            {activeTool === 'paste' && (
              <div className="rounded-2xl bg-[#071D16] border-2 border-[#E7C97E]/65 p-4 sm:p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-serif text-lg font-semibold text-[#E7C97E]">
                      📋 Tempel Daftar dari Catatan HP / WhatsApp
                    </h4>
                    <p className="text-xs text-[#F7F3EA]/75 mt-0.5">
                      Cukup tempel daftar tamu (1 tamu per baris). Contoh: <strong className="text-[#E7C97E]">1. Ardiansyah - 081328032906</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTool('none')}
                    aria-label="Tutup panel tempel"
                    className="p-2 rounded-lg text-[#F7F3EA]/70 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <textarea
                  rows={5}
                  value={pasteText}
                  onChange={(e) => handlePasteTextChange(e.target.value)}
                  placeholder={'1. Ardiansyah, BTC & Pasangan - 081328032906\n2. Stefani 085299887766\n3. Bapak H. Ahmad & Ibu | 081234567890'}
                  className="w-full rounded-xl bg-[#FFFDF9] text-[#1A1A1A] placeholder:text-neutral-500 border-2 border-[#D4AF37] px-3.5 py-3 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#E7C97E]"
                />

                {pasteReviewRows.length > 0 && (
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold text-[#E7C97E]">
                      Terbaca {pasteReviewRows.length} tamu — periksa sebentar sebelum dimasukkan:
                    </p>
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                      {pasteReviewRows.map((row) => (
                        <div
                          key={row.id}
                          className={`rounded-xl border p-2.5 space-y-2 ${
                            row.needsPhoneCheck
                              ? 'bg-amber-950/35 border-amber-400/75'
                              : 'bg-[#0D3528] border-[#C9A24B]/35'
                          }`}
                        >
                          {row.needsPhoneCheck && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400 text-[#2A0A00] text-xs font-extrabold">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Periksa Nomor ({row.digitCount} digit)
                            </span>
                          )}
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                            <input
                              type="text"
                              value={row.name}
                              onChange={(e) =>
                                updatePasteReviewRow(row.id, 'name', e.target.value)
                              }
                              className="sm:col-span-6 min-h-[42px] rounded-xl bg-[#FFFDF9] text-[#1A1A1A] border border-[#D4AF37] px-3 py-1.5 text-sm font-medium"
                            />
                            <input
                              type="tel"
                              value={row.phone}
                              onChange={(e) =>
                                updatePasteReviewRow(row.id, 'phone', e.target.value)
                              }
                              placeholder="Nomor WA"
                              className="sm:col-span-5 min-h-[42px] rounded-xl bg-[#FFFDF9] text-[#1A1A1A] border border-[#D4AF37] px-3 py-1.5 text-sm font-mono font-semibold"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setPasteReviewRows((prev) =>
                                  prev.filter((item) => item.id !== row.id)
                                )
                              }
                              aria-label="Hapus baris"
                              className="sm:col-span-1 min-h-[42px] rounded-xl bg-red-950/75 text-red-200 inline-flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleCommitPasteRows}
                      className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] hover:brightness-105 text-[#0A2E23] text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Masukkan ke Daftar Kirim WA ({pasteReviewRows.length})</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* -------------------------------------------------------------- */}
            {/* PANEL C: 1-GUEST-PER-TAP INDONESIAN VOICE INPUT                */}
            {/* -------------------------------------------------------------- */}
            {activeTool === 'voice' && (
              <div className="rounded-2xl bg-[#071D16] border-2 border-[#E7C97E]/65 p-4 sm:p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-serif text-lg font-semibold text-[#E7C97E]">
                      🎤 Sebut 1 Nama &amp; Nomor WA (Suara)
                    </h4>
                    <p className="text-xs text-[#F7F3EA]/80 mt-0.5">
                      Tekan tombol mikrofon, ucapkan 1 tamu saja agar sangat akurat. Contoh:{' '}
                      <strong className="text-[#E7C97E]">
                        &quot;Ardiansyah nomor WA kosong delapan satu tiga dua delapan kosong tiga dua sembilan kosong enam&quot;
                      </strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      stopVoiceCapture();
                      setActiveTool('none');
                    }}
                    aria-label="Tutup panel suara"
                    className="p-2 rounded-lg text-[#F7F3EA]/70 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Friendly WebView / Unsupported Browser Notice */}
                {(webViewInfo.isInApp || !hasBrowserSpeech) && (
                  <div className="rounded-xl bg-amber-950/65 border border-amber-400/55 p-3.5 text-xs text-amber-100 leading-relaxed flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-amber-200">
                        {webViewInfo.isInApp
                          ? `Anda membuka dari browser bawaan ${webViewInfo.appName}.`
                          : 'Mikrofon suara langsung belum tersedia di browser ini.'}
                      </p>
                      <p className="mt-0.5">
                        Agar suara lebih cepat dan akurat, disarankan buka lewat <strong>Google Chrome</strong>. Anda tetap bisa menekan tombol rekam suara di bawah untuk memakai mode cadangan.
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <button
                    type="button"
                    disabled={isTranscribingAudio}
                    onClick={handleToggleVoiceButton}
                    className={`flex-1 min-h-[54px] px-5 py-3 rounded-2xl text-sm font-extrabold inline-flex items-center justify-center gap-2.5 cursor-pointer transition-all shadow-lg ${
                      isListening
                        ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse'
                        : 'bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] hover:brightness-105 text-[#0A2E23]'
                    }`}
                  >
                    {isTranscribingAudio ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Mengubah Suara Jadi Teks...</span>
                      </>
                    ) : isListening ? (
                      <>
                        <MicOff className="w-5 h-5" />
                        <span>Berhenti Mendengarkan (Ketuk Jika Selesai)</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-5 h-5" />
                        <span>Mulai Bicara (1 Tamu)</span>
                      </>
                    )}
                  </button>
                </div>

                {voiceError && (
                  <div className="rounded-xl bg-amber-950/70 border border-amber-400/60 p-3.5 text-xs text-amber-100">
                    {voiceError}
                  </div>
                )}

                {voiceTranscript && (
                  <div className="rounded-xl bg-[#0D3528] border border-[#C9A24B]/35 px-3.5 py-2.5 text-xs text-[#F7F3EA]/85">
                    <span className="text-[#E7C97E] font-bold">Yang terdengar:</span> &quot;{voiceTranscript}&quot;
                  </div>
                )}

                {/* Editable Voice Review Row */}
                <div className="rounded-xl bg-[#0D3528] border border-[#C9A24B]/45 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#E7C97E]">
                      Periksa Hasil Suara (Bisa Diedit Langsung)
                    </p>
                    {voicePhoneEval.needsPhoneCheck && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-400 text-[#2A0A00] text-xs font-extrabold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Periksa Nomor ({voicePhoneEval.digitCount} digit)
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#F7F3EA]">Nama Tamu</label>
                      <input
                        type="text"
                        value={voiceName}
                        onChange={(e) => setVoiceName(e.target.value)}
                        placeholder="Hasil nama tamu..."
                        className="w-full min-h-[46px] rounded-xl bg-[#FFFDF9] text-[#1A1A1A] border border-[#D4AF37] px-3.5 py-2 text-base font-medium"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#F7F3EA]">
                        Nomor WhatsApp
                      </label>
                      <input
                        type="tel"
                        value={voicePhone}
                        onChange={(e) => setVoicePhone(e.target.value)}
                        placeholder="Contoh: 6281328032906"
                        className="w-full min-h-[46px] rounded-xl bg-[#FFFDF9] text-[#1A1A1A] border border-[#D4AF37] px-3.5 py-2 text-base font-mono font-semibold"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!voiceName.trim()}
                    onClick={handleCommitVoiceGuest}
                    className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#168A4E] hover:bg-[#199E59] disabled:opacity-45 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <UserPlus className="w-5 h-5" />
                    <span>Masukkan ke Daftar Kirim WA</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* LANGKAH 2: KETIK 1 TAMU MANUAL */}
          <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/45 p-5 space-y-4">
            <div className="space-y-1">
              <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#E7C97E]/20 border border-[#E7C97E]/50 text-xs font-bold text-[#E7C97E]">
                Langkah 2
              </span>
              <h3 className="font-serif text-xl font-semibold text-[#F7F3EA]">
                Atau Ketik 1 Tamu Secara Manual
              </h3>
            </div>

            <form onSubmit={handleManualAdd} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="manual-guest-name" className="block text-sm font-bold text-[#F7F3EA]">
                    Nama Tamu
                  </label>
                  <input
                    id="manual-guest-name"
                    type="text"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="Ardiansyah, BTC & Pasangan"
                    className="w-full min-h-[48px] rounded-xl bg-[#FFFDF9] text-[#1A1A1A] placeholder:text-neutral-500 border-2 border-[#D4AF37] px-4 py-2.5 text-base font-medium focus:outline-none focus:ring-2 focus:ring-[#E7C97E]"
                  />
                  <p className="text-xs text-[#F7F3EA]/70">
                    Contoh: <strong>Ardiansyah, BTC &amp; Pasangan</strong> atau <strong>Bapak Andi Makkasau &amp; Ibu</strong>
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="manual-guest-phone" className="block text-sm font-bold text-[#F7F3EA]">
                      Nomor WhatsApp
                    </label>
                    {manualPhoneEval.needsPhoneCheck && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400 text-[#2A0A00] text-xs font-extrabold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Periksa Nomor ({manualPhoneEval.digitCount} digit)
                      </span>
                    )}
                  </div>
                  <input
                    id="manual-guest-phone"
                    type="tel"
                    value={manualPhone}
                    onChange={(e) => setManualPhone(e.target.value)}
                    placeholder="081328032906"
                    className="w-full min-h-[48px] rounded-xl bg-[#FFFDF9] text-[#1A1A1A] placeholder:text-neutral-500 border-2 border-[#D4AF37] px-4 py-2.5 text-base font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-[#E7C97E]"
                  />
                  <p className="text-xs text-[#F7F3EA]/70">
                    Boleh tulis <strong>08xxx</strong> — otomatis diubah jadi{' '}
                    <strong className="text-[#E7C97E]">
                      {manualPhoneEval.normalizedPhone || '628xxx'}
                    </strong>
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={isAddingManual}
                className="w-full sm:w-auto min-h-[50px] px-6 py-3 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] hover:brightness-105 text-[#0A2E23] text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <UserPlus className="w-5 h-5" />
                <span>Tambah ke Daftar Tamu Siap Kirim</span>
              </button>
            </form>
          </section>

          {/* LANGKAH 3: DAFTAR TAMU SIAP KIRIM */}
          <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/45 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#E7C97E]/20 border border-[#E7C97E]/50 text-xs font-bold text-[#E7C97E]">
                  Langkah 3
                </span>
                <h3 className="font-serif text-xl font-semibold text-[#F7F3EA] flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#E7C97E]" />
                  <span>Daftar Tamu Siap Kirim ({guests.length})</span>
                </h3>
                <p className="text-xs text-[#F7F3EA]/75 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>
                    Belum Dikirim: <strong className="text-amber-300">{unsentCount}</strong> · Sudah Dikirim:{' '}
                    <strong className="text-emerald-300">{sentCount} ✓</strong>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                      isQueueCloudSynced
                        ? 'bg-emerald-950/75 border-emerald-400/50 text-emerald-200'
                        : 'bg-amber-950/75 border-amber-400/50 text-amber-200'
                    }`}
                  >
                    {isQueueCloudSynced ? 'Tersimpan Permanen di Cloud ✓' : 'Mode Cadangan Perangkat'}
                  </span>
                </p>
                {queueSyncError && (
                  <p className="text-[11px] text-amber-200 leading-snug pt-0.5">{queueSyncError}</p>
                )}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[#E7C97E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama atau nomor..."
                  className="w-full min-h-[44px] rounded-xl bg-[#072018] border border-[#C9A24B]/40 pl-10 pr-3 py-2 text-sm text-[#F7F3EA] placeholder:text-[#F7F3EA]/45 focus:outline-none focus:border-[#E7C97E]"
                />
              </div>
            </div>

            {/* Filter Status */}
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: `Semua (${guests.length})` },
                  { id: 'belum', label: `Belum Dikirim (${unsentCount})` },
                  { id: 'terkirim', label: `Sudah Dikirim ✓ (${sentCount})` },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                    statusFilter === st.id
                      ? 'bg-[#E7C97E] text-[#0A2E23] border-white'
                      : 'bg-[#08221A] text-[#F7F3EA]/80 border-[#C9A24B]/30 hover:border-[#E7C97E]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* Guest Queue Cards */}
            {personalGuests.length === 0 ? (
              <div className="rounded-xl bg-[#08221A] border border-[#C9A24B]/30 py-10 px-4 text-center text-sm text-[#F7F3EA]/75">
                Belum ada tamu di daftar ini. Tambahkan lewat Foto Catatan, Tempel Daftar, Suara, atau ketik manual di atas.
              </div>
            ) : (
              <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
                {personalGuests.map((guest) => {
                  const dispatch = buildPersonalMessageAndUrl(guest.nama, guest.nomorWa);
                  const phoneCheck = evaluateGuestPhone(guest.nomorWa);
                  const isSent = guest.statusKirim === 'terkirim';
                  const isEditing = editingGuestId === guest.id;
                  const copiedLink = copiedKey === `link-${guest.id}`;

                  return (
                    <div
                      key={guest.id}
                      className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                        isSent
                          ? 'bg-[#071D16]/85 border-emerald-500/35'
                          : phoneCheck.needsPhoneCheck
                          ? 'bg-amber-950/30 border-amber-400/75'
                          : 'bg-[#08221A] border-[#C9A24B]/45'
                      }`}
                    >
                      {isEditing ? (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              value={editingGuestName}
                              onChange={(e) => setEditingGuestName(e.target.value)}
                              className="w-full min-h-[44px] rounded-xl bg-[#FFFDF9] text-[#1A1A1A] border border-[#D4AF37] px-3 py-2 text-sm font-medium"
                            />
                            <input
                              type="tel"
                              value={editingGuestPhone}
                              onChange={(e) => setEditingGuestPhone(e.target.value)}
                              className="w-full min-h-[44px] rounded-xl bg-[#FFFDF9] text-[#1A1A1A] border border-[#D4AF37] px-3 py-2 text-sm font-mono font-semibold"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveInlineEdit(guest.id)}
                              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#E7C97E] text-[#0A2E23] text-xs font-extrabold cursor-pointer"
                            >
                              Simpan Perubahan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingGuestId(null)}
                              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#113D2F] text-[#F7F3EA] text-xs font-semibold cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="space-y-1 min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-serif text-lg font-bold text-[#F7F3EA] break-words">
                                  {guest.nama}
                                </h4>
                                {isSent && (
                                  <button
                                    type="button"
                                    onClick={() => void handleMarkStatus(guest, 'belum')}
                                    title="Ketuk untuk ubah status ke Belum Dikirim"
                                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition-colors"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Sudah Dikirim ✓</span>
                                  </button>
                                )}
                                {phoneCheck.needsPhoneCheck && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-400 text-[#2A0A00] text-xs font-extrabold">
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    Periksa Nomor ({phoneCheck.digitCount} digit)
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                                {dispatch.normalizedPhone ? (
                                  <span className="font-mono font-semibold text-emerald-300 inline-flex items-center gap-1">
                                    <Phone className="w-3.5 h-3.5" />+{dispatch.normalizedPhone}
                                  </span>
                                ) : (
                                  <span className="text-amber-200">
                                    Belum ada nomor WA (pilih kontak manual di WA)
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <a
                                href={dispatch.whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => {
                                  void handleMarkStatus(guest, 'terkirim');
                                  onNotify(`Membuka WhatsApp untuk "${guest.nama}" ✓`);
                                }}
                                className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#168A4E] hover:bg-[#199E59] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-all active:scale-95"
                              >
                                <Send className="w-4 h-4 shrink-0" />
                                <span>Kirim WA</span>
                              </a>

                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    `link-${guest.id}`,
                                    dispatch.personalLink,
                                    `Link undangan ${guest.nama}`
                                  )
                                }
                                title="Salin link undangan"
                                className="min-h-[48px] px-3.5 py-2 rounded-xl bg-[#113D2F] hover:bg-[#195341] border border-[#C9A24B]/40 text-[#E7C97E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                {copiedLink ? (
                                  <>
                                    <Check className="w-4 h-4" />
                                    <span>Disalin</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-4 h-4" />
                                    <span>Salin Link</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setEditingGuestId(guest.id);
                                  setEditingGuestName(guest.nama);
                                  setEditingGuestPhone(guest.nomorWa);
                                }}
                                aria-label="Edit nama atau nomor"
                                title="Edit nama atau nomor"
                                className="min-h-[48px] w-11 rounded-xl bg-[#0D3528] hover:bg-[#154837] border border-[#C9A24B]/35 text-[#E7C97E] inline-flex items-center justify-center cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteGuest(guest)}
                                aria-label="Hapus tamu"
                                title="Hapus tamu"
                                className="min-h-[48px] w-11 rounded-xl bg-red-950/70 hover:bg-red-900 border border-red-400/35 text-red-200 inline-flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================== */}
      {/* SUB-TAB B — GRUP KELUARGA                                          */}
      {/* ================================================================== */}
      {activeSubTab === 'keluarga' && (
        <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/45 p-5 space-y-5">
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#E7C97E]/20 border border-[#E7C97E]/50 text-xs font-bold text-[#E7C97E]">
              Langkah 1
            </span>
            <h3 className="font-serif text-xl font-semibold text-[#F7F3EA]">
              Kirim Undangan ke Grup WhatsApp Keluarga
            </h3>
            <p className="text-sm text-[#F7F3EA]/75">
              Tulis sebutan grup keluarga Anda, lalu tekan tombol hijau di bawah untuk langsung memilih grup keluarga di WhatsApp.
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="family-group-name" className="block text-sm font-bold text-[#F7F3EA]">
              Nama / Sebutan Grup Keluarga
            </label>
            <input
              id="family-group-name"
              type="text"
              value={familyGroupName}
              onChange={(e) => setFamilyGroupName(e.target.value)}
              placeholder="Keluarga Besar"
              className="w-full min-h-[48px] rounded-xl bg-[#FFFDF9] text-[#1A1A1A] border-2 border-[#D4AF37] px-4 py-2.5 text-base font-semibold focus:outline-none focus:ring-2 focus:ring-[#E7C97E]"
            />
            <p className="text-xs text-[#F7F3EA]/70">
              Contoh: <strong>Keluarga Besar</strong>, <strong>Keluarga Besar Pangkep</strong>, atau <strong>Bani H. Abd. Rahman</strong>
            </p>
            <div className="rounded-xl bg-[#072018] border border-[#C9A24B]/30 px-3.5 py-2 text-xs text-[#E7C97E] break-all">
              Link undangan otomatis: {familyDispatch.link}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#E7C97E]/20 border border-[#E7C97E]/50 text-xs font-bold text-[#E7C97E]">
                  Langkah 2
                </span>
                <label className="block text-sm font-bold text-[#F7F3EA]">
                  Pratinjau Pesan Grup Keluarga (Bisa Diedit)
                </label>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFamilyTemplate(EXACT_FAMILY_TEMPLATE);
                  onNotify('Teks pesan Grup Keluarga dikembalikan ke awal.');
                }}
                className="text-xs font-semibold text-[#E7C97E] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Kembalikan Teks Awal</span>
              </button>
            </div>

            <textarea
              rows={11}
              value={familyDispatch.message}
              onChange={(e) => {
                setFamilyTemplate(e.target.value);
                onChange((prev) => ({
                  ...prev,
                  waTemplates: { ...prev.waTemplates, keluarga: e.target.value },
                }));
              }}
              className="w-full rounded-xl bg-[#FFFDF9] text-[#1A1A1A] border-2 border-[#D4AF37] px-4 py-3 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#E7C97E]"
            />
          </div>

          <div className="space-y-2 pt-1">
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#E7C97E]/20 border border-[#E7C97E]/50 text-xs font-bold text-[#E7C97E]">
              Langkah 3
            </span>
            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={familyDispatch.shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onNotify('Membuka WhatsApp — silakan pilih Grup Keluarga Anda.')}
                className="flex-1 min-h-[54px] px-6 py-3 rounded-xl bg-[#168A4E] hover:bg-[#199E59] text-white text-base font-extrabold inline-flex items-center justify-center gap-2.5 shadow-lg active:scale-[0.98] transition-all"
              >
                <Send className="w-5 h-5 shrink-0" />
                <span>Bagikan ke Grup WA Keluarga</span>
              </a>

              <button
                type="button"
                onClick={() =>
                  handleCopy('family-msg', familyDispatch.message, 'Pesan Grup Keluarga')
                }
                className="min-h-[54px] px-5 py-3 rounded-xl bg-[#113D2F] hover:bg-[#195341] border border-[#E7C97E]/70 text-[#E7C97E] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {copiedKey === 'family-msg' ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Tersalin ✓</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Salin Teks</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ================================================================== */}
      {/* SUB-TAB C — GRUP ALUMNI / KOMUNITAS                                */}
      {/* ================================================================== */}
      {activeSubTab === 'alumni' && (
        <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/45 p-5 space-y-5">
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#E7C97E]/20 border border-[#E7C97E]/50 text-xs font-bold text-[#E7C97E]">
              Langkah 1
            </span>
            <h3 className="font-serif text-xl font-semibold text-[#F7F3EA]">
              Kirim Undangan ke Grup Alumni / Teman
            </h3>
            <p className="text-sm text-[#F7F3EA]/75">
              Tulis nama grup alumni, kantor, atau komunitas teman Anda lalu bagikan langsung ke WhatsApp.
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="alumni-group-name" className="block text-sm font-bold text-[#F7F3EA]">
              Nama Grup Alumni / Teman
            </label>
            <input
              id="alumni-group-name"
              type="text"
              value={alumniGroupName}
              onChange={(e) => setAlumniGroupName(e.target.value)}
              placeholder="Rekan-rekan Alumni"
              className="w-full min-h-[48px] rounded-xl bg-[#FFFDF9] text-[#1A1A1A] border-2 border-[#D4AF37] px-4 py-2.5 text-base font-semibold focus:outline-none focus:ring-2 focus:ring-[#E7C97E]"
            />
            <p className="text-xs text-[#F7F3EA]/70">
              Contoh: <strong>Rekan-rekan Alumni</strong>, <strong>Alumni SMAN 1 Pangkep 2018</strong>, atau <strong>Rekan Kerja Kantor</strong>
            </p>
            <div className="rounded-xl bg-[#072018] border border-[#C9A24B]/30 px-3.5 py-2 text-xs text-[#E7C97E] break-all">
              Link undangan otomatis: {alumniDispatch.link}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#E7C97E]/20 border border-[#E7C97E]/50 text-xs font-bold text-[#E7C97E]">
                  Langkah 2
                </span>
                <label className="block text-sm font-bold text-[#F7F3EA]">
                  Pratinjau Pesan Grup Alumni (Bisa Diedit)
                </label>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAlumniTemplate(EXACT_ALUMNI_TEMPLATE);
                  onNotify('Teks pesan Grup Alumni dikembalikan ke awal.');
                }}
                className="text-xs font-semibold text-[#E7C97E] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Kembalikan Teks Awal</span>
              </button>
            </div>

            <textarea
              rows={11}
              value={alumniDispatch.message}
              onChange={(e) => {
                setAlumniTemplate(e.target.value);
                onChange((prev) => ({
                  ...prev,
                  waTemplates: { ...prev.waTemplates, alumni: e.target.value },
                }));
              }}
              className="w-full rounded-xl bg-[#FFFDF9] text-[#1A1A1A] border-2 border-[#D4AF37] px-4 py-3 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#E7C97E]"
            />
          </div>

          <div className="space-y-2 pt-1">
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#E7C97E]/20 border border-[#E7C97E]/50 text-xs font-bold text-[#E7C97E]">
              Langkah 3
            </span>
            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={alumniDispatch.shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onNotify('Membuka WhatsApp — silakan pilih Grup Alumni Anda.')}
                className="flex-1 min-h-[54px] px-6 py-3 rounded-xl bg-[#168A4E] hover:bg-[#199E59] text-white text-base font-extrabold inline-flex items-center justify-center gap-2.5 shadow-lg active:scale-[0.98] transition-all"
              >
                <Send className="w-5 h-5 shrink-0" />
                <span>Bagikan ke Grup WA Alumni</span>
              </a>

              <button
                type="button"
                onClick={() =>
                  handleCopy('alumni-msg', alumniDispatch.message, 'Pesan Grup Alumni')
                }
                className="min-h-[54px] px-5 py-3 rounded-xl bg-[#113D2F] hover:bg-[#195341] border border-[#E7C97E]/70 text-[#E7C97E] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {copiedKey === 'alumni-msg' ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Tersalin ✓</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Salin Teks</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
