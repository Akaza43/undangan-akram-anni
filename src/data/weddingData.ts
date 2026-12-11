import defaultBugisCoupleCover from '../assets/images/bugis_couple_cover_1796903154569.jpg';
import defaultBugisBridePortrait from '../assets/images/bugis_bride_portrait_1796904089638.jpg';
import defaultBugisGroomPortrait from '../assets/images/bugis_groom_portrait_1796904095331.jpg';
import defaultBugisGalleryWide from '../assets/images/bugis_gallery_wide_1796905226282.jpg';
import defaultBugisGalleryCloseup from '../assets/images/bugis_gallery_closeup_1796905274571.jpg';
import defaultBugisStoryLamaran from '../assets/images/bugis_story_lamaran_1796905236167.jpg';
import {
  DEFAULT_LUXURY_THEME,
  normalizeThemeConfig,
  type LuxuryThemeConfig,
  type LuxuryThemePresetId,
} from '../utils/luxuryThemeEngine';

export interface FallbackAssetPair {
  primary: string;
  fallback: string;
}

/**
 * Lightweight static media assets served directly from public/ (admin uploads go to Vercel Blob, see src/mediaUpload.ts).
 * Each asset registers its primary filename plus an automatic fallback filename.
 */
export const PUBLIC_MEDIA_ASSETS: {
  introVideo: FallbackAssetPair;
  bgTenun: FallbackAssetPair;
  bgSaoraja: FallbackAssetPair;
} = {
  // Note: the old fallback files (1000261049_2.mp4, 1000261035.jpg, 1000261036.jpg) never
  // existed in public/, so every visit wasted a request on them. Fallback = primary now.
  introVideo: {
    primary: '/intro-bugis.mp4',
    fallback: '/intro-bugis.mp4',
  },
  bgTenun: {
    primary: '/bg-tenun.jpg',
    fallback: '/bg-tenun.jpg',
  },
  bgSaoraja: {
    primary: '/bg-saoraja.jpg',
    fallback: '/bg-saoraja.jpg',
  },
} as const;

export function buildCssBgFallback(asset: FallbackAssetPair): string {
  if (!asset.fallback || asset.fallback === asset.primary) {
    return `url("${asset.primary}")`;
  }
  return `url("${asset.primary}"), url("${asset.fallback}")`;
}

export const ASSET_PATHS = {
  // Streaming Background Music (.aac preserved for iOS Safari & Android Chrome)
  music: '/assets/musik-pengantin.aac',

  // Static public/ Royal Bugis intro video & backgrounds
  introVideo: PUBLIC_MEDIA_ASSETS.introVideo.primary,
  introVideoFallback: PUBLIC_MEDIA_ASSETS.introVideo.fallback,
  bgTenun: PUBLIC_MEDIA_ASSETS.bgTenun.primary,
  bgTenunFallback: PUBLIC_MEDIA_ASSETS.bgTenun.fallback,
  bgSaoraja: PUBLIC_MEDIA_ASSETS.bgSaoraja.primary,
  bgSaorajaFallback: PUBLIC_MEDIA_ASSETS.bgSaoraja.fallback,

  // Default swappable Royal Bugis portraits & editorial gallery photos (replaceable anytime via Admin uploader)
  fotoCover: defaultBugisCoupleCover,
  fotoWanita: defaultBugisBridePortrait,
  fotoPria: defaultBugisGroomPortrait,
  galleryWide: defaultBugisGalleryWide,
  galleryCloseup: defaultBugisGalleryCloseup,
  storyLamaran: defaultBugisStoryLamaran,
} as const;

export interface WeddingPerson {
  calligraphyName: string;
  fullName: string;
  roleLabel: string;
  parents: string;
  father: string;
  mother: string;
  origin: string;
  instagramHandle: string;
  instagramUrl: string;
  photo: string;
}

export interface WeddingEventItem {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  day: string;
  date: string;
  time: string;
  venue: string;
  plusCode: string;
  address: string;
  mapsUrl: string;
  buttonLabel: string;
  visible: boolean;
}

export interface GalleryPhotoItem {
  id: string;
  src: string;
  alt: string;
  caption: string;
  aspect: 'tall' | 'portrait' | 'wide' | 'square';
}

export interface LoveStoryItem {
  id: string;
  chapter: string;
  year: string;
  title: string;
  photo: string;
  videoUrl?: string;
  body: string;
}

export interface GiftAccountItem {
  id: string;
  bankName: string;
  accountNumber: string;
  accountDisplay: string;
  accountHolder: string;
  branch: string;
}

export interface WaTemplatesConfig {
  baseUrl: string;
  personal: string;
  keluarga: string;
  alumni: string;
}

export type SectionBgMode = 'photo' | 'gradient';

export interface WeddingMediaPayload {
  coverPhoto: string;
  groomPhoto: string;
  bridePhoto: string;
  featurePhoto: string;
  closingPhoto: string;
  sectionBgPhoto: string;
  sectionBgMode: SectionBgMode;
  posterImage: string;
  introVideoUrl?: string;
  galleryVideoUrl?: string;
  galleryPhotos: string[];
  loveStoryPhotos: string[];
  loveStoryVideos?: string[];
}

export type LuxuryThemeId = LuxuryThemePresetId;

export interface WeddingData {
  luxuryTheme: LuxuryThemeId;
  themeConfig: LuxuryThemeConfig;

  // Cover Gate & Hero Video Texts (100% Editable)
  coverSubtitle: string;
  coverTopLabel: string;
  coupleShort: string;
  monogram: string;
  coverGreetingPrefix: string;
  coverOpenButtonText: string;
  coverDisclaimer: string;
  heroSkipButtonText: string;
  heroScrollCueText: string;

  // Media URLs
  coverPhoto: string;
  coverPhotoUrl: string;
  featurePhoto: string;
  closingPhoto: string;
  sectionBgPhoto: string;
  sectionBgMode: SectionBgMode;
  musicLabel: string;

  // Core Date & Location
  weddingDateISO: string;
  weddingDateDisplay: string;
  weddingDateShort: string;
  locationCity: string;
  whatsappNumber: string;

  // Section 2: Quote / Ayat
  quote: {
    title: string;
    arabicIntro: string;
    verse: string;
    source: string;
    bugisWisdom: string;
  };

  // Section 3: Bride & Groom Section Copy
  brideGroomSection: {
    heading: string;
    greeting: string;
    introText: string;
    instagramButtonLabel: string;
  };

  // Section 4: Save the Date Copy
  saveTheDateSection: {
    heading: string;
    buttonLabel: string;
    googleCalendarLabel: string;
    passedMessage: string;
    wisdomNote: string;
  };

  // Section 5: Events Section Copy
  eventsSection: {
    heading: string;
  };

  // Section 6: Gallery Copy
  gallerySection: {
    heading: string;
    subtitle: string;
  };

  // Section 7: Love Story Copy
  loveStorySection: {
    heading: string;
  };

  // Section 8: Wedding Gift Copy
  giftSection: {
    heading: string;
    introNote: string;
    physicalGiftHeading: string;
    copyAccountLabel: string;
    copyAddressLabel: string;
  };

  // Section 9: Wishes Copy
  wishesSection: {
    heading: string;
    subtitle: string;
    submitButtonLabel: string;
  };

  // Section 10: Closing & Footer Copy
  closingPrayer: {
    title: string;
    arabic: string;
    translation: string;
    source: string;
  };

  closing: {
    heading: string;
    title: string;
    paragraph: string;
    coupleNames: string;
    familyName: string;
    footerMotto: string;
    footerText: string;
  };

