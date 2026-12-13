import type { WeddingThemeId } from '../lib/themes';

/** Ornamen panggung: WebP transparan siap tampil (tanpa diproses ulang di HP tamu). */
export const SCENERY_ASSETS = {
  mountains: '/media/latar-pegunungan.webp',
  bambooDecoration: '/media/bambu-hiasan.webp',
  framingTree: '/media/pohon-bingkai.webp',
  pinkSideFlowers: '/media/bunga-pink-samping.webp',
  bottomMaroonBush: '/media/semak-marun-bawah.webp',
  middleRoseBranch: '/media/pohon-tengah-rose.webp',
  mainFrame: '/media/bingkai-utama.webp',
  bugisHouse: '/media/rumah-bugis.webp',
  bugisHouseSoft: '/media/rumah-bugis-lembut.webp',
  bottomMaroonFlowers: '/media/bunga-bawah-marun.webp',
  paperTexture: '/media/tekstur-kertas.webp',
} as const;

export const GENERATED_ASSETS = {
  akramPortrait: '/media/foto-akram.webp',
  anniPortrait: '/media/foto-anni.webp',
  couplePortrait: '/media/foto-pasangan.webp',
  liveCeremony: '/media/foto-pelaminan.webp',
  galleryWideCoastal: '/media/foto-dermaga-senja.webp',
  gallerySeated: '/media/foto-pasangan-duduk.webp',
  galleryHandsRings: '/media/foto-cincin.webp',
  loveStoryTwilight: '/media/foto-lampion.webp',
  rsvpSilhouette: '/media/foto-siluet.webp',
  footerPhoto: '/media/foto-footer.webp',
} as const;

export const DEFAULT_MUSIC_SRC = '/media/sukkuru-nasaba-sukku.m4a';

/**
 * Alamat berkas lama yang masih tersimpan di Firestore / cache HP tamu.
 * Diterjemahkan otomatis ke berkas baru agar tidak ada gambar atau lagu yang 404.
 */
const LEGACY_ASSET_PATHS: Readonly<Record<string, string>> = {
  '/rumah-bugis.png': SCENERY_ASSETS.bugisHouse,
  '/assets/aistudio/Misty_mountains_and_pine_forests_13d77467_99d47144.jpg':
    SCENERY_ASSETS.mountains,
  '/assets/aistudio/1797089300528_3db64f9f.jpg': GENERATED_ASSETS.footerPhoto,
  '/assets/aistudio/Abi_Rafdi_-_Sukkuru_Nasaba_Sukku__mp3.pm__376acfba.aac':
    DEFAULT_MUSIC_SRC,
  '/src/assets/images/akram_studio_portrait_1796974184722.jpg':
    GENERATED_ASSETS.akramPortrait,
  '/src/assets/images/anni_studio_portrait_1796974188873.jpg':
    GENERATED_ASSETS.anniPortrait,
  '/src/assets/images/couple_save_date_1796974187515.jpg':
    GENERATED_ASSETS.couplePortrait,
  '/src/assets/images/live_stream_ceremony_1796975408464.jpg':
    GENERATED_ASSETS.liveCeremony,
  '/src/assets/images/gallery_wide_coastal_1796975409072.jpg':
    GENERATED_ASSETS.galleryWideCoastal,
  '/src/assets/images/gallery_couple_seated_1796975410192.jpg':
    GENERATED_ASSETS.gallerySeated,
  '/src/assets/images/gallery_hands_rings_1796975408460.jpg':
    GENERATED_ASSETS.galleryHandsRings,
  '/src/assets/images/love_story_twilight_1796975411735.jpg':
    GENERATED_ASSETS.loveStoryTwilight,
  '/src/assets/images/rsvp_dark_silhouette_1796975412288.jpg':
    GENERATED_ASSETS.rsvpSilhouette,
};

/** Menerjemahkan semua alamat berkas lama di dalam objek pengaturan undangan. */
export function upgradeLegacyAssetPaths<T>(input: T): T {
  if (typeof input === 'string') {
    if (!input.startsWith('/')) return input;
    return (LEGACY_ASSET_PATHS[input] ?? input) as T;
  }
  if (Array.isArray(input)) {
    return input.map(upgradeLegacyAssetPaths) as T;
  }
  if (input && typeof input === 'object') {
    return Object.fromEntries(
      Object.entries(input).map(([key, value]) => [key, upgradeLegacyAssetPaths(value)])
    ) as T;
  }
  return input;
}

