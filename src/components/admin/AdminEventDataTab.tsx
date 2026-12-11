import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  CreditCard,
  Eye,
  EyeOff,
  Gift,
  Heart,
  MapPin,
  MessageSquareHeart,
  Music,
  Phone,
  Plus,
  Radio,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { type WeddingData } from '../../data/weddingData';
import {
  buildGoogleMapsUrls,
  datetimeLocalToWitaIso,
  formatAccountDisplay,
  formatIndonesianDateStrings,
  isoToDatetimeLocal,
  normalizeInstagram,
} from '../../utils/weddingHelpers';

interface AdminEventDataTabProps {
  draft: WeddingData;
  onChange: (updater: (prev: WeddingData) => WeddingData) => void;
}

type AccordionKey =
  | 'sampul'
  | 'mempelai'
  | 'jadwal'
  | 'ayat-kisah'
  | 'rekening'
  | 'penutup';

const ALL_ACCORDIONS: AccordionKey[] = [
  'sampul',
  'mempelai',
  'jadwal',
  'ayat-kisah',
  'rekening',
  'penutup',
];

const INPUT_CLASS =
  'w-full min-h-[46px] rounded-xl bg-[#072018] border border-[#C9A24B]/40 px-3.5 py-2 text-sm text-[#F7F3EA] placeholder:text-[#F7F3EA]/40 focus:outline-none focus:border-[#E7C97E]';

const TEXTAREA_CLASS =
  'w-full rounded-xl bg-[#072018] border border-[#C9A24B]/40 px-3.5 py-2.5 text-sm text-[#F7F3EA] placeholder:text-[#F7F3EA]/40 focus:outline-none focus:border-[#E7C97E] leading-relaxed';