  groom: WeddingPerson;
  bride: WeddingPerson;

  calendarEvent: {
    title: string;
    startUtc: string;
    endUtc: string;
    location: string;
    details: string;
  };

  venueName: string;
  venueAddressFull: string;
  venuePlusCode: string;
  venueMapEmbedUrl: string;
  venueMapsLink: string;

  events: WeddingEventItem[];

  liveStreaming: {
    visible: boolean;
    title: string;
    date: string;
    time: string;
    platform: string;
    description: string;
    streamUrl: string;
    buttonLabel: string;
  };

  preweddingVideo: {
    title: string;
    subtitle: string;
    youtubeUrl: string;
    youtubeEmbedUrl: string;
    posterImage: string;
  };

  gallery: GalleryPhotoItem[];
  loveStory: LoveStoryItem[];
  gifts: GiftAccountItem[];

  physicalGiftAddress: {
    recipient: string;
    phone: string;
    address: string;
  };

  waTemplates: WaTemplatesConfig;

  weddingMedia: {
    coverPhoto?: string;
    groomPhoto?: string;
    bridePhoto?: string;
    featurePhoto?: string;
    closingPhoto?: string;
    sectionBgPhoto?: string;
    sectionBgMode?: SectionBgMode;
    galleryPhotos?: string[];
    storyPhotos?: string[];
    storyVideos?: string[];
    introVideoUrl: string;
    galleryVideoUrl?: string;
  };
}