export type MediaFitMode = 'auto' | 'cover';
export type CinematicColorGrade =
  | 'warm'
  | 'monochrome'
  | 'golden-detail'
  | 'serene-warm';

export interface GalleryItem {
  id: string;
  src: string;
  alt: string;
  caption: string;
  imgClass?: string;
  fitMode?: MediaFitMode;
}

export interface CinematicSlideItem {
  id: string;
  src: string;
  alt: string;
  phase: 'smooth' | 'montage';
  grade?: CinematicColorGrade;
  fitMode?: MediaFitMode;
  objectPos?: string;
}

export interface GuestReply {
  id: string;
  name: string;
  message: string;
  createdAt: string;
}

export interface GuestWish {
  id: string;
  name: string;
  message: string;
  createdAt: string;
  replies: GuestReply[];
}

export interface WeddingSettings {
  updatedByAdminAt?: string;
  themeId?: WeddingThemeId;
  coupleShort: string;
  openingKicker: string;
  openingGreeting: string;
  openingButtonText: string;
  dateDisplay: string;
  eventIsoDate: string;
  whatsappNumber: string;
  groom: {
    shortName: string;
    fullName: string;
    parents: string;
    instagramHandle: string;
    instagramUrl: string;
    portrait: string;
  };
  bride: {
    shortName: string;
    fullName: string;
    parents: string;
    instagramHandle: string;
    instagramUrl: string;
    portrait: string;
  };
  media: {
    coverPhoto: string;
    sceneryBackdrop?: string;
    bugisHouse?: string;
    saveTheDatePhoto: string;
    rsvpPhoto: string;
    wishesPhoto: string;
    closingPhoto: string;
  };
  mediaFit?: {
    coverPhoto?: MediaFitMode;
    sceneryBackdrop?: MediaFitMode;
    saveTheDatePhoto?: MediaFitMode;
    groomPortrait?: MediaFitMode;
    bridePortrait?: MediaFitMode;
    rsvpPhoto?: MediaFitMode;
    wishesPhoto?: MediaFitMode;
    closingPhoto?: MediaFitMode;
    footerPhoto?: MediaFitMode;
  };
  texts: {
    coupleDividerDate: string;
    eventHeading: string;
    eventIntro: string;
    giftIntro: string;
    giftConfirmIntro: string;
    rsvpSubtitle: string;
    wishesSubtitle: string;
    closingGreeting: string;
  };
  cinematic: {
    bottomCaption: string;
    mode?: 'photos' | 'video';
    videoUrl?: string;
    videoFitMode?: MediaFitMode;
    slides?: CinematicSlideItem[];
    photos: {
      couplePortrait: string;
      galleryWideCoastal: string;
      loveStoryTwilight: string;
      galleryHandsRings: string;
      akramPortrait: string;
      anniPortrait: string;
      rsvpSilhouette: string;
      liveCeremony: string;
      gallerySeated: string;
    };
  };
  music: {
    src: string;
    trackName: string;
    introStartSec: number;
  };
  quranQuote: {
    surah: string;
    arabic: string;
    translation: string;
  };
  events: Array<{
    id: string;
    title: string;
    dayDate: string;
    time: string;
    venue: string;
    address: string;
    mapUrl: string;
  }>;
  liveStreaming: {
    schedule: string;
    description: string;
    streamUrl: string;
  };
  galleryWide: GalleryItem[];
  galleryPortraitGrid: GalleryItem[];
  loveStorySlides: Array<{
    id: string;
    src: string;
    alt: string;
    label: string;
    fitMode?: MediaFitMode;
  }>;
  loveStoryChapters: Array<{
    id: string;
    title: string;
    period: string;
    story: string;
  }>;
  weddingGift: {
    accounts: Array<{
      id: string;
      bank: string;
      accountNumber: string;
      accountHolder: string;
    }>;
    shippingAddress: {
      recipient: string;
      address: string;
    };
  };
  footer: {
    creatorName: string;
    websiteUrl: string;
    instagramUrl: string;
    whatsappUrl: string;
    photoUrl: string;
    typingText: string;
    prayerText: string;
  };
}