function AccordionSection({
  id,
  title,
  subtitle,
  icon,
  isOpen,
  onToggle,
  children,
}: {
  id: AccordionKey;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  isOpen: boolean;
  onToggle: (id: AccordionKey) => void;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/45 overflow-hidden shadow-md">
      <button
        type="button"
        onClick={() => onToggle(id)}
        aria-expanded={isOpen}
        className="w-full min-h-[68px] px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#114031] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#154837] border border-[#C9A24B]/45 flex items-center justify-center shrink-0 text-[#E7C97E]">
            {icon}
          </div>
          <div className="min-w-0">
            <h2 className="font-serif text-base sm:text-lg font-semibold text-[#F7F3EA] leading-snug">
              {title}
            </h2>
            <p className="text-xs text-[#F7F3EA]/75 truncate sm:whitespace-normal">
              {subtitle}
            </p>
          </div>
        </div>
        <ChevronDown
          className={`w-5 h-5 text-[#E7C97E] shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="px-5 pb-5 pt-2 border-t border-[#C9A24B]/25 space-y-5">
          {children}
        </div>
      )}
    </section>
  );
}

export function AdminEventDataTab({ draft, onChange }: AdminEventDataTabProps) {
  const [openKeys, setOpenKeys] = useState<Record<AccordionKey, boolean>>({
    sampul: true,
    mempelai: false,
    jadwal: false,
    'ayat-kisah': false,
    rekening: false,
    penutup: false,
  });

  const toggleSection = (key: AccordionKey) => {
    setOpenKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const setAllOpen = (open: boolean) => {
    const next = {} as Record<AccordionKey, boolean>;
    ALL_ACCORDIONS.forEach((k) => {
      next[k] = open;
    });
    setOpenKeys(next);
  };

  const handleUpdateMainLocation = (
    field: 'venueName' | 'venuePlusCode' | 'venueAddressFull',
    value: string
  ) => {
    onChange((prev) => {
      const nextPlus = field === 'venuePlusCode' ? value : prev.venuePlusCode;
      const nextAddr = field === 'venueAddressFull' ? value : prev.venueAddressFull;
      const { embedUrl, mapsLink } = buildGoogleMapsUrls(nextPlus, nextAddr);
      return {
        ...prev,
        [field]: value,
        venueMapEmbedUrl: embedUrl,
        venueMapsLink: mapsLink,
      };
    });
  };

  const handleAddEvent = () => {
    onChange((prev) => ({
      ...prev,
      events: [
        ...prev.events,
        {
          id: `event-${Date.now()}`,
          number: String(prev.events.length + 1).padStart(2, '0'),
          title: 'Acara Baru',
          subtitle: 'Keterangan Singkat Acara',
          day: 'Senin',
          date: '19 April 2027',
          time: '10.00 WITA – Selesai',
          venue: prev.venueName,
          plusCode: prev.venuePlusCode,
          address: prev.venueAddressFull,
          mapsUrl: prev.venueMapsLink,
          buttonLabel: 'Google Maps',
          visible: true,
        },
      ],
    }));
  };

  const handleRemoveEvent = (idx: number) => {
    onChange((prev) => ({
      ...prev,
      events: prev.events
        .filter((_, i) => i !== idx)
        .map((ev, i) => ({ ...ev, number: String(i + 1).padStart(2, '0') })),
    }));
  };

  const handleAddStory = () => {
    onChange((prev) => {
      const nextNum = String(prev.loveStory.length + 1).padStart(2, '0');
      const fallbackPhoto =
        prev.gallery[prev.loveStory.length % Math.max(1, prev.gallery.length)]?.src ||
        prev.coverPhoto;
      return {
        ...prev,
        loveStory: [
          ...prev.loveStory,
          {
            id: `story-${Date.now()}`,
            chapter: nextNum,
            year: '2027',
            title: 'Momen Bahagia Baru',
            photo: fallbackPhoto,
            videoUrl: '',
            body: 'Ceritakan kisah singkat momen ini...',
          },
        ],
      };
    });
  };

  const handleRemoveStory = (idx: number) => {
    onChange((prev) => ({
      ...prev,
      loveStory: prev.loveStory
        .filter((_, i) => i !== idx)
        .map((s, i) => ({ ...s, chapter: String(i + 1).padStart(2, '0') })),
    }));
  };

  const handleAddGift = () => {
    onChange((prev) => ({
      ...prev,
      gifts: [
        ...prev.gifts,
        {
          id: `gift-${Date.now()}`,
          bankName: 'Bank / Dompet Digital Baru',
          accountNumber: '0000000000',
          accountDisplay: '0000 0000 00',
          accountHolder: prev.coupleShort,
          branch: 'Transfer Bank / Dompet Digital',
        },
      ],
    }));
  };

  const handleRemoveGift = (idx: number) => {
    onChange((prev) => ({
      ...prev,
      gifts: prev.gifts.filter((_, i) => i !== idx),
    }));
  };

  const photoChoices = [
    { label: 'Foto Cover Utama', src: draft.coverPhoto },
    ...draft.gallery.map((g, i) => ({ label: `Foto Galeri ${i + 1}`, src: g.src })),
  ];

  return (
    <div className="space-y-4">
      {/* Friendly Quick Control Header */}
      <div className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/45 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-[#F7F3EA]">
            Semua Tulisan Undangan Bisa Diedit 100%
          </p>
          <p className="text-xs text-[#F7F3EA]/75">
            Ketuk salah satu bagian di bawah untuk membuka isian teks, lalu tekan tombol{' '}
            <strong className="text-[#E7C97E]">Simpan Semua Perubahan</strong> di bawah.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setAllOpen(true)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#154837] hover:bg-[#1B5B46] border border-[#C9A24B]/40 text-xs font-semibold text-[#E7C97E] cursor-pointer"
          >
            Buka Semua
          </button>
          <button
            type="button"
            onClick={() => setAllOpen(false)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#08221A] hover:bg-[#113D2F] border border-[#C9A24B]/30 text-xs font-semibold text-[#F7F3EA]/80 cursor-pointer"
          >
            Tutup Semua
          </button>
        </div>
      </div>

      {/* ================================================================== */}
      {/* 1. TEKS SAMPUL & PEMBUKA                                           */}
      {/* ================================================================== */}
      <AccordionSection
        id="sampul"
        title="1. Teks Sampul & Pembuka"
        subtitle="Layar sampul depan, tombol Buka Undangan, layar video pembuka & judul lagu"
        icon={<Sparkles className="w-5 h-5" />}
        isOpen={openKeys.sampul}
        onToggle={toggleSection}
      >
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C97E]">
            A. Layar Sampul Depan (Pertama Kali Dibuka Tamu)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Tulisan Atas Sampul
              </label>
              <input
                type="text"
                value={draft.coverSubtitle}
                onChange={(e) =>
                  onChange((p) => ({ ...p, coverSubtitle: e.target.value }))
                }
                placeholder="The Wedding of"
                className={INPUT_CLASS}
              />
              <p className="text-[11px] text-[#F7F3EA]/65">
                Contoh: The Wedding of atau Undangan Pernikahan
              </p>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Nama Panggilan Pasangan di Sampul
              </label>
              <input
                type="text"
                value={draft.coupleShort}
                onChange={(e) =>
                  onChange((p) => ({ ...p, coupleShort: e.target.value }))
                }
                placeholder="Akram & Anni"
                className={INPUT_CLASS}
              />
              <p className="text-[11px] text-[#F7F3EA]/65">
                Contoh: Akram &amp; Anni
              </p>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Sapaan Sebelum Nama Tamu
              </label>
              <textarea
                rows={2}
                value={draft.coverGreetingPrefix}
                onChange={(e) =>
                  onChange((p) => ({ ...p, coverGreetingPrefix: e.target.value }))
                }
                placeholder={'Kepada Yth.\nBapak/Ibu/Saudara/i'}
                className={TEXTAREA_CLASS}
              />
              <p className="text-[11px] text-[#F7F3EA]/65">
                Bisa dibuat 2 baris agar rapi di layar HP.
              </p>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Teks Tombol Pembuka
              </label>
              <input
                type="text"
                value={draft.coverOpenButtonText}
                onChange={(e) =>
                  onChange((p) => ({ ...p, coverOpenButtonText: e.target.value }))
                }
                placeholder="Buka Undangan"
                className={INPUT_CLASS}
              />
              <p className="text-[11px] text-[#F7F3EA]/65">
                Contoh: Buka Undangan
              </p>
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Catatan Kecil di Bawah Tombol Sampul
              </label>
              <input
                type="text"
                value={draft.coverDisclaimer}
                onChange={(e) =>
                  onChange((p) => ({ ...p, coverDisclaimer: e.target.value }))
                }
                placeholder="Mohon maaf apabila ada kesalahan penulisan nama/gelar"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#C9A24B]/25 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C97E]">
              B. Layar Video Pembuka &amp; Musik Latar
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#E7C97E]">
                  Label Atas pada Video Pembuka
                </label>
                <input
                  type="text"
                  value={draft.coverTopLabel}
                  onChange={(e) =>
                    onChange((p) => ({ ...p, coverTopLabel: e.target.value }))
                  }
                  placeholder="THE WEDDING OF"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#E7C97E]">
                  Huruf Inisial Emas (Monogram)
                </label>
                <input
                  type="text"
                  value={draft.monogram}
                  onChange={(e) =>
                    onChange((p) => ({ ...p, monogram: e.target.value }))
                  }
                  placeholder="A & A"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#E7C97E]">
                  Teks Tombol Lewati Video
                </label>
                <input
                  type="text"
                  value={draft.heroSkipButtonText}
                  onChange={(e) =>
                    onChange((p) => ({ ...p, heroSkipButtonText: e.target.value }))
                  }
                  placeholder="Lewati Intro"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#E7C97E]">
                  Teks Petunjuk Gulir ke Bawah
                </label>
                <input
                  type="text"
                  value={draft.heroScrollCueText}
                  onChange={(e) =>
                    onChange((p) => ({ ...p, heroScrollCueText: e.target.value }))
                  }
                  placeholder="SCROLL KE BAWAH"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#E7C97E]">
                  <Music className="w-4 h-4" />
                  <span>Judul Lagu di Tombol Piringan Musik</span>
                </label>
                <input
                  type="text"
                  value={draft.musicLabel}
                  onChange={(e) =>
                    onChange((p) => ({ ...p, musicLabel: e.target.value }))
                  }
                  placeholder="Abi Rafdi - Mula Macenning"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>
        </div>
      </AccordionSection>

      {/* ================================================================== */}
      {/* 2. DATA MEMPELAI PRIA & WANITA                                     */}
      {/* ================================================================== */}
      <AccordionSection
        id="mempelai"
        title="2. Data Mempelai Pria & Wanita"
        subtitle="Salam pembuka, profil Mempelai Pria (posisi atas) dan Mempelai Wanita (posisi bawah)"
        icon={<Users className="w-5 h-5" />}
        isOpen={openKeys.mempelai}
        onToggle={toggleSection}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#E7C97E]">
              Judul Bagian Profil Mempelai
            </label>
            <input
              type="text"
              value={draft.brideGroomSection.heading}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  brideGroomSection: {
                    ...p.brideGroomSection,
                    heading: e.target.value,
                  },
                }))
              }
              placeholder="Mempelai"
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#E7C97E]">
              Teks Tombol Media Sosial
            </label>
            <input
              type="text"
              value={draft.brideGroomSection.instagramButtonLabel}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  brideGroomSection: {
                    ...p.brideGroomSection,
                    instagramButtonLabel: e.target.value,
                  },
                }))
              }
              placeholder="Instagram"
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-[#E7C97E]">
              Salam Pembuka
            </label>
            <input
              type="text"
              value={draft.brideGroomSection.greeting}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  brideGroomSection: {
                    ...p.brideGroomSection,
                    greeting: e.target.value,
                  },
                }))
              }
              placeholder="Assalamu'alaikum Warahmatullaahi Wabarakaatuh"
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-[#E7C97E]">
              Kalimat Pengantar Mempelai
            </label>
            <textarea
              rows={2}
              value={draft.brideGroomSection.introText}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  brideGroomSection: {
                    ...p.brideGroomSection,
                    introText: e.target.value,
                  },
                }))
              }
              className={TEXTAREA_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* 1. Mempelai Pria (Posisi Atas) */}
          <div className="rounded-xl bg-[#08221A] border border-[#C9A24B]/35 p-4 space-y-3.5">
            <h3 className="font-serif text-base font-semibold text-[#E7C97E] border-b border-[#C9A24B]/25 pb-2">
              1. Data Mempelai Pria (Posisi Atas)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#E7C97E]/90">
                  Nama Lengkap &amp; Gelar
                </label>
                <input
                  type="text"
                  value={draft.groom.fullName}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      groom: { ...p.groom, fullName: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#E7C97E]/90">
                  Nama Panggilan
                </label>
                <input
                  type="text"
                  value={draft.groom.calligraphyName}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      groom: { ...p.groom, calligraphyName: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-[#E7C97E]/90">
                  Urutan Anak (Contoh: Putra Pertama dari)
                </label>
                <input
                  type="text"
                  value={draft.groom.parents}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      groom: { ...p.groom, parents: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#E7C97E]/90">
                  Nama Ayah
                </label>
                <input
                  type="text"
                  value={draft.groom.father}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      groom: { ...p.groom, father: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#E7C97E]/90">
                  Nama Ibu
                </label>
                <input
                  type="text"
                  value={draft.groom.mother}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      groom: { ...p.groom, mother: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#E7C97E]/90">
                  Kota / Keterangan Asal
                </label>
                <input
                  type="text"
                  value={draft.groom.origin}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      groom: { ...p.groom, origin: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#E7C97E]/90">
                  Akun Instagram (kosongkan jika tidak dipakai)
                </label>
                <input
                  type="text"
                  value={draft.groom.instagramHandle}
                  onChange={(e) => {
                    const norm = normalizeInstagram(e.target.value);
                    onChange((p) => ({
                      ...p,
                      groom: {
                        ...p.groom,
                        instagramHandle: e.target.value,
                        instagramUrl: norm.url,
                      },
                    }));
                  }}
                  placeholder="@akram"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>

          {/* 2. Mempelai Wanita (Posisi Bawah) */}
          <div className="rounded-xl bg-[#08221A] border border-[#C9A24B]/35 p-4 space-y-3.5">
            <h3 className="font-serif text-base font-semibold text-[#E7C97E] border-b border-[#C9A24B]/25 pb-2">
              2. Data Mempelai Wanita (Posisi Bawah)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#E7C97E]/90">
                  Nama Lengkap &amp; Gelar
                </label>
                <input
                  type="text"
                  value={draft.bride.fullName}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      bride: { ...p.bride, fullName: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#E7C97E]/90">
                  Nama Panggilan
                </label>
                <input
                  type="text"
                  value={draft.bride.calligraphyName}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      bride: { ...p.bride, calligraphyName: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-[#E7C97E]/90">
                  Urutan Anak (Contoh: Putri Kedua dari)
                </label>
                <input
                  type="text"
                  value={draft.bride.parents}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      bride: { ...p.bride, parents: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#E7C97E]/90">
                  Nama Ayah
                </label>
                <input
                  type="text"
                  value={draft.bride.father}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      bride: { ...p.bride, father: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#E7C97E]/90">
                  Nama Ibu
                </label>
                <input
                  type="text"
                  value={draft.bride.mother}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      bride: { ...p.bride, mother: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#E7C97E]/90">
                  Kota / Keterangan Asal
                </label>
                <input
                  type="text"
                  value={draft.bride.origin}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      bride: { ...p.bride, origin: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#E7C97E]/90">
                  Akun Instagram (kosongkan jika tidak dipakai)
                </label>
                <input
                  type="text"
                  value={draft.bride.instagramHandle}
                  onChange={(e) => {
                    const norm = normalizeInstagram(e.target.value);
                    onChange((p) => ({
                      ...p,
                      bride: {
                        ...p.bride,
                        instagramHandle: e.target.value,
                        instagramUrl: norm.url,
                      },
                    }));
                  }}
                  placeholder="@anni"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>
        </div>
      </AccordionSection>

      {/* ================================================================== */}
      {/* 3. JADWAL & LOKASI ACARA                                           */}
      {/* ================================================================== */}
      <AccordionSection
        id="jadwal"
        title="3. Jadwal & Lokasi Acara"
        subtitle="Save the Date, hitung mundur, kartu Mappacci/Akad/Resepsi, peta & Live Streaming"
        icon={<Calendar className="w-5 h-5" />}
        isOpen={openKeys.jadwal}
        onToggle={toggleSection}
      >
        {/* Save the Date & Countdown */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C97E]">
            A. Save the Date &amp; Hitung Mundur
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Judul Bagian Hitung Mundur
              </label>
              <input
                type="text"
                value={draft.saveTheDateSection.heading}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    saveTheDateSection: {
                      ...p.saveTheDateSection,
                      heading: e.target.value,
                    },
                  }))
                }
                placeholder="Save the Date"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Tanggal &amp; Jam Target (WITA)
              </label>
              <input
                type="datetime-local"
                value={isoToDatetimeLocal(draft.weddingDateISO)}
                onChange={(e) => {
                  const nextIso = datetimeLocalToWitaIso(e.target.value);
                  const formatted = formatIndonesianDateStrings(nextIso);
                  onChange((p) => ({
                    ...p,
                    weddingDateISO: nextIso,
                    weddingDateDisplay: formatted.display,
                    weddingDateShort: formatted.short,
                  }));
                }}
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Tampilan Tanggal Lengkap
              </label>
              <input
                type="text"
                value={draft.weddingDateDisplay}
                onChange={(e) =>
                  onChange((p) => ({ ...p, weddingDateDisplay: e.target.value }))
                }
                placeholder="Senin, 19 April 2027"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Teks Tombol Simpan Tanggal
              </label>
              <input
                type="text"
                value={draft.saveTheDateSection.buttonLabel}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    saveTheDateSection: {
                      ...p.saveTheDateSection,
                      buttonLabel: e.target.value,
                    },
                  }))
                }
                placeholder="Save The Date"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Teks Tautan Google Calendar
              </label>
              <input
                type="text"
                value={draft.saveTheDateSection.googleCalendarLabel}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    saveTheDateSection: {
                      ...p.saveTheDateSection,
                      googleCalendarLabel: e.target.value,
                    },
                  }))
                }
                placeholder="Simpan via Google Calendar"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Semboyan / Catatan Bawah Save the Date
              </label>
              <input
                type="text"
                value={draft.saveTheDateSection.wisdomNote}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    saveTheDateSection: {
                      ...p.saveTheDateSection,
                      wisdomNote: e.target.value,
                    },
                  }))
                }
                placeholder="Sipakatau, Sipakalebbi, Sipakainge’"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        {/* All Event Cards */}
        <div className="pt-4 border-t border-[#C9A24B]/25 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1.5 flex-1 min-w-[220px]">
              <label className="text-xs font-bold uppercase tracking-wider text-[#E7C97E]">
                B. Judul Seksi Daftar Acara
              </label>
              <input
                type="text"
                value={draft.eventsSection.heading}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    eventsSection: { ...p.eventsSection, heading: e.target.value },
                  }))
                }
                placeholder="Wedding Event"
                className={INPUT_CLASS}
              />
            </div>
            <button
              type="button"
              onClick={handleAddEvent}
              className="min-h-[46px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] text-[#0A2E23] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer hover:brightness-105"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kartu Acara</span>
            </button>
          </div>

          <div className="space-y-4">
            {draft.events.map((ev, idx) => {
              const isVisible = ev.visible !== false;
              return (
                <div
                  key={ev.id || idx}
                  className={`rounded-xl border p-4 space-y-3 transition-opacity ${
                    isVisible
                      ? 'bg-[#08221A] border-[#C9A24B]/35'
                      : 'bg-[#061812] border-[#C9A24B]/15 opacity-75'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-widest text-[#E7C97E]">
                      Kartu Acara #{idx + 1}: {ev.title || 'Tanpa Judul'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onChange((p) => ({
                            ...p,
                            events: p.events.map((item, i) =>
                              i === idx ? { ...item, visible: !isVisible } : item
                            ),
                          }))
                        }
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                          isVisible
                            ? 'bg-emerald-950/70 border-emerald-400/40 text-emerald-200'
                            : 'bg-[#12382B] border-[#C9A24B]/30 text-[#F7F3EA]/75'
                        }`}
                      >
                        {isVisible ? (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ditampilkan</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Disembunyikan</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveEvent(idx)}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-400/35 text-red-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#E7C97E]/90">
                        Nama Acara
                      </label>
                      <input
                        type="text"
                        value={ev.title}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            events: p.events.map((item, i) =>
                              i === idx ? { ...item, title: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="Akad Nikah"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#E7C97E]/90">
                        Keterangan Singkat
                      </label>
                      <input
                        type="text"
                        value={ev.subtitle}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            events: p.events.map((item, i) =>
                              i === idx ? { ...item, subtitle: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="Ijab Kabul & Pengikatan Janji Suci"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#E7C97E]/90">
                        Hari
                      </label>
                      <input
                        type="text"
                        value={ev.day}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            events: p.events.map((item, i) =>
                              i === idx ? { ...item, day: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="Senin"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#E7C97E]/90">
                        Tanggal
                      </label>
                      <input
                        type="text"
                        value={ev.date}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            events: p.events.map((item, i) =>
                              i === idx ? { ...item, date: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="19 April 2027"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#E7C97E]/90">
                        Jam Pelaksanaan
                      </label>
                      <input
                        type="text"
                        value={ev.time}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            events: p.events.map((item, i) =>
                              i === idx ? { ...item, time: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="09.00 WITA – Selesai"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#E7C97E]/90">
                        Nama Tempat / Gedung
                      </label>
                      <input
                        type="text"
                        value={ev.venue}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            events: p.events.map((item, i) =>
                              i === idx ? { ...item, venue: e.target.value } : item
                            ),
                          }))
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-xs font-semibold text-[#E7C97E]/90">
                        Alamat Lengkap Acara Ini
                      </label>
                      <textarea
                        rows={2}
                        value={ev.address}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            events: p.events.map((item, i) =>
                              i === idx ? { ...item, address: e.target.value } : item
                            ),
                          }))
                        }
                        className={TEXTAREA_CLASS}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#E7C97E]/90">
                        Tautan Google Maps Acara Ini
                      </label>
                      <input
                        type="url"
                        value={ev.mapsUrl}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            events: p.events.map((item, i) =>
                              i === idx ? { ...item, mapsUrl: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="https://maps.google.com/..."
                        className={`${INPUT_CLASS} font-mono text-xs`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#E7C97E]/90">
                        Teks Tombol Lokasi
                      </label>
                      <input
                        type="text"
                        value={ev.buttonLabel}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            events: p.events.map((item, i) =>
                              i === idx ? { ...item, buttonLabel: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="Google Maps"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Streaming Card Editor */}
        <div className="pt-4 border-t border-[#C9A24B]/25 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-[#E7C97E]" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C97E]">
                C. Kartu Siaran Langsung (Live Streaming)
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                onChange((p) => ({
                  ...p,
                  liveStreaming: {
                    ...p.liveStreaming,
                    visible: !(p.liveStreaming.visible !== false),
                  },
                }))
              }
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                draft.liveStreaming.visible !== false
                  ? 'bg-emerald-950/70 border-emerald-400/40 text-emerald-200'
                  : 'bg-[#12382B] border-[#C9A24B]/30 text-[#F7F3EA]/75'
              }`}
            >
              {draft.liveStreaming.visible !== false ? (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Kartu Ditampilkan</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Kartu Disembunyikan</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[#08221A] border border-[#C9A24B]/30 p-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#E7C97E]/90">
                Judul Kartu Siaran
              </label>
              <input
                type="text"
                value={draft.liveStreaming.title}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    liveStreaming: { ...p.liveStreaming, title: e.target.value },
                  }))
                }
                placeholder="Live Streaming"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#E7C97E]/90">
                Nama Saluran / Platform
              </label>
              <input
                type="text"
                value={draft.liveStreaming.platform}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    liveStreaming: { ...p.liveStreaming, platform: e.target.value },
                  }))
                }
                placeholder="YouTube Live · Saoraja Royal Broadcast"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#E7C97E]/90">
                Tanggal Siaran
              </label>
              <input
                type="text"
                value={draft.liveStreaming.date}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    liveStreaming: { ...p.liveStreaming, date: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#E7C97E]/90">
                Jam Siaran
              </label>
              <input
                type="text"
                value={draft.liveStreaming.time}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    liveStreaming: { ...p.liveStreaming, time: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-[#E7C97E]/90">
                Keterangan Ajakan Menonton
              </label>
              <textarea
                rows={2}
                value={draft.liveStreaming.description}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    liveStreaming: {
                      ...p.liveStreaming,
                      description: e.target.value,
                    },
                  }))
                }
                className={TEXTAREA_CLASS}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#E7C97E]/90">
                Tautan Video / YouTube Live
              </label>
              <input
                type="url"
                value={draft.liveStreaming.streamUrl}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    liveStreaming: {
                      ...p.liveStreaming,
                      streamUrl: e.target.value,
                    },
                  }))
                }
                placeholder="https://www.youtube.com/..."
                className={`${INPUT_CLASS} font-mono text-xs`}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#E7C97E]/90">
                Teks Tombol Siaran
              </label>
              <input
                type="text"
                value={draft.liveStreaming.buttonLabel}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    liveStreaming: {
                      ...p.liveStreaming,
                      buttonLabel: e.target.value,
                    },
                  }))
                }
                placeholder="Live Streaming"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        {/* Main Venue & Map Preview */}
        <div className="pt-4 border-t border-[#C9A24B]/25 space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#E7C97E]" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C97E]">
              D. Lokasi Utama &amp; Pratinjau Peta
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Nama Tempat Utama
              </label>
              <input
                type="text"
                value={draft.venueName}
                onChange={(e) => handleUpdateMainLocation('venueName', e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Kode Lokasi / Titik Peta
              </label>
              <input
                type="text"
                value={draft.venuePlusCode}
                onChange={(e) =>
                  handleUpdateMainLocation('venuePlusCode', e.target.value)
                }
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Alamat Utama (Untuk Pengingat Kalender)
              </label>
              <textarea
                rows={2}
                value={draft.venueAddressFull}
                onChange={(e) =>
                  handleUpdateMainLocation('venueAddressFull', e.target.value)
                }
                className={TEXTAREA_CLASS}
              />
            </div>
          </div>

          <div className="rounded-xl overflow-hidden border border-[#C9A24B]/60 bg-[#071D16]">
            <div className="px-4 py-2 bg-[#0A2E23] border-b border-[#C9A24B]/30 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#E7C97E]">Pratinjau Peta</span>
              <span className="text-[#F7F3EA]/70 truncate max-w-[55%]">
                {draft.venuePlusCode}
              </span>
            </div>
            <div className="w-full h-[200px] bg-[#E9E2D5]">
              <iframe
                title="Pratinjau Peta Lokasi Acara"
                src={draft.venueMapEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      </AccordionSection>

      {/* ================================================================== */}
      {/* 4. AYAT & KISAH CINTA (+ GALERI)                                   */}
      {/* ================================================================== */}
      <AccordionSection
        id="ayat-kisah"
        title="4. Ayat & Kisah Cinta"
        subtitle="Teks ayat suci, judul Galeri Foto, dan seluruh bab perjalanan Love Story"
        icon={<BookOpen className="w-5 h-5" />}
        isOpen={openKeys['ayat-kisah']}
        onToggle={toggleSection}
      >
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C97E]">
            A. Bagian Ayat / Kutipan Suci
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Judul Kecil Bagian Ayat
              </label>
              <input
                type="text"
                value={draft.quote.title}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    quote: { ...p.quote, title: e.target.value },
                  }))
                }
                placeholder="We Found Love"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Sumber / Nama Surah
              </label>
              <input
                type="text"
                value={draft.quote.source}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    quote: { ...p.quote, source: e.target.value },
                  }))
                }
                placeholder="QS. Ar-Rum : 21"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Tulisan Arab / Pembuka Ayat
              </label>
              <input
                type="text"
                value={draft.quote.arabicIntro}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    quote: { ...p.quote, arabicIntro: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Isi Terjemahan Ayat / Kutipan
              </label>
              <textarea
                rows={3}
                value={draft.quote.verse}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    quote: { ...p.quote, verse: e.target.value },
                  }))
                }
                className={TEXTAREA_CLASS}
              />
            </div>
          </div>
        </div>

        {/* Gallery Headings */}
        <div className="pt-4 border-t border-[#C9A24B]/25 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C97E]">
            B. Judul Seksi Galeri Foto
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Judul Galeri
              </label>
              <input
                type="text"
                value={draft.gallerySection.heading}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    gallerySection: {
                      ...p.gallerySection,
                      heading: e.target.value,
                    },
                  }))
                }
                placeholder="Our Gallery"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Keterangan di Bawah Judul Galeri
              </label>
              <input
                type="text"
                value={draft.gallerySection.subtitle}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    gallerySection: {
                      ...p.gallerySection,
                      subtitle: e.target.value,
                    },
                  }))
                }
                placeholder="Potret bahagia Akram & Anni dalam balutan adat Bugis"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        {/* Love Story Section */}
        <div className="pt-4 border-t border-[#C9A24B]/25 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1.5 flex-1 min-w-[220px]">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#E7C97E]">
                <Heart className="w-4 h-4" />
                <span>C. Judul Seksi Kisah Cinta</span>
              </label>
              <input
                type="text"
                value={draft.loveStorySection.heading}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    loveStorySection: {
                      ...p.loveStorySection,
                      heading: e.target.value,
                    },
                  }))
                }
                placeholder="Love Story"
                className={INPUT_CLASS}
              />
            </div>
            <button
              type="button"
              onClick={handleAddStory}
              className="min-h-[46px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] text-[#0A2E23] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer hover:brightness-105"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Bab Cerita</span>
            </button>
          </div>

          <div className="space-y-3">
            {draft.loveStory.map((story, idx) => (
              <div
                key={story.id || idx}
                className="rounded-xl bg-[#08221A] border border-[#C9A24B]/30 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#E7C97E]">
                    Bab #{idx + 1}: {story.title || 'Cerita Baru'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveStory(idx)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-400/35 text-red-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#E7C97E]/90">
                      Tahun / Tanggal
                    </label>
                    <input
                      type="text"
                      value={story.year}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          loveStory: prev.loveStory.map((s, i) =>
                            i === idx ? { ...s, year: e.target.value } : s
                          ),
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-semibold text-[#E7C97E]/90">
                      Judul Bab Cerita
                    </label>
                    <input
                      type="text"
                      value={story.title}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          loveStory: prev.loveStory.map((s, i) =>
                            i === idx ? { ...s, title: e.target.value } : s
                          ),
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#E7C97E]/90">
                    Pilih Foto Bab (atau unggah baru di Tab 3)
                  </label>
                  <select
                    value={story.photo}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        loveStory: prev.loveStory.map((s, i) =>
                          i === idx ? { ...s, photo: e.target.value } : s
                        ),
                      }))
                    }
                    className={INPUT_CLASS}
                  >
                    {!photoChoices.some((c) => c.src === story.photo) && (
                      <option value={story.photo}>Foto Unggahan Saat Ini</option>
                    )}
                    {photoChoices.map((choice) => (
                      <option key={choice.label} value={choice.src}>
                        {choice.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#E7C97E]/90">
                    Paragraf Cerita
                  </label>
                  <textarea
                    rows={3}
                    value={story.body}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        loveStory: prev.loveStory.map((s, i) =>
                          i === idx ? { ...s, body: e.target.value } : s
                        ),
                      }))
                    }
                    className={TEXTAREA_CLASS}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </AccordionSection>

      {/* ================================================================== */}
      {/* 5. REKENING AMPLOP & KADO                                          */}
      {/* ================================================================== */}
      <AccordionSection
        id="rekening"
        title="5. Rekening Amplop & Kado"
        subtitle="Judul Wedding Gift, kalimat pembuka, Rekening Bank 1 & 2, serta alamat kado fisik"
        icon={<CreditCard className="w-5 h-5" />}
        isOpen={openKeys.rekening}
        onToggle={toggleSection}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#E7C97E]">
              Judul Seksi Hadiah
            </label>
            <input
              type="text"
              value={draft.giftSection.heading}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  giftSection: { ...p.giftSection, heading: e.target.value },
                }))
              }
              placeholder="Wedding Gift"
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#E7C97E]">
              Judul Kartu Kado Fisik
            </label>
            <input
              type="text"
              value={draft.giftSection.physicalGiftHeading}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  giftSection: {
                    ...p.giftSection,
                    physicalGiftHeading: e.target.value,
                  },
                }))
              }
              placeholder="Kirim Kado"
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-[#E7C97E]">
              Kalimat Pengantar Sopan
            </label>
            <textarea
              rows={2}
              value={draft.giftSection.introNote}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  giftSection: { ...p.giftSection, introNote: e.target.value },
                }))
              }
              className={TEXTAREA_CLASS}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#E7C97E]">
              Teks Tombol Salin Rekening
            </label>
            <input
              type="text"
              value={draft.giftSection.copyAccountLabel}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  giftSection: {
                    ...p.giftSection,
                    copyAccountLabel: e.target.value,
                  },
                }))
              }
              placeholder="Salin Rekening"
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#E7C97E]">
              Teks Tombol Salin Alamat
            </label>
            <input
              type="text"
              value={draft.giftSection.copyAddressLabel}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  giftSection: {
                    ...p.giftSection,
                    copyAddressLabel: e.target.value,
                  },
                }))
              }
              placeholder="Salin Alamat"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {/* Bank Accounts */}
        <div className="pt-4 border-t border-[#C9A24B]/25 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C97E]">
              Daftar Rekening Bank / Dompet Digital ({draft.gifts.length})
            </h3>
            <button
              type="button"
              onClick={handleAddGift}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E7C97E] text-[#0A2E23] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer hover:brightness-105"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Rekening</span>
            </button>
          </div>

          <div className="space-y-3">
            {draft.gifts.map((gift, idx) => (
              <div
                key={gift.id || idx}
                className="rounded-xl bg-[#08221A] border border-[#C9A24B]/30 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#E7C97E]">
                    Rekening #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveGift(idx)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-400/35 text-red-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#E7C97E]/90">
                      Nama Bank / Dompet Digital
                    </label>
                    <input
                      type="text"
                      value={gift.bankName}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          gifts: prev.gifts.map((g, i) =>
                            i === idx ? { ...g, bankName: e.target.value } : g
                          ),
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#E7C97E]/90">
                      Nomor Rekening / No. HP
                    </label>
                    <input
                      type="text"
                      value={gift.accountNumber}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\s+/g, '');
                        onChange((prev) => ({
                          ...prev,
                          gifts: prev.gifts.map((g, i) =>
                            i === idx
                              ? {
                                  ...g,
                                  accountNumber: raw,
                                  accountDisplay: formatAccountDisplay(raw),
                                }
                              : g
                          ),
                        }));
                      }}
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#E7C97E]/90">
                      Nama Pemilik Rekening
                    </label>
                    <input
                      type="text"
                      value={gift.accountHolder}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          gifts: prev.gifts.map((g, i) =>
                            i === idx ? { ...g, accountHolder: e.target.value } : g
                          ),
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#E7C97E]/90">
                      Keterangan Singkat
                    </label>
                    <input
                      type="text"
                      value={gift.branch}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          gifts: prev.gifts.map((g, i) =>
                            i === idx ? { ...g, branch: e.target.value } : g
                          ),
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Physical Gift Shipping */}
        <div className="pt-4 border-t border-[#C9A24B]/25 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#E7C97E]">
              <Gift className="w-4 h-4" />
              <span>Nama Penerima Kado Fisik</span>
            </label>
            <input
              type="text"
              value={draft.physicalGiftAddress.recipient}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  physicalGiftAddress: {
                    ...prev.physicalGiftAddress,
                    recipient: e.target.value,
                  },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#E7C97E]">
              <Phone className="w-4 h-4" />
              <span>Nomor HP Penerima Kado</span>
            </label>
            <input
              type="text"
              value={draft.physicalGiftAddress.phone}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  physicalGiftAddress: {
                    ...prev.physicalGiftAddress,
                    phone: e.target.value,
                  },
                }))
              }
              placeholder="0852-9955-9300"
              className={`${INPUT_CLASS} font-mono`}
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-[#E7C97E]">
              Alamat Lengkap Pengiriman Kado
            </label>
            <textarea
              rows={2}
              value={draft.physicalGiftAddress.address}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  physicalGiftAddress: {
                    ...prev.physicalGiftAddress,
                    address: e.target.value,
                  },
                }))
              }
              className={TEXTAREA_CLASS}
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-[#E7C97E]">
              Nomor WhatsApp Pengelola / Konfirmasi (format 628...)
            </label>
            <input
              type="text"
              value={draft.whatsappNumber}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  whatsappNumber: e.target.value.replace(/[^\d]/g, ''),
                }))
              }
              placeholder="6285299559300"
              className={`${INPUT_CLASS} font-mono`}
            />
          </div>
        </div>
      </AccordionSection>

      {/* ================================================================== */}
      {/* 6. TEKS PENUTUP (WISHES + THANK YOU + FOOTER)                      */}
      {/* ================================================================== */}
      <AccordionSection
        id="penutup"
        title="6. Teks Penutup"
        subtitle="Judul Ucapan & Doa (Wishes), pesan terima kasih (Thank You), nama pasangan & catatan kaki"
        icon={<MessageSquareHeart className="w-5 h-5" />}
        isOpen={openKeys.penutup}
        onToggle={toggleSection}
      >
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C97E]">
            A. Bagian Ucapan &amp; Kehadiran (Wishes)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Judul Bagian Ucapan
              </label>
              <input
                type="text"
                value={draft.wishesSection.heading}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    wishesSection: { ...p.wishesSection, heading: e.target.value },
                  }))
                }
                placeholder="Wishes"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Teks Tombol Kirim Ucapan
              </label>
              <input
                type="text"
                value={draft.wishesSection.submitButtonLabel}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    wishesSection: {
                      ...p.wishesSection,
                      submitButtonLabel: e.target.value,
                    },
                  }))
                }
                placeholder="Kirim Ucapan"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Keterangan di Bawah Judul Ucapan
              </label>
              <input
                type="text"
                value={draft.wishesSection.subtitle}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    wishesSection: { ...p.wishesSection, subtitle: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#C9A24B]/25 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C97E]">
            B. Layar Penutup (Thank You) &amp; Catatan Kaki
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Judul Penutup Utama
              </label>
              <input
                type="text"
                value={draft.closing.heading}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    closing: { ...p.closing, heading: e.target.value },
                  }))
                }
                placeholder="Thank You"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Ungkapan Terima Kasih Atas
              </label>
              <input
                type="text"
                value={draft.closing.title}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    closing: { ...p.closing, title: e.target.value },
                  }))
                }
                placeholder="Kurru Sumange' — Terima Kasih"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Paragraf Doa &amp; Ucapan Terima Kasih
              </label>
              <textarea
                rows={3}
                value={draft.closing.paragraph}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    closing: { ...p.closing, paragraph: e.target.value },
                  }))
                }
                className={TEXTAREA_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Nama Pasangan di Layar Penutup
              </label>
              <input
                type="text"
                value={draft.closing.coupleNames}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    closing: { ...p.closing, coupleNames: e.target.value },
                  }))
                }
                placeholder="Akram & Anni"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Keterangan Keluarga Besar
              </label>
              <input
                type="text"
                value={draft.closing.familyName}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    closing: { ...p.closing, familyName: e.target.value },
                  }))
                }
                placeholder="Beserta Kedua Keluarga Besar"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Semboyan Baris Bawah
              </label>
              <input
                type="text"
                value={draft.closing.footerMotto}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    closing: { ...p.closing, footerMotto: e.target.value },
                  }))
                }
                placeholder="Sipakatau, Sipakalebbi, Sipakainge’"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#E7C97E]">
                Teks Catatan Kaki (Footer)
              </label>
              <input
                type="text"
                value={draft.closing.footerText}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    closing: { ...p.closing, footerText: e.target.value },
                  }))
                }
                placeholder="Royal Bugis Digital Invitation"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>
      </AccordionSection>
    </div>
  );
}