export const WEDDING_DATA: WeddingData = {
  luxuryTheme: 'royal-maroon',
  themeConfig: { ...DEFAULT_LUXURY_THEME },

  coverSubtitle: 'The Wedding of',
  coverTopLabel: 'THE WEDDING OF',
  coupleShort: 'Akram & Anni',
  monogram: 'A & A',
  coverGreetingPrefix: 'Kepada Yth.\nBapak/Ibu/Saudara/i',
  coverOpenButtonText: 'Buka Undangan',
  coverDisclaimer: 'Mohon maaf apabila ada kesalahan penulisan nama/gelar',
  heroSkipButtonText: 'Lewati Intro',
  heroScrollCueText: 'SCROLL KE BAWAH',

  coverPhoto: ASSET_PATHS.fotoCover,
  coverPhotoUrl: ASSET_PATHS.fotoCover,
  featurePhoto: ASSET_PATHS.fotoCover,
  closingPhoto: ASSET_PATHS.fotoCover,
  sectionBgPhoto: PUBLIC_MEDIA_ASSETS.bgSaoraja.primary,
  sectionBgMode: 'photo',
  musicLabel: 'Abi Rafdi - Mula Macenning',
  weddingDateISO: '2027-04-19T09:00:00+08:00',
  weddingDateDisplay: 'Senin, 19 April 2027',
  weddingDateShort: '19 . 04 . 2027',
  locationCity: 'Kabba, Minasatene — Pangkep, Sulawesi Selatan',
  whatsappNumber: '6285299559300',

  quote: {
    title: 'We Found Love',
    arabicIntro: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
    verse:
      '“Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan-pasangan dari jenismu sendiri, supaya kamu cenderung dan merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang. Sesungguhnya pada yang demikian itu benar-benar terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir.”',
    source: 'QS. Ar-Rum : 21',
    bugisWisdom:
      '“Sipakatau, Sipakalebbi, Sipakainge’” — Saling memanusiakan, saling memuliakan, dan saling mengingatkan dalam kasih hingga menua bersama.',
  },

  brideGroomSection: {
    heading: 'Mempelai',
    greeting: "Assalamu'alaikum Warahmatullaahi Wabarakaatuh",
    introText:
      'Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami:',
    instagramButtonLabel: 'Instagram',
  },

  saveTheDateSection: {
    heading: 'Save the Date',
    buttonLabel: 'Save The Date',
    googleCalendarLabel: 'Simpan via Google Calendar',
    passedMessage: 'Hari bahagia telah tiba — selamat datang di acara kami.',
    wisdomNote: 'Sipakatau, Sipakalebbi, Sipakainge’',
  },

  eventsSection: {
    heading: 'Wedding Event',
  },

  gallerySection: {
    heading: 'Our Gallery',
    subtitle: 'Potret bahagia Akram & Anni dalam balutan adat Bugis',
  },

  loveStorySection: {
    heading: 'Love Story',
  },

  giftSection: {
    heading: 'Wedding Gift',
    introNote:
      'Doa restu Bapak/Ibu/Saudara/i merupakan karunia yang sangat berarti bagi kami. Namun apabila memberi merupakan ungkapan tanda kasih, Anda dapat menyampaikannya melalui:',
    physicalGiftHeading: 'Kirim Kado',
    copyAccountLabel: 'Salin Rekening',
    copyAddressLabel: 'Salin Alamat',
  },

  wishesSection: {
    heading: 'Wishes',
    subtitle: 'Kirimkan doa restu serta konfirmasi kehadiran Anda untuk kedua mempelai.',
    submitButtonLabel: 'Kirim Ucapan',
  },

  closingPrayer: {
    title: 'Doa Untuk Pengantin',
    arabic:
      'بَارَكَ اللّٰهُ لَكَ وَبَارَكَ عَلَيْكَ وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ',
    translation:
      '“Semoga Allah memberkahimu di waktu bahagia dan memberkahimu di waktu susah, serta mengumpulkan kalian berdua dalam kebaikan.”',
    source: 'HR. Abu Daud',
  },

  closing: {
    heading: 'Thank You',
    title: "Kurru Sumange' — Terima Kasih",
    paragraph:
      'Merupakan suatu kehormatan dan kebahagiaan yang mendalam bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir serta memberikan doa restu bagi perjalanan baru kami.',
    coupleNames: 'Akram & Anni',
    familyName: 'Beserta Kedua Keluarga Besar',
    footerMotto: 'Sipakatau, Sipakalebbi, Sipakainge’',
    footerText: 'special from kewa the gang',
  },

  groom: {
    calligraphyName: 'Akram',
    fullName: 'Akram',
    roleLabel: 'Mempelai Pria',
    parents: 'Putra Pertama dari',
    father: 'Bapak [Nama Ayah Akram]',
    mother: 'Ibu [Nama Ibu Akram]',
    origin: 'Sulawesi Selatan',
    instagramHandle: '@akram',
    instagramUrl: 'https://instagram.com/akram',
    photo: ASSET_PATHS.fotoPria,
  },

  bride: {
    calligraphyName: 'Anni',
    fullName: 'Anni',
    roleLabel: 'Mempelai Wanita',
    parents: 'Putri Kedua dari',
    father: 'Bapak [Nama Ayah Anni]',
    mother: 'Ibu [Nama Ibu Anni]',
    origin: 'Kabba, Minasatene — Pangkep',
    instagramHandle: '@anni',
    instagramUrl: 'https://instagram.com/anni',
    photo: ASSET_PATHS.fotoWanita,
  },

  calendarEvent: {
    title: 'Pernikahan Akram & Anni',
    startUtc: '20270419T010000Z',
    endUtc: '20270419T080000Z',
    location:
      '4HHR+GVF, Kabba, Kec. Minasatene, Kabupaten Pangkajene Dan Kepulauan, Sulawesi Selatan 90613',
    details:
      'Rangkaian Akad Nikah (09.00 WITA) & Resepsi Pernikahan (11.00 – 16.00 WITA) Akram & Anni di Kabba, Minasatene, Pangkep.',
  },

  venueName: 'Kediaman Mempelai',
  venueAddressFull:
    'Kabba, Kec. Minasatene, Kabupaten Pangkajene Dan Kepulauan, Sulawesi Selatan 90613',
  venuePlusCode: '4HHR+GVF, Kabba, Minasatene, Pangkep',
  venueMapEmbedUrl:
    'https://maps.google.com/maps?q=4HHR%2BGVF%2C+Kabba%2C+Kec.+Minasatene%2C+Kabupaten+Pangkajene+Dan+Kepulauan%2C+Sulawesi+Selatan+90613&t=&z=16&ie=UTF8&iwloc=&output=embed',
  venueMapsLink:
    'https://www.google.com/maps/search/?api=1&query=4HHR%2BGVF%2C+Kabba%2C+Kec.+Minasatene%2C+Kabupaten+Pangkajene+Dan+Kepulauan%2C+Sulawesi+Selatan+90613',

  events: [
    {
      id: 'mappacci',
      number: '01',
      title: 'Mappacci',
      subtitle: 'Malam Pacar Adat Bugis',
      day: 'Minggu',
      date: '18 April 2027',
      time: '19.30 WITA – Selesai',
      venue: 'Kediaman Mempelai Wanita',
      plusCode: '4HHR+GVF, Kabba, Minasatene, Pangkep',
      address:
        'Kabba, Kec. Minasatene, Kabupaten Pangkajene Dan Kepulauan, Sulawesi Selatan 90613',
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=4HHR%2BGVF%2C+Kabba%2C+Kec.+Minasatene%2C+Kabupaten+Pangkajene+Dan+Kepulauan%2C+Sulawesi+Selatan+90613',
      buttonLabel: 'Google Maps',
      visible: true,
    },
    {
      id: 'akad',
      number: '02',
      title: 'Akad Nikah',
      subtitle: 'Ijab Kabul & Pengikatan Janji Suci',
      day: 'Senin',
      date: '19 April 2027',
      time: '09.00 WITA – Selesai',
      venue: 'Kediaman Mempelai',
      plusCode: '4HHR+GVF, Kabba, Minasatene, Pangkep',
      address:
        'Kabba, Kec. Minasatene, Kabupaten Pangkajene Dan Kepulauan, Sulawesi Selatan 90613',
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=4HHR%2BGVF%2C+Kabba%2C+Kec.+Minasatene%2C+Kabupaten+Pangkajene+Dan+Kepulauan%2C+Sulawesi+Selatan+90613',
      buttonLabel: 'Google Maps',
      visible: true,
    },
    {
      id: 'resepsi',
      number: '03',
      title: 'Resepsi Pernikahan',
      subtitle: 'Walimatul Ursy & Jamuan Kehormatan',
      day: 'Senin',
      date: '19 April 2027',
      time: '11.00 – 16.00 WITA',
      venue: 'Kediaman Mempelai',
      plusCode: '4HHR+GVF, Kabba, Minasatene, Pangkep',
      address:
        'Kabba, Kec. Minasatene, Kabupaten Pangkajene Dan Kepulauan, Sulawesi Selatan 90613',
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=4HHR%2BGVF%2C+Kabba%2C+Kec.+Minasatene%2C+Kabupaten+Pangkajene+Dan+Kepulauan%2C+Sulawesi+Selatan+90613',
      buttonLabel: 'Google Maps',
      visible: true,
    },
  ],

  liveStreaming: {
    visible: true,
    title: 'Live Streaming',
    date: 'Senin, 19 April 2027',
    time: 'Mulai 09.00 WITA',
    platform: 'YouTube Live · Saoraja Royal Broadcast',
    description:
      'Bagi kerabat dan sahabat yang berhalangan hadir langsung di Kabba, Minasatene (Pangkep), kehangatan doa restu Anda tetap dapat menyertai kami melalui siaran langsung.',
    streamUrl: 'https://www.youtube.com/',
    buttonLabel: 'Live Streaming',
  },

  preweddingVideo: {
    title: 'Film Prewedding — Akram & Anni',
    subtitle: 'Cuplikan Momen Bahagia Adat Bugis',
    youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    youtubeEmbedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1',
    posterImage: ASSET_PATHS.galleryWide,
  },

  gallery: [
    {
      id: 'g1',
      src: ASSET_PATHS.galleryWide,
      alt: 'Akram dan Anni melangkah beriringan di beranda kayu Saoraja',
      caption: 'Cahaya Senja di Beranda Saoraja',
      aspect: 'wide',
    },
    {
      id: 'g2',
      src: ASSET_PATHS.fotoWanita,
      alt: 'Potret mempelai wanita Anni mengenakan Baju Bodo dan mahkota Saloko',
      caption: 'Anni — Anggun dalam Baju Bodo & Mahkota Saloko',
      aspect: 'portrait',
    },
    {
      id: 'g3',
      src: ASSET_PATHS.fotoPria,
      alt: 'Potret mempelai pria Akram mengenakan Jas Tutu dan Songkok Recca',
      caption: 'Akram — Wibawa Songkok Recca & Jas Tutu',
      aspect: 'portrait',
    },
    {
      id: 'g4',
      src: ASSET_PATHS.galleryCloseup,
      alt: 'Tatapan hangat Akram dan Anni dalam balutan sutra maroon emas Bugis',
      caption: 'Tatapan Tenang Menyambut Lembaran Baru',
      aspect: 'portrait',
    },
    {
      id: 'g5',
      src: ASSET_PATHS.storyLamaran,
      alt: 'Senyum hangat Akram dan Anni di teras kayu Saoraja',
      caption: 'Kebahagiaan di Bawah Teduh Saoraja',
      aspect: 'portrait',
    },
    {
      id: 'g6',
      src: ASSET_PATHS.fotoCover,
      alt: 'Potret resmi Akram dan Anni dalam busana adat Bugis',
      caption: 'Akram & Anni — Keagungan Tenun & Sutra Bugis',
      aspect: 'wide',
    },
  ],

  loveStory: [
    {
      id: 'story-1',
      chapter: '01',
      year: '2023',
      title: 'Pertemuan',
      photo: ASSET_PATHS.galleryCloseup,
      body: 'Pertemuan pertama yang penuh kehangatan menjadi awal tumbuhnya rasa saling percaya, kecocokan, dan niat tulus untuk melangkah bersama.',
    },
    {
      id: 'story-2',
      chapter: '02',
      year: '14 Februari 2027',
      title: 'Lamaran',
      photo: ASSET_PATHS.storyLamaran,
      body: 'Melalui prosesi Mappetuada adat Bugis, kedua keluarga besar bersatu dalam doa dan mufakat untuk mengikat janji suci serta menentukan hari baik.',
    },
    {
      id: 'story-3',
      chapter: '03',
      year: '19 April 2027',
      title: 'Hari Bahagia',
      photo: ASSET_PATHS.galleryWide,
      body: 'Mengucap janji setia di hadapan Allah SWT, keluarga, dan para saksi untuk memulai lembaran baru dalam sakinah, mawaddah, warahmah.',
    },
  ],

  gifts: [
    {
      id: 'mandiri',
      bankName: 'Bank Mandiri',
      accountNumber: '1234567890',
      accountDisplay: '1234 5678 90',
      accountHolder: 'Anni',
      branch: 'Transfer Bank',
    },
    {
      id: 'bri-dana',
      bankName: 'Bank BRI / DANA',
      accountNumber: '0987654321',
      accountDisplay: '0987 6543 21',
      accountHolder: 'Akram',
      branch: 'Transfer Bank / E-Wallet',
    },
  ],

  physicalGiftAddress: {
    recipient: 'Akram & Anni',
    phone: '0852-9955-9300',
    address:
      'Kabba, Kec. Minasatene, Kabupaten Pangkajene Dan Kepulauan, Sulawesi Selatan 90613',
  },

  waTemplates: {
    baseUrl: '',
    personal: [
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
      `Akram & Anni`,
    ].join('\n'),
    keluarga: [
      `_Assalamualaikum Warahmatullahi Wabarakatuh_`,
      ``,
      `Kepada yang kami hormati dan sayangi, segenap *[SEBUTAN_GRUP_KELUARGA]*.`,
      ``,
      `Dengan penuh rasa syukur ke hadirat Allah SWT, kami mengundang Bapak/Ibu/Om/Tante/Kakak/Adik beserta seluruh keluarga besar untuk hadir serta memberikan doa restu pada hari bahagia pernikahan kami.`,
      ``,
      `*Berikut link undangan kami*, untuk info lengkap dari acara bisa kunjungi :`,
      ``,
      `[LINK_UNDANGAN_OTOMATIS]`,
      ``,
      `*Harap dibuka dengan chrome*`,
      ``,
      `Kehadiran dan doa restu dari seluruh keluarga besar merupakan kebahagiaan terbesar bagi kami sekeluarga.`,
      ``,
      `*Mohon maaf perihal undangan hanya di bagikan melalui pesan ini.*`,
      ``,
      `Terima kasih banyak atas perhatian dan doanya.`,
      ``,
      `_Wassalamualaikum Warahmatullahi Wabarakatuh_`,
      ``,
      `Salam Hormat`,
      `Akram & Anni`,
    ].join('\n'),
    alumni: [
      `_Assalamualaikum Warahmatullahi Wabarakatuh_`,
      ``,
      `Halo teman-teman dan sahabat *[NAMA_GRUP_ALUMNI]*!`,
      ``,
      `Dengan penuh kebahagiaan, kami ingin berbagi kabar gembira dan mengundang rekan-rekan semua untuk hadir meramaikan serta memberikan doa restu pada acara pernikahan kami.`,
      ``,
      `*Berikut link undangan kami*, untuk info lengkap jadwal & lokasi acara bisa kunjungi :`,
      ``,
      `[LINK_UNDANGAN_OTOMATIS]`,
      ``,
      `*Harap dibuka dengan chrome*`,
      ``,
      `Ditunggu kehadiran dan doa terbaik dari teman-teman semua ya!`,
      ``,
      `*Mohon maaf perihal undangan hanya di bagikan melalui pesan ini.*`,
      ``,
      `Terima kasih banyak atas perhatiannya.`,
      ``,
      `_Wassalamualaikum Warahmatullahi Wabarakatuh_`,
      ``,
      `Salam Hormat`,
      `Akram & Anni`,
    ].join('\n'),
  },

  weddingMedia: {
    introVideoUrl: '',
    galleryVideoUrl: '',
  },
};