export const DEFAULT_WEDDING_SETTINGS: WeddingSettings = {
  themeId: 'marun-emas-bugis',
  coupleShort: 'Akram & Anni Mujahida',
  openingKicker: 'THE WEDDING OF',
  openingGreeting: 'Kepada Yth. Bapak/Ibu/Saudara/i',
  openingButtonText: 'Buka Undangan',
  dateDisplay: 'Senin, 19 April 2027',
  eventIsoDate: '2027-04-19T08:00:00+08:00',
  whatsappNumber: '6281234567890',
  groom: {
    shortName: 'Akram',
    fullName: 'Akram',
    parents: 'Putra pertama dari Bapak H. Darmawan & Ibu Hj. Rosmini',
    instagramHandle: '@akram',
    instagramUrl: 'https://www.instagram.com/',
    portrait: GENERATED_ASSETS.akramPortrait,
  },
  bride: {
    shortName: 'Anni Mujahida',
    fullName: 'Anni Mujahida',
    parents: 'Putri kedua dari Bapak H. Syamsuddin & Ibu Hj. Hasnah',
    instagramHandle: '@annimujahida',
    instagramUrl: 'https://www.instagram.com/',
    portrait: GENERATED_ASSETS.anniPortrait,
  },
  media: {
    coverPhoto: GENERATED_ASSETS.couplePortrait,
    sceneryBackdrop: SCENERY_ASSETS.mountains,
    bugisHouse: SCENERY_ASSETS.bugisHouse,
    saveTheDatePhoto: GENERATED_ASSETS.couplePortrait,
    rsvpPhoto: GENERATED_ASSETS.couplePortrait,
    wishesPhoto: GENERATED_ASSETS.loveStoryTwilight,
    closingPhoto: GENERATED_ASSETS.couplePortrait,
  },
  mediaFit: {
    coverPhoto: 'auto',
    sceneryBackdrop: 'cover',
    saveTheDatePhoto: 'auto',
    groomPortrait: 'auto',
    bridePortrait: 'auto',
    rsvpPhoto: 'auto',
    wishesPhoto: 'auto',
    closingPhoto: 'auto',
    footerPhoto: 'auto',
  },
  texts: {
    coupleDividerDate: '19 . 04 . 2027',
    eventHeading: 'Wedding Event',
    eventIntro:
      'Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri rangkaian acara pernikahan kami.',
    giftIntro:
      'Doa restu Bapak/Ibu/Saudara/i merupakan karunia yang sangat berarti bagi kami. Namun apabila memberi adalah ungkapan tanda kasih, dapat melalui:',
    giftConfirmIntro:
      'Silakan konfirmasikan tanda kasih yang telah Anda kirimkan melalui formulir berikut.',
    rsvpSubtitle:
      'Merupakan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan mengonfirmasi kehadiran pada acara pernikahan kami.',
    wishesSubtitle:
      'Kirimkan doa dan ucapan terbaik untuk perjalanan hidup baru kami.',
    closingGreeting: 'TERIMA KASIH',
  },
  cinematic: {
    bottomCaption: 'AKRAM & ANNI MUJAHIDA • THE BEGINNING',
    mode: 'photos',
    videoUrl: '',
    videoFitMode: 'auto',
    slides: [
      {
        id: 'smooth-1-opening',
        src: GENERATED_ASSETS.couplePortrait,
        alt: 'Akram dan Anni Mujahida dalam nuansa adat Bugis hangat',
        phase: 'smooth',
        grade: 'warm',
        fitMode: 'auto',
        objectPos: 'object-top',
      },
      {
        id: 'smooth-2-monochrome',
        src: GENERATED_ASSETS.galleryWideCoastal,
        alt: 'Potret monokrom elegan Akram dan Anni Mujahida di tepi senja',
        phase: 'smooth',
        grade: 'monochrome',
        fitMode: 'auto',
        objectPos: 'object-center',
      },
      {
        id: 'smooth-3-twilight',
        src: GENERATED_ASSETS.loveStoryTwilight,
        alt: 'Akram dan Anni Mujahida bertatap mesra di bawah cahaya lampion',
        phase: 'smooth',
        grade: 'warm',
        fitMode: 'auto',
        objectPos: 'object-top',
      },
      {
        id: 'smooth-4-rings',
        src: GENERATED_ASSETS.galleryHandsRings,
        alt: 'Detail cincin dan jemari pengantin Akram dan Anni Mujahida',
        phase: 'smooth',
        grade: 'golden-detail',
        fitMode: 'auto',
        objectPos: 'object-center',
      },
      {
        id: 'montage-1-akram',
        src: GENERATED_ASSETS.akramPortrait,
        alt: 'Potret studio Akram',
        phase: 'montage',
        grade: 'warm',
        fitMode: 'auto',
        objectPos: 'object-top',
      },
      {
        id: 'montage-2-anni',
        src: GENERATED_ASSETS.anniPortrait,
        alt: 'Potret studio Anni Mujahida',
        phase: 'montage',
        grade: 'warm',
        fitMode: 'auto',
        objectPos: 'object-top',
      },
      {
        id: 'montage-3-silhouette',
        src: GENERATED_ASSETS.rsvpSilhouette,
        alt: 'Siluet romantis Akram dan Anni Mujahida di gerbang ukir',
        phase: 'montage',
        grade: 'golden-detail',
        fitMode: 'auto',
        objectPos: 'object-center',
      },
      {
        id: 'montage-4-mono-coastal',
        src: GENERATED_ASSETS.galleryWideCoastal,
        alt: 'Langkah berdua Akram dan Anni Mujahida dalam nuansa hitam-putih',
        phase: 'montage',
        grade: 'monochrome',
        fitMode: 'auto',
        objectPos: 'object-center',
      },
      {
        id: 'montage-5-ceremony',
        src: GENERATED_ASSETS.liveCeremony,
        alt: 'Pelaminan adat Bugis Akram dan Anni Mujahida',
        phase: 'montage',
        grade: 'warm',
        fitMode: 'auto',
        objectPos: 'object-center',
      },
      {
        id: 'montage-6-rings',
        src: GENERATED_ASSETS.galleryHandsRings,
        alt: 'Cincin pernikahan dan sentuhan sutra Bugis',
        phase: 'montage',
        grade: 'golden-detail',
        fitMode: 'auto',
        objectPos: 'object-center',
      },
      {
        id: 'landing-best-couple',
        src: GENERATED_ASSETS.gallerySeated,
        alt: 'Potret duduk penuh kehangatan Akram dan Anni Mujahida',
        phase: 'montage',
        grade: 'serene-warm',
        fitMode: 'auto',
        objectPos: 'object-top',
      },
    ],
    photos: {
      couplePortrait: GENERATED_ASSETS.couplePortrait,
      galleryWideCoastal: GENERATED_ASSETS.galleryWideCoastal,
      loveStoryTwilight: GENERATED_ASSETS.loveStoryTwilight,
      galleryHandsRings: GENERATED_ASSETS.galleryHandsRings,
      akramPortrait: GENERATED_ASSETS.akramPortrait,
      anniPortrait: GENERATED_ASSETS.anniPortrait,
      rsvpSilhouette: GENERATED_ASSETS.rsvpSilhouette,
      liveCeremony: GENERATED_ASSETS.liveCeremony,
      gallerySeated: GENERATED_ASSETS.gallerySeated,
    },
  },
  music: {
    src: DEFAULT_MUSIC_SRC,
    trackName: 'Abi Rafdi - Sukkuru Nasaba Sukku',
    introStartSec: 1.4,
  },
  quranQuote: {
    surah: 'QS. Ar-Rum Ayat 21',
    arabic:
      'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً',
    translation:
      '“Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang. Sungguh, pada yang demikian itu benar-benar terdapat tanda-tanda bagi kaum yang berpikir.”',
  },
  events: [
    {
      id: 'akad',
      title: 'AKAD NIKAH',
      dayDate: 'SENIN, 19 APRIL 2027',
      time: '08.00 – 10.00 WITA',
      venue: 'Masjid Raya Al-Markaz Al-Islami',
      address:
        'Kabba, Kec. Minasatene, Kabupaten Pangkajene dan Kepulauan, Sulawesi Selatan 90613',
      mapUrl:
        'https://www.google.com/maps/search/?api=1&query=4HHR%2BGVF%2C+Kabba%2C+Kec.+Minasatene%2C+Kabupaten+Pangkajene+Dan+Kepulauan%2C+Sulawesi+Selatan+90613',
    },
    {
      id: 'resepsi',
      title: 'RESEPSI PERNIKAHAN',
      dayDate: 'SENIN, 19 APRIL 2027',
      time: '11.00 – 15.00 WITA',
      venue: 'Gedung Balai Manunggal',
      address:
        'Kabba, Kec. Minasatene, Kabupaten Pangkajene dan Kepulauan, Sulawesi Selatan 90613',
      mapUrl:
        'https://www.google.com/maps/search/?api=1&query=4HHR%2BGVF%2C+Kabba%2C+Kec.+Minasatene%2C+Kabupaten+Pangkajene+Dan+Kepulauan%2C+Sulawesi+Selatan+90613',
    },
  ],
  liveStreaming: {
    schedule: 'Senin, 19 April 2027 · Pukul 08.00 WITA',
    description:
      'Bagi keluarga dan sahabat yang berhalangan hadir langsung, silakan menyaksikan momen sakral Akad Nikah kami secara langsung melalui siaran streaming.',
    streamUrl: 'https://www.youtube.com/watch?v=n5cILsoc1v4',
  },
  galleryWide: [
    {
      id: 'wide-1',
      src: GENERATED_ASSETS.galleryWideCoastal,
      alt: 'Akram dan Anni Mujahida berjalan di dermaga senja Makassar',
      caption: 'Senja di Dermaga Losari',
    },
    {
      id: 'wide-2',
      src: GENERATED_ASSETS.liveCeremony,
      alt: 'Pelaminan adat Bugis Akram dan Anni Mujahida',
      caption: 'Nuansa Pelaminan Adat Bugis',
    },
  ],
  galleryPortraitGrid: [
    {
      id: 'grid-1',
      src: GENERATED_ASSETS.couplePortrait,
      alt: 'Potret resmi Akram dan Anni Mujahida di rumah adat',
      caption: 'Busana Adat Bugis Marun',
      imgClass: 'object-top',
    },
    {
      id: 'grid-2',
      src: GENERATED_ASSETS.gallerySeated,
      alt: 'Akram dan Anni Mujahida duduk di kursi ukir klasik',
      caption: 'Potret Duduk Klasik',
      imgClass: 'object-top',
    },
    {
      id: 'grid-3',
      src: GENERATED_ASSETS.galleryHandsRings,
      alt: 'Detail cincin dan gelang adat Bugis',
      caption: 'Jemari dan Cincin Pengantin',
      imgClass: 'object-center',
    },
    {
      id: 'grid-4',
      src: GENERATED_ASSETS.loveStoryTwilight,
      alt: 'Akram dan Anni Mujahida bertatap mesra di bawah lampion',
      caption: 'Senyum di Pelataran Lampion',
      imgClass: 'object-top',
    },
    {
      id: 'grid-5',
      src: GENERATED_ASSETS.akramPortrait,
      alt: 'Potret studio Akram memakai Songkok Recca',
      caption: 'Akram',
      imgClass: 'object-top',
    },
    {
      id: 'grid-6',
      src: GENERATED_ASSETS.anniPortrait,
      alt: 'Potret studio Anni Mujahida memakai Baju Bodo',
      caption: 'Anni Mujahida',
      imgClass: 'object-top',
    },
    {
      id: 'grid-7',
      src: GENERATED_ASSETS.rsvpSilhouette,
      alt: 'Siluet Akram dan Anni Mujahida di gerbang ukir',
      caption: 'Siluet di Ambang Pintu',
      imgClass: 'object-center',
    },
    {
      id: 'grid-8',
      src: GENERATED_ASSETS.gallerySeated,
      alt: 'Potret klasik hitam putih sephia Akram dan Anni Mujahida',
      caption: 'Momen Monokrom Klasik',
      imgClass: 'object-top sepia-[0.45] contrast-110',
    },
    {
      id: 'grid-9',
      src: GENERATED_ASSETS.galleryHandsRings,
      alt: 'Detail sutra Bugis dan perhiasan emas',
      caption: 'Tenun Sutra & Emas Bugis',
      imgClass: 'object-bottom sepia-[0.25]',
    },
    {
      id: 'grid-10',
      src: GENERATED_ASSETS.couplePortrait,
      alt: 'Akram dan Anni Mujahida berdampingan penuh kehangatan',
      caption: 'Langkah Menuju Pelaminan',
      imgClass: 'object-center brightness-95',
    },
    {
      id: 'grid-11',
      src: GENERATED_ASSETS.loveStoryTwilight,
      alt: 'Momen ceria Akram dan Anni Mujahida bernuansa hangat',
      caption: 'Tawa di Penghujung Senja',
      imgClass: 'object-center saturate-90',
    },
    {
      id: 'grid-12',
      src: GENERATED_ASSETS.galleryWideCoastal,
      alt: 'Akram dan Anni Mujahida bergandengan tangan di pantai',
      caption: 'Janji Sepanjang Hayat',
      imgClass: 'object-center',
    },
  ],
  loveStorySlides: [
    {
      id: 'story-photo-1',
      src: GENERATED_ASSETS.loveStoryTwilight,
      alt: 'Pertemuan penuh kehangatan Akram dan Anni Mujahida',
      label: 'Awal Pertemuan',
    },
    {
      id: 'story-photo-2',
      src: GENERATED_ASSETS.gallerySeated,
      alt: 'Momen lamaran adat Bugis Akram dan Anni Mujahida',
      label: 'Mappetuada & Lamaran',
    },
    {
      id: 'story-photo-3',
      src: GENERATED_ASSETS.couplePortrait,
      alt: 'Persiapan hari pernikahan Akram dan Anni Mujahida',
      label: 'Menuju Hari Bahagia',
    },
  ],
  loveStoryChapters: [
    {
      id: 'chapter-1',
      title: 'AWAL BERTEMU',
      period: '2023',
      story:
        'Berawal dari pertemuan singkat di sebuah kegiatan alumni di Makassar, percakapan sederhana perlahan menumbuhkan rasa nyaman dan saling menghargai.',
    },
    {
      id: 'chapter-2',
      title: 'LAMARAN',
      period: '2026',
      story:
        'Dengan restu kedua orang tua, keluarga besar bersilaturahmi dalam prosesi Mappetuada sebagai langkah awal menyatukan niat suci menuju pernikahan.',
    },
    {
      id: 'chapter-3',
      title: 'MENIKAH',
      period: '2027',
      story:
        'Kini tibalah saatnya kami mengikat janji suci di hadapan Allah SWT dan keluarga besar untuk membangun rumah tangga yang sakinah, mawaddah, warahmah.',
    },
  ],
  weddingGift: {
    accounts: [
      {
        id: 'bsi',
        bank: 'Bank Syariah Indonesia (BSI)',
        accountNumber: '7192837465',
        accountHolder: 'a.n. Akram',
      },
      {
        id: 'mandiri',
        bank: 'Bank Mandiri',
        accountNumber: '1520098765432',
        accountHolder: 'a.n. Anni Mujahida',
      },
    ],
    shippingAddress: {
      recipient: 'Akram & Anni Mujahida',
      address:
        'Jl. Andi Pangeran Pettarani Blok C No. 18, Panakkukang, Kota Makassar, Sulawesi Selatan 90231',
    },
  },
  footer: {
    creatorName: 'Bugis Heritage Invitation',
    websiteUrl: 'https://www.instagram.com/',
    instagramUrl: 'https://www.instagram.com/',
    whatsappUrl: 'https://wa.me/6281234567890',
    photoUrl: GENERATED_ASSETS.footerPhoto,
    typingText: 'Special from Kewa The Gang · Happy Wedding Akram & Anni Mujahida',
    prayerText: 'Insya Allah Sakinah, Mawaddah, Warahmah',
  },
};

