/**
 * Membunyikan awal lagu seketika saat tombol diketuk.
 *
 * Elemen <audio> butuh waktu untuk siap (di HP lemah bisa belasan detik), sedangkan potongan
 * awal lagu di sini sudah diurai penuh di memori. Lagu penuh ikut berjalan dalam keadaan bisu,
 * disamakan posisinya, lalu mengambil alih dengan peralihan halus.
 */
const TICK_MS = 100;
const FADE_SEC = 0.25;
const MIN_INTRO_SEC = 2;
const ALIGNED_SEC = 0.025;
const MAX_SEEKS = 4;
const CONTEXT_START_LIMIT_MS = 3000;

export interface IntroHandle {
  /** Selesai begitu suara benar-benar keluar (atau dialihkan ke lagu penuh). */
  audible: Promise<void>;
  pause: () => void;
  resume: () => void;
  /** Hentikan potongan awal; elemen <audio> langsung memegang suara. */
  release: () => void;
}

let preparedContext: AudioContext | null = null;

/**
 * Membangun mesin suara bisa makan satu-dua detik di perangkat lemah, jadi dikerjakan sebelum
 * tombol diketuk. Sebelum ada ketukan, browser menahannya dalam keadaan diam.
 */
export function prepareIntroContext() {
  if (preparedContext || typeof AudioContext === 'undefined') return;
  preparedContext = new AudioContext({ latencyHint: 'playback' });
}

export function playIntro(
  song: HTMLAudioElement,
  introReady: Promise<AudioBuffer>,
  offsetSec: number
): IntroHandle | null {
  if (typeof AudioContext === 'undefined') return null;

  // iPhone: tetap berbunyi walau tombol senyap aktif, sama seperti elemen <audio>
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';

  prepareIntroContext();
  const ctx = preparedContext!;
  preparedContext = null;
  const volume = song.volume;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  gain.connect(ctx.destination);

  let markAudible = () => {};
  const audible = new Promise<void>((resolve) => {
    markAudible = resolve;
  });
  let timer = 0;
  let isReleased = false;
  let isPaused = false;

  // Tamu mengetuk sebelum potongan awal siap, tetapi lagu penuh sudah berjalan: langsung dibunyikan
  const songTimeAtTap = song.currentTime;
  const preferRunningSong = () => {
    if (song.currentTime > songTimeAtTap) release();
  };

  const release = () => {
    if (isReleased) return;
    isReleased = true;
    song.removeEventListener('timeupdate', preferRunningSong);
    window.clearInterval(timer);
    song.playbackRate = 1;
    song.volume = volume;
    song.muted = false;
    void ctx.close().catch(() => {});
    markAudible();
  };

  const handOver = () => {
    window.clearInterval(timer);
    song.playbackRate = 1;
    song.volume = 0;
    // iPhone mengabaikan pengaturan volume, jadi peralihannya dipersingkat
    const fadeSec = song.volume === 0 ? FADE_SEC : 0.03;
    song.muted = false;
    const from = ctx.currentTime;
    gain.gain.setValueAtTime(volume, from);
    gain.gain.linearRampToValueAtTime(0, from + fadeSec);
    timer = window.setInterval(() => {
      if (isPaused) return;
      const progress = Math.min(1, (ctx.currentTime - from) / fadeSec);
      song.volume = volume * progress;
      if (progress === 1) release();
    }, 16);
  };

  const begin = (intro: AudioBuffer) => {
    if (isReleased) return;
    song.removeEventListener('timeupdate', preferRunningSong);
    const source = ctx.createBufferSource();
    source.buffer = intro;
    source.connect(gain);
    source.start(0, offsetSec);

    const startedAt = ctx.currentTime;
    const requestedAt = performance.now();
    let lastSongTime = song.currentTime;
    let seekLead = 0.3;
    let seeks = 0;

    timer = window.setInterval(() => {
      if (isPaused) return;
      const elapsed = ctx.currentTime - startedAt;
      if (elapsed > 0.02) {
        markAudible();
      }

      const songTime = song.currentTime;
      const isSongRunning = !song.seeking && songTime > lastSongTime;
      lastSongTime = songTime;
      if (!isSongRunning) return;

      if (elapsed <= 0.02) {
        // Keluaran suara belum bangun, padahal lagu penuh sudah berjalan: pakai lagu penuh
        if (performance.now() - requestedAt > CONTEXT_START_LIMIT_MS) release();
        return;
      }

      const introTime = offsetSec + elapsed - (ctx.outputLatency || 0);
      const drift = songTime - introTime;
      const isIntroEnding = intro.duration - introTime < FADE_SEC * 2;

      if (isIntroEnding || (elapsed > MIN_INTRO_SEC && Math.abs(drift) < ALIGNED_SEC)) {
        handOver();
      } else if (Math.abs(drift) > 0.4 && seeks < MAX_SEEKS) {
        if (seeks > 0) seekLead = Math.max(0, seekLead - drift);
        seeks += 1;
        song.playbackRate = 1;
        song.currentTime = introTime + seekLead;
        lastSongTime = song.currentTime;
      } else {
        // Selisih kecil dikejar pelan selagi lagu penuh masih bisu
        song.playbackRate = Math.min(1.12, Math.max(0.88, 1 - drift));
      }
    }, TICK_MS);
  };

  // Keduanya harus dipanggil langsung di dalam ketukan agar lolos kebijakan autoplay
  song.muted = true;
  song.addEventListener('timeupdate', preferRunningSong);
  song.play().catch(() => {});
  void ctx.resume().catch(() => {});
  introReady.then(begin).catch(release);

  return {
    audible,
    pause: () => {
      isPaused = true;
      void ctx.suspend().catch(() => {});
    },
    resume: () => {
      isPaused = false;
      void ctx.resume().catch(() => {});
    },
    release,
  };
}