/**
 * Safely merges a partial Firestore settings document onto the default WEDDING_DATA,
 * preserving every required key and array shape so the UI never breaks.
 */
const DELETED_LEGACY_ASSET_PATTERN =
  /^\/assets\/(galeri-[1-6]|foto-cover|foto-wanita|foto-pria|countdown-photo|live-photo)\.(jpg|png|webp)(\?.*)?$/i;

function resolvePhotoUrl(val: unknown, fallback: string): string {
  if (typeof val !== 'string' || val.trim().length === 0) return fallback;
  const trimmed = val.trim();
  if (DELETED_LEGACY_ASSET_PATTERN.test(trimmed)) return fallback;
  return trimmed;
}

export function mergeWeddingData(partial?: Record<string, unknown> | null): WeddingData {
  if (!partial || typeof partial !== 'object') {
    return WEDDING_DATA;
  }

  const pickStr = (val: unknown, fallback: string) =>
    typeof val === 'string' && val.trim().length > 0 ? val : fallback;

  const pickAllowEmpty = (val: unknown, fallback: string) =>
    typeof val === 'string' ? val : fallback;

  const rawQuote = (partial.quote as Record<string, unknown> | undefined) || {};
  const rawBrideGroomSec =
    (partial.brideGroomSection as Record<string, unknown> | undefined) || {};
  const rawSaveDateSec =
    (partial.saveTheDateSection as Record<string, unknown> | undefined) || {};
  const rawEventsSec =
    (partial.eventsSection as Record<string, unknown> | undefined) || {};
  const rawGallerySec =
    (partial.gallerySection as Record<string, unknown> | undefined) || {};
  const rawLoveStorySec =
    (partial.loveStorySection as Record<string, unknown> | undefined) || {};
  const rawGiftSec =
    (partial.giftSection as Record<string, unknown> | undefined) || {};
  const rawWishesSec =
    (partial.wishesSection as Record<string, unknown> | undefined) || {};
  const rawClosingPrayer =
    (partial.closingPrayer as Record<string, unknown> | undefined) || {};
  const rawClosing = (partial.closing as Record<string, unknown> | undefined) || {};
  const rawGroom = (partial.groom as Record<string, unknown> | undefined) || {};
  const rawBride = (partial.bride as Record<string, unknown> | undefined) || {};
  const rawCalendar = (partial.calendarEvent as Record<string, unknown> | undefined) || {};
  const rawLive = (partial.liveStreaming as Record<string, unknown> | undefined) || {};
  const rawVideo = (partial.preweddingVideo as Record<string, unknown> | undefined) || {};
  const rawPhys = (partial.physicalGiftAddress as Record<string, unknown> | undefined) || {};
  const rawWa = (partial.waTemplates as Record<string, unknown> | undefined) || {};
  const rawThemeCfg = (partial.themeConfig as Partial<LuxuryThemeConfig> | undefined) || null;

  const mergePerson = (raw: Record<string, unknown>, def: WeddingPerson): WeddingPerson => ({
    calligraphyName: pickStr(raw.calligraphyName, def.calligraphyName),
    fullName: pickStr(raw.fullName, def.fullName),
    roleLabel: pickStr(raw.roleLabel, def.roleLabel),
    parents: pickStr(raw.parents, def.parents),
    father: pickStr(raw.father, def.father),
    mother: pickStr(raw.mother, def.mother),
    origin: pickAllowEmpty(raw.origin, def.origin),
    instagramHandle: pickAllowEmpty(raw.instagramHandle, def.instagramHandle),
    instagramUrl: pickStr(raw.instagramUrl, def.instagramUrl),
    photo: resolvePhotoUrl(raw.photo, def.photo),
  });

  const upgradeLegacyDate = (val: unknown, fallback: string): string => {
    if (typeof val !== 'string' || val.trim().length === 0) return fallback;
    const t = val.trim();
    if (t === '2027-09-12T09:00:00+08:00') return '2027-04-19T09:00:00+08:00';
    if (t === 'Minggu, 12 September 2027') return 'Senin, 19 April 2027';
    if (t === '12 · 09 · 2027' || t === '12 . 09 . 2027') return '19 . 04 . 2027';
    if (t === '12 September 2027') return '19 April 2027';
    if (t === '11 September 2027') return '18 April 2027';
    if (t === '20270912T010000Z') return '20270419T010000Z';
    if (t === '20270912T080000Z') return '20270419T080000Z';
    return val;
  };

  const events: WeddingEventItem[] = Array.isArray(partial.events)
    ? partial.events.map((item, idx) => {
        const obj = (item || {}) as Record<string, unknown>;
        const def = WEDDING_DATA.events[idx] || WEDDING_DATA.events[0];
        const rawDate = typeof obj.date === 'string' ? obj.date : def.date;
        const normalizedDate = upgradeLegacyDate(rawDate, def.date);
        const normalizedDay =
          rawDate === '12 September 2027'
            ? 'Senin'
            : rawDate === '11 September 2027'
              ? 'Minggu'
              : typeof obj.day === 'string'
                ? obj.day
                : def.day;
        return {
          id: pickStr(obj.id, `event-${idx + 1}`),
          number: pickStr(obj.number, String(idx + 1).padStart(2, '0')),
          title: pickStr(obj.title, def.title),
          subtitle: typeof obj.subtitle === 'string' ? obj.subtitle : def.subtitle,
          day: normalizedDay,
          date: normalizedDate,
          time: typeof obj.time === 'string' ? obj.time : def.time,
          venue: typeof obj.venue === 'string' ? obj.venue : def.venue,
          plusCode: typeof obj.plusCode === 'string' ? obj.plusCode : def.plusCode,
          address: typeof obj.address === 'string' ? obj.address : def.address,
          mapsUrl: pickStr(obj.mapsUrl, def.mapsUrl),
          buttonLabel: pickStr(obj.buttonLabel, def.buttonLabel || 'Google Maps'),
          visible: typeof obj.visible === 'boolean' ? obj.visible : true,
        };
      })
    : WEDDING_DATA.events;

  const gallery: GalleryPhotoItem[] =
    Array.isArray(partial.gallery) && partial.gallery.length > 0
      ? partial.gallery.map((item, idx) => {
          const obj = (item || {}) as Record<string, unknown>;
          const def = WEDDING_DATA.gallery[idx] || WEDDING_DATA.gallery[0];
          const aspect =
            obj.aspect === 'tall' ||
            obj.aspect === 'portrait' ||
            obj.aspect === 'wide' ||
            obj.aspect === 'square'
              ? obj.aspect
              : def.aspect;
          return {
            id: pickStr(obj.id, `g-${idx + 1}`),
            src: resolvePhotoUrl(obj.src, def.src),
            alt: pickStr(obj.alt, def.alt),
            caption: pickAllowEmpty(obj.caption, def.caption),
            aspect,
          };
        })
      : WEDDING_DATA.gallery;

  const loveStory: LoveStoryItem[] = Array.isArray(partial.loveStory)
    ? partial.loveStory.map((item, idx) => {
        const obj = (item || {}) as Record<string, unknown>;
        const def = WEDDING_DATA.loveStory[idx] || WEDDING_DATA.loveStory[0];
        return {
          id: pickStr(obj.id, `story-${idx + 1}`),
          chapter: pickStr(obj.chapter, String(idx + 1).padStart(2, '0')),
          year:
            typeof obj.year === 'string'
              ? upgradeLegacyDate(obj.year, def.year)
              : def.year,
          title: typeof obj.title === 'string' ? obj.title : def.title,
          photo: resolvePhotoUrl(obj.photo, def.photo),
          videoUrl:
            typeof obj.videoUrl === 'string'
              ? obj.videoUrl.trim()
              : def.videoUrl || '',
          body: typeof obj.body === 'string' ? obj.body : def.body,
        };
      })
    : WEDDING_DATA.loveStory;

  const gifts: GiftAccountItem[] = Array.isArray(partial.gifts)
    ? partial.gifts.map((item, idx) => {
        const obj = (item || {}) as Record<string, unknown>;
        const def = WEDDING_DATA.gifts[idx] || WEDDING_DATA.gifts[0];
        const accNum =
          typeof obj.accountNumber === 'string' ? obj.accountNumber : def.accountNumber;
        return {
          id: pickStr(obj.id, `gift-${idx + 1}`),
          bankName: typeof obj.bankName === 'string' ? obj.bankName : def.bankName,
          accountNumber: accNum,
          accountDisplay:
            typeof obj.accountDisplay === 'string' && obj.accountDisplay.trim()
              ? obj.accountDisplay
              : accNum.replace(/\s+/g, '').replace(/(.{4})/g, '$1 ').trim(),
          accountHolder:
            typeof obj.accountHolder === 'string' ? obj.accountHolder : def.accountHolder,
          branch: typeof obj.branch === 'string' ? obj.branch : def.branch,
        };
      })
    : WEDDING_DATA.gifts;

  const coverPhoto = resolvePhotoUrl(
    partial.coverPhotoUrl ?? partial.coverPhoto,
    WEDDING_DATA.coverPhoto
  );
  const featurePhoto = resolvePhotoUrl(partial.featurePhoto, coverPhoto);
  const closingPhoto = resolvePhotoUrl(partial.closingPhoto, coverPhoto);
  const sectionBgPhoto = resolvePhotoUrl(
    partial.sectionBgPhoto,
    WEDDING_DATA.sectionBgPhoto
  );
  const sectionBgMode: SectionBgMode =
    partial.sectionBgMode === 'gradient' ? 'gradient' : 'photo';

  const legacyThemeStr =
    typeof partial.luxuryTheme === 'string' ? partial.luxuryTheme : null;
  const themeConfig = normalizeThemeConfig(rawThemeCfg, legacyThemeStr);
  const coupleShort = pickStr(partial.coupleShort, WEDDING_DATA.coupleShort);

  return {
    luxuryTheme: themeConfig.presetId,
    themeConfig,

    coverSubtitle: pickStr(partial.coverSubtitle, WEDDING_DATA.coverSubtitle),
    coverTopLabel: pickStr(partial.coverTopLabel, WEDDING_DATA.coverTopLabel),
    coupleShort,
    monogram: pickStr(partial.monogram, WEDDING_DATA.monogram),
    coverGreetingPrefix: pickStr(
      partial.coverGreetingPrefix,
      WEDDING_DATA.coverGreetingPrefix
    ),
    coverOpenButtonText: pickStr(
      partial.coverOpenButtonText,
      WEDDING_DATA.coverOpenButtonText
    ),
    coverDisclaimer: pickAllowEmpty(
      partial.coverDisclaimer,
      WEDDING_DATA.coverDisclaimer
    ),
    heroSkipButtonText: pickStr(
      partial.heroSkipButtonText,
      WEDDING_DATA.heroSkipButtonText
    ),
    heroScrollCueText: pickStr(
      partial.heroScrollCueText,
      WEDDING_DATA.heroScrollCueText
    ),

    coverPhoto,
    coverPhotoUrl: coverPhoto,
    featurePhoto,
    closingPhoto,
    sectionBgPhoto,
    sectionBgMode,
    musicLabel:
      typeof partial.musicLabel === 'string' &&
      partial.musicLabel.trim().length > 0 &&
      partial.musicLabel.trim() !== '♪ Alosi Ripolo Dua'
        ? partial.musicLabel
        : WEDDING_DATA.musicLabel,
    weddingDateISO: upgradeLegacyDate(
      partial.weddingDateISO,
      WEDDING_DATA.weddingDateISO
    ),
    weddingDateDisplay: upgradeLegacyDate(
      partial.weddingDateDisplay,
      WEDDING_DATA.weddingDateDisplay
    ),
    weddingDateShort: upgradeLegacyDate(
      partial.weddingDateShort,
      WEDDING_DATA.weddingDateShort
    ),
    locationCity: pickStr(partial.locationCity, WEDDING_DATA.locationCity),
    whatsappNumber: pickStr(partial.whatsappNumber, WEDDING_DATA.whatsappNumber),

    quote: {
      title: pickAllowEmpty(rawQuote.title, WEDDING_DATA.quote.title),
      arabicIntro: pickAllowEmpty(
        rawQuote.arabicIntro,
        WEDDING_DATA.quote.arabicIntro
      ),
      verse: pickStr(rawQuote.verse, WEDDING_DATA.quote.verse),
      source: pickStr(rawQuote.source, WEDDING_DATA.quote.source),
      bugisWisdom: pickAllowEmpty(
        rawQuote.bugisWisdom,
        WEDDING_DATA.quote.bugisWisdom
      ),
    },

    brideGroomSection: {
      heading: pickStr(
        rawBrideGroomSec.heading,
        WEDDING_DATA.brideGroomSection.heading
      ),
      greeting: pickStr(
        rawBrideGroomSec.greeting,
        WEDDING_DATA.brideGroomSection.greeting
      ),
      introText: pickStr(
        rawBrideGroomSec.introText,
        WEDDING_DATA.brideGroomSection.introText
      ),
      instagramButtonLabel: pickStr(
        rawBrideGroomSec.instagramButtonLabel,
        WEDDING_DATA.brideGroomSection.instagramButtonLabel
      ),
    },

    saveTheDateSection: {
      heading: pickStr(
        rawSaveDateSec.heading,
        WEDDING_DATA.saveTheDateSection.heading
      ),
      buttonLabel: pickStr(
        rawSaveDateSec.buttonLabel,
        WEDDING_DATA.saveTheDateSection.buttonLabel
      ),
      googleCalendarLabel: pickStr(
        rawSaveDateSec.googleCalendarLabel,
        WEDDING_DATA.saveTheDateSection.googleCalendarLabel
      ),
      passedMessage: pickStr(
        rawSaveDateSec.passedMessage,
        WEDDING_DATA.saveTheDateSection.passedMessage
      ),
      wisdomNote: pickAllowEmpty(
        rawSaveDateSec.wisdomNote,
        WEDDING_DATA.saveTheDateSection.wisdomNote
      ),
    },

    eventsSection: {
      heading: pickStr(rawEventsSec.heading, WEDDING_DATA.eventsSection.heading),
    },

    gallerySection: {
      heading: pickStr(rawGallerySec.heading, WEDDING_DATA.gallerySection.heading),
      subtitle: pickAllowEmpty(
        rawGallerySec.subtitle,
        WEDDING_DATA.gallerySection.subtitle
      ),
    },

    loveStorySection: {
      heading: pickStr(
        rawLoveStorySec.heading,
        WEDDING_DATA.loveStorySection.heading
      ),
    },

    giftSection: {
      heading: pickStr(rawGiftSec.heading, WEDDING_DATA.giftSection.heading),
      introNote: pickStr(rawGiftSec.introNote, WEDDING_DATA.giftSection.introNote),
      physicalGiftHeading: pickStr(
        rawGiftSec.physicalGiftHeading,
        WEDDING_DATA.giftSection.physicalGiftHeading
      ),
      copyAccountLabel: pickStr(
        rawGiftSec.copyAccountLabel,
        WEDDING_DATA.giftSection.copyAccountLabel
      ),
      copyAddressLabel: pickStr(
        rawGiftSec.copyAddressLabel,
        WEDDING_DATA.giftSection.copyAddressLabel
      ),
    },

    wishesSection: {
      heading: pickStr(rawWishesSec.heading, WEDDING_DATA.wishesSection.heading),
      subtitle: pickStr(
        rawWishesSec.subtitle,
        WEDDING_DATA.wishesSection.subtitle
      ),
      submitButtonLabel: pickStr(
        rawWishesSec.submitButtonLabel,
        WEDDING_DATA.wishesSection.submitButtonLabel
      ),
    },

    closingPrayer: {
      title: pickStr(rawClosingPrayer.title, WEDDING_DATA.closingPrayer.title),
      arabic: pickStr(rawClosingPrayer.arabic, WEDDING_DATA.closingPrayer.arabic),
      translation: pickStr(
        rawClosingPrayer.translation,
        WEDDING_DATA.closingPrayer.translation
      ),
      source: pickStr(rawClosingPrayer.source, WEDDING_DATA.closingPrayer.source),
    },

    closing: {
      heading: pickStr(rawClosing.heading, WEDDING_DATA.closing.heading),
      title: pickStr(rawClosing.title, WEDDING_DATA.closing.title),
      paragraph: pickStr(rawClosing.paragraph, WEDDING_DATA.closing.paragraph),
      coupleNames: pickStr(rawClosing.coupleNames, coupleShort),
      familyName: pickStr(rawClosing.familyName, WEDDING_DATA.closing.familyName),
      footerMotto: pickAllowEmpty(
        rawClosing.footerMotto,
        WEDDING_DATA.closing.footerMotto
      ),
      footerText:
        typeof rawClosing.footerText === 'string' &&
        rawClosing.footerText.trim().length > 0 &&
        rawClosing.footerText.trim() !== 'Royal Bugis Digital Invitation' &&
        rawClosing.footerText.trim() !== 'official special Kewajiban The Gang'
          ? rawClosing.footerText
          : WEDDING_DATA.closing.footerText,
    },

    groom: mergePerson(rawGroom, WEDDING_DATA.groom),
    bride: mergePerson(rawBride, WEDDING_DATA.bride),

    calendarEvent: {
      title: pickStr(rawCalendar.title, WEDDING_DATA.calendarEvent.title),
      startUtc: upgradeLegacyDate(
        rawCalendar.startUtc,
        WEDDING_DATA.calendarEvent.startUtc
      ),
      endUtc: upgradeLegacyDate(
        rawCalendar.endUtc,
        WEDDING_DATA.calendarEvent.endUtc
      ),
      location: pickStr(rawCalendar.location, WEDDING_DATA.calendarEvent.location),
      details: pickStr(rawCalendar.details, WEDDING_DATA.calendarEvent.details),
    },

    venueName: pickStr(partial.venueName, WEDDING_DATA.venueName),
    venueAddressFull: pickStr(
      partial.venueAddressFull,
      WEDDING_DATA.venueAddressFull
    ),
    venuePlusCode: pickStr(partial.venuePlusCode, WEDDING_DATA.venuePlusCode),
    venueMapEmbedUrl: pickStr(
      partial.venueMapEmbedUrl,
      WEDDING_DATA.venueMapEmbedUrl
    ),
    venueMapsLink: pickStr(partial.venueMapsLink, WEDDING_DATA.venueMapsLink),

    events,

    liveStreaming: {
      visible: typeof rawLive.visible === 'boolean' ? rawLive.visible : true,
      title: pickStr(rawLive.title, WEDDING_DATA.liveStreaming.title),
      date: upgradeLegacyDate(rawLive.date, WEDDING_DATA.liveStreaming.date),
      time: pickStr(rawLive.time, WEDDING_DATA.liveStreaming.time),
      platform: pickStr(rawLive.platform, WEDDING_DATA.liveStreaming.platform),
      description: pickStr(
        rawLive.description,
        WEDDING_DATA.liveStreaming.description
      ),
      streamUrl: pickStr(rawLive.streamUrl, WEDDING_DATA.liveStreaming.streamUrl),
      buttonLabel: pickStr(
        rawLive.buttonLabel,
        WEDDING_DATA.liveStreaming.buttonLabel
      ),
    },

    preweddingVideo: {
      title: pickStr(rawVideo.title, WEDDING_DATA.preweddingVideo.title),
      subtitle: pickStr(rawVideo.subtitle, WEDDING_DATA.preweddingVideo.subtitle),
      youtubeUrl: pickStr(
        rawVideo.youtubeUrl,
        WEDDING_DATA.preweddingVideo.youtubeUrl
      ),
      youtubeEmbedUrl: pickStr(
        rawVideo.youtubeEmbedUrl,
        WEDDING_DATA.preweddingVideo.youtubeEmbedUrl
      ),
      posterImage: resolvePhotoUrl(rawVideo.posterImage, coverPhoto),
    },

    gallery,
    loveStory,
    gifts,

    physicalGiftAddress: {
      recipient: pickStr(
        rawPhys.recipient,
        WEDDING_DATA.physicalGiftAddress.recipient
      ),
      phone: pickAllowEmpty(rawPhys.phone, WEDDING_DATA.physicalGiftAddress.phone),
      address: pickStr(rawPhys.address, WEDDING_DATA.physicalGiftAddress.address),
    },

    waTemplates: {
      baseUrl:
        typeof rawWa.baseUrl === 'string'
          ? rawWa.baseUrl
          : WEDDING_DATA.waTemplates.baseUrl,
      personal: pickStr(rawWa.personal, WEDDING_DATA.waTemplates.personal),
      keluarga: pickStr(rawWa.keluarga, WEDDING_DATA.waTemplates.keluarga),
      alumni: pickStr(rawWa.alumni, WEDDING_DATA.waTemplates.alumni),
    },

    weddingMedia: {
      coverPhoto,
      groomPhoto: mergePerson(rawGroom, WEDDING_DATA.groom).photo,
      bridePhoto: mergePerson(rawBride, WEDDING_DATA.bride).photo,
      featurePhoto,
      closingPhoto,
      sectionBgPhoto,
      sectionBgMode,
      galleryPhotos: gallery.map((g) => g.src),
      storyPhotos: loveStory.map((s) => s.photo),
      storyVideos: loveStory.map((s) => s.videoUrl || ''),
      introVideoUrl:
        typeof (partial.weddingMedia as Record<string, unknown> | undefined)
          ?.introVideoUrl === 'string'
          ? String(
              (partial.weddingMedia as Record<string, unknown>).introVideoUrl
            ).trim()
          : typeof partial.introVideoUrl === 'string'
            ? partial.introVideoUrl.trim()
            : '',
      galleryVideoUrl:
        typeof (partial.weddingMedia as Record<string, unknown> | undefined)
          ?.galleryVideoUrl === 'string'
          ? String(
              (partial.weddingMedia as Record<string, unknown>).galleryVideoUrl
            ).trim()
          : typeof partial.galleryVideoUrl === 'string'
            ? partial.galleryVideoUrl.trim()
            : '',
    },
  };
}

/**
 * Overlays uploaded photos stored in `pengaturan_undangan/akram_anni_media` onto WeddingData.
 */
export function applyMediaDocToWeddingData(
  base: WeddingData,
  mediaPartial?: Record<string, unknown> | null
): WeddingData {
  if (!mediaPartial || typeof mediaPartial !== 'object') {
    return base;
  }

  const rawMediaNested =
    (mediaPartial.weddingMedia as Record<string, unknown> | undefined) || {};

  const coverPhoto = resolvePhotoUrl(
    mediaPartial.coverPhotoUrl ??
      mediaPartial.coverPhoto ??
      rawMediaNested.coverPhoto,
    base.coverPhoto
  );
  const groomPhoto = resolvePhotoUrl(
    mediaPartial.groomPhoto ?? rawMediaNested.groomPhoto,
    base.groom.photo
  );
  const bridePhoto = resolvePhotoUrl(
    mediaPartial.bridePhoto ?? rawMediaNested.bridePhoto,
    base.bride.photo
  );
  const featurePhoto = resolvePhotoUrl(
    mediaPartial.featurePhoto ?? rawMediaNested.featurePhoto,
    base.featurePhoto || coverPhoto
  );
  const closingPhoto = resolvePhotoUrl(
    mediaPartial.closingPhoto ?? rawMediaNested.closingPhoto,
    base.closingPhoto || coverPhoto
  );
  const sectionBgPhoto = resolvePhotoUrl(
    mediaPartial.sectionBgPhoto ?? rawMediaNested.sectionBgPhoto,
    base.sectionBgPhoto || PUBLIC_MEDIA_ASSETS.bgSaoraja.primary
  );
  const rawBgMode = mediaPartial.sectionBgMode ?? rawMediaNested.sectionBgMode;
  const sectionBgMode: SectionBgMode =
    rawBgMode === 'gradient'
      ? 'gradient'
      : rawBgMode === 'photo'
        ? 'photo'
        : base.sectionBgMode || 'photo';

  const posterImage = resolvePhotoUrl(mediaPartial.posterImage, coverPhoto);

  const rawGalleryPhotos = Array.isArray(mediaPartial.galleryPhotos)
    ? mediaPartial.galleryPhotos
    : Array.isArray(rawMediaNested.galleryPhotos)
      ? rawMediaNested.galleryPhotos
      : null;

  const gallery = rawGalleryPhotos
    ? rawGalleryPhotos.map((srcCandidate, idx) => {
        const existing = base.gallery[idx] || WEDDING_DATA.gallery[idx];
        const fallback = existing?.src || WEDDING_DATA.coverPhoto;
        return {
          id: existing?.id || `gallery-${idx + 1}`,
          src: resolvePhotoUrl(srcCandidate, fallback),
          alt: existing?.alt || `Potret Galeri ${idx + 1} ${base.coupleShort}`,
          caption: existing?.caption || `Momen Bahagia ${idx + 1}`,
          aspect: existing?.aspect || 'portrait',
        };
      })
    : base.gallery;

  const rawStoryPhotos = Array.isArray(mediaPartial.loveStoryPhotos)
    ? mediaPartial.loveStoryPhotos
    : Array.isArray(rawMediaNested.storyPhotos)
      ? rawMediaNested.storyPhotos
      : [];

  const rawStoryVideos = Array.isArray(mediaPartial.loveStoryVideos)
    ? mediaPartial.loveStoryVideos
    : Array.isArray(rawMediaNested.storyVideos)
      ? rawMediaNested.storyVideos
      : [];

  const loveStory = base.loveStory.map((item, idx) => ({
    ...item,
    photo: resolvePhotoUrl(rawStoryPhotos[idx], item.photo),
    videoUrl:
      typeof rawStoryVideos[idx] === 'string'
        ? rawStoryVideos[idx].trim()
        : item.videoUrl || '',
  }));

  const introVideoUrl =
    typeof mediaPartial.introVideoUrl === 'string'
      ? mediaPartial.introVideoUrl.trim()
      : typeof rawMediaNested.introVideoUrl === 'string'
        ? rawMediaNested.introVideoUrl.trim()
        : base.weddingMedia?.introVideoUrl || '';

  const galleryVideoUrl =
    typeof mediaPartial.galleryVideoUrl === 'string'
      ? mediaPartial.galleryVideoUrl.trim()
      : typeof rawMediaNested.galleryVideoUrl === 'string'
        ? rawMediaNested.galleryVideoUrl.trim()
        : base.weddingMedia?.galleryVideoUrl || '';

  return {
    ...base,
    coverPhoto,
    coverPhotoUrl: coverPhoto,
    featurePhoto,
    closingPhoto,
    sectionBgPhoto,
    sectionBgMode,
    groom: {
      ...base.groom,
      photo: groomPhoto,
    },
    bride: {
      ...base.bride,
      photo: bridePhoto,
    },
    preweddingVideo: {
      ...base.preweddingVideo,
      posterImage,
    },
    gallery,
    loveStory,
    weddingMedia: {
      coverPhoto,
      groomPhoto,
      bridePhoto,
      featurePhoto,
      closingPhoto,
      sectionBgPhoto,
      sectionBgMode,
      galleryPhotos: gallery.map((g) => g.src),
      storyPhotos: loveStory.map((s) => s.photo),
      storyVideos: loveStory.map((s) => s.videoUrl || ''),
      introVideoUrl,
      galleryVideoUrl,
    },
  };
}

/**
 * Resolves the background CSS properties for sections using unified CSS theme custom properties.
 * When a non-maroon theme preset or custom gradient is active (and no custom photo was uploaded),
 * automatically switches to pure CSS luxury gradients so ZERO leftover maroon pixels ever appear.
 */
export function resolveSectionBackgroundStyle(
  config: WeddingData,
  variant: 'saoraja' | 'tenun' | 'light-saoraja' = 'saoraja'
): { backgroundColor: string; backgroundImage: string; isThemeGradient: boolean } {
  const bgMode = config.sectionBgMode || 'photo';
  const customBg = config.sectionBgPhoto?.trim();
  const isCustomUploadedBg =
    Boolean(customBg) &&
    customBg !== PUBLIC_MEDIA_ASSETS.bgSaoraja.primary &&
    customBg !== PUBLIC_MEDIA_ASSETS.bgSaoraja.fallback;

  const isRoyalMaroonTheme =
    (config.themeConfig?.presetId || config.luxuryTheme || 'royal-maroon') ===
    'royal-maroon';

  const usePureThemeGradient =
    bgMode === 'gradient' || (!isRoyalMaroonTheme && !isCustomUploadedBg);

  if (usePureThemeGradient) {
    if (variant === 'light-saoraja') {
      return {
        backgroundColor: 'var(--theme-surface-card)',
        backgroundImage:
          'linear-gradient(180deg, var(--theme-surface-card) 0%, rgba(var(--theme-accent-2-rgb), 0.14) 50%, var(--theme-surface-card) 100%)',
        isThemeGradient: true,
      };
    }
    return {
      backgroundColor: 'var(--theme-bg-mid)',
      backgroundImage:
        'repeating-linear-gradient(45deg, rgba(var(--theme-accent-1-rgb), 0.055) 0px, rgba(var(--theme-accent-1-rgb), 0.055) 1px, transparent 1px, transparent 16px), repeating-linear-gradient(-45deg, rgba(var(--theme-accent-1-rgb), 0.055) 0px, rgba(var(--theme-accent-1-rgb), 0.055) 1px, transparent 1px, transparent 16px), var(--theme-bg-gradient)',
      isThemeGradient: true,
    };
  }

  if (isCustomUploadedBg && customBg) {
    return {
      backgroundColor:
        variant === 'light-saoraja'
          ? 'var(--theme-surface-card)'
          : 'var(--theme-bg-mid)',
      backgroundImage: `url("${customBg}")`,
      isThemeGradient: false,
    };
  }

  if (variant === 'tenun') {
    return {
      backgroundColor: 'var(--theme-bg-mid)',
      backgroundImage: buildCssBgFallback(PUBLIC_MEDIA_ASSETS.bgTenun),
      isThemeGradient: false,
    };
  }

  return {
    backgroundColor:
      variant === 'light-saoraja'
        ? 'var(--theme-surface-card)'
        : 'var(--theme-bg-mid)',
    backgroundImage: buildCssBgFallback(PUBLIC_MEDIA_ASSETS.bgSaoraja),
    isThemeGradient: false,
  };
}

/**
 * Splits WeddingData into two clean Firestore documents:
 * 1) `textDoc` (`pengaturan_undangan/akram_anni`): Pure text, theme & configuration (zero base64 images)
 * 2) `mediaDoc` (`pengaturan_undangan/akram_anni_media`): Dedicated photo URLs & media settings
 */
export function splitWeddingDataForFirestore(data: WeddingData): {
  textDoc: Record<string, unknown>;
  mediaDoc: WeddingMediaPayload;
} {
  const stripBase64 = (src: string, fallback: string) =>
    src && src.startsWith('data:image/') ? fallback : src || fallback;

  const cleanIntroUrl = data.weddingMedia?.introVideoUrl?.trim() || '';
  const cleanGalleryVideoUrl = data.weddingMedia?.galleryVideoUrl?.trim() || '';
  const safeFeaturePhoto = data.featurePhoto || data.coverPhoto;
  const safeClosingPhoto = data.closingPhoto || data.coverPhoto;
  const safeSectionBgPhoto =
    data.sectionBgPhoto || PUBLIC_MEDIA_ASSETS.bgSaoraja.primary;
  const safeSectionBgMode: SectionBgMode =
    data.sectionBgMode === 'gradient' ? 'gradient' : 'photo';

  const mediaDoc: WeddingMediaPayload = {
    coverPhoto: data.coverPhoto,
    groomPhoto: data.groom.photo,
    bridePhoto: data.bride.photo,
    featurePhoto: safeFeaturePhoto,
    closingPhoto: safeClosingPhoto,
    sectionBgPhoto: safeSectionBgPhoto,
    sectionBgMode: safeSectionBgMode,
    posterImage: data.preweddingVideo.posterImage || data.coverPhoto,
    introVideoUrl: cleanIntroUrl,
    galleryVideoUrl: cleanGalleryVideoUrl,
    galleryPhotos: data.gallery.map((g) => g.src),
    loveStoryPhotos: data.loveStory.map((s) => s.photo),
    loveStoryVideos: data.loveStory.map((s) => s.videoUrl?.trim() || ''),
  };

  const lightweightTextData: WeddingData = {
    ...data,
    coverPhoto: stripBase64(data.coverPhoto, WEDDING_DATA.coverPhoto),
    coverPhotoUrl: stripBase64(
      data.coverPhotoUrl || data.coverPhoto,
      WEDDING_DATA.coverPhoto
    ),
    featurePhoto: stripBase64(safeFeaturePhoto, WEDDING_DATA.coverPhoto),
    closingPhoto: stripBase64(safeClosingPhoto, WEDDING_DATA.coverPhoto),
    sectionBgPhoto: stripBase64(
      safeSectionBgPhoto,
      PUBLIC_MEDIA_ASSETS.bgSaoraja.primary
    ),
    sectionBgMode: safeSectionBgMode,
    groom: {
      ...data.groom,
      photo: stripBase64(data.groom.photo, WEDDING_DATA.groom.photo),
    },
    bride: {
      ...data.bride,
      photo: stripBase64(data.bride.photo, WEDDING_DATA.bride.photo),
    },
    preweddingVideo: {
      ...data.preweddingVideo,
      posterImage: stripBase64(
        data.preweddingVideo.posterImage,
        WEDDING_DATA.coverPhoto
      ),
    },
    gallery: data.gallery.map((g, idx) => ({
      ...g,
      src: stripBase64(
        g.src,
        WEDDING_DATA.gallery[idx]?.src || WEDDING_DATA.coverPhoto
      ),
    })),
    loveStory: data.loveStory.map((s, idx) => ({
      ...s,
      photo: stripBase64(
        s.photo,
        WEDDING_DATA.loveStory[idx]?.photo || WEDDING_DATA.coverPhoto
      ),
      videoUrl: s.videoUrl?.trim() || '',
    })),
  };

  return {
    textDoc: lightweightTextData as unknown as Record<string, unknown>,
    mediaDoc,
  };
}
