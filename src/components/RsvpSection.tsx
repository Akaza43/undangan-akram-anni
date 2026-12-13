import { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore/lite';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import { useWeddingSettings } from '../context/WeddingDataContext';
import { db } from '../lib/firebase';
import { PinnedBackdrop } from './PinnedBackdrop';
import { SmartImage } from './SmartImage';

export function RsvpSection() {
  const settings = useWeddingSettings();
  const [name, setName] = useState('');
  const [attendance, setAttendance] = useState<'Hadir' | 'Tidak Hadir'>('Hadir');
  const [guestCount, setGuestCount] = useState('2 Orang');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [readyWaUrl, setReadyWaUrl] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Mohon isi nama Anda terlebih dahulu.');
      setReadyWaUrl(null);
      return;
    }
    setErrorMsg('');
    setSavedNotice('');
    setIsSaving(true);

    try {
      await Promise.race([
        addDoc(collection(db, 'rsvp_submissions'), {
          name: name.trim(),
          attendance,
          guestCount: attendance === 'Hadir' ? guestCount : '0 Orang',
          createdAt: serverTimestamp(),
          createdAtIso: new Date().toISOString(),
        }),
        new Promise((_, reject) =>
          window.setTimeout(() => reject(new Error('timeout')), 6000)
        ),
      ]);
      setSavedNotice('Kehadiran Anda berhasil disimpan.');
    } catch {
      setSavedNotice('Membuka WhatsApp konfirmasi...');
    } finally {
      setIsSaving(false);
    }

    const lines = [
      `Assalamu'alaikum Wr. Wb.`,
      `Konfirmasi Kehadiran (RSVP) Pernikahan ${settings.coupleShort}:`,
      ``,
      `• Nama: ${name.trim()}`,
      `• Kehadiran: ${attendance}`,
      attendance === 'Hadir' ? `• Jumlah Tamu: ${guestCount}` : null,
      ``,
      `Terima kasih atas undangannya.`,
    ]
      .filter((l): l is string => l !== null)
      .join('\n');

    const waUrl = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
      lines
    )}`;
    setReadyWaUrl(waUrl);

    const anchor = document.createElement('a');
    anchor.href = waUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  return (
    <section
      id="rsvp"
      aria-label="RSVP"
      className="relative z-10 w-full max-w-none min-w-0 min-h-[86svh] bg-[#0d0d0d] pinned-window flex flex-col justify-center px-6 py-16"
    >
      {/* Latar terkunci ke layar, dipotong rapi oleh batas seksi */}
      <PinnedBackdrop>
        <SmartImage
          src={settings.media.rsvpPhoto}
          alt=""
          ariaHidden
          fitMode={settings.mediaFit?.rsvpPhoto ?? 'auto'}
          fallbackAspect={0.5625}
          objectPosition="object-center"
          loading="lazy"
          wrapperClassName="w-full h-full relative overflow-hidden"
          imgClassName="grayscale contrast-125 brightness-75"
          ambientClassName="grayscale contrast-125"
        />
        <div className="absolute inset-0 z-20 bg-[radial-gradient(circle_at_center,transparent_35%,rgba(0,0,0,0.88)_85%)]" />
      </PinnedBackdrop>

      <div className="relative z-10 w-full max-w-none md:max-w-[390px] mx-auto text-center">
        <h2 className="font-display text-[36px] sm:text-[40px] font-semibold tracking-[0.22em] text-white uppercase [text-shadow:0_2px_20px_rgba(0,0,0,0.55)]">
          RSVP
        </h2>
        <p className="font-serif-body text-[14.5px] leading-[1.65] text-white/95 mt-2.5 [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]">
          {settings.texts.rsvpSubtitle}
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4 text-left" noValidate>
          <div>
            <label
              htmlFor="rsvp-name"
              className="block font-serif-body text-[14px] font-medium text-white mb-1.5 [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]"
            >
              Nama <span className="text-[var(--theme-accent-bright)]">*</span>
            </label>
            <input
              id="rsvp-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masukkan nama Anda"
              required
              className="w-full min-h-[44px] rounded-sm bg-white text-neutral-800 placeholder:text-neutral-400 px-3.5 py-2 text-[14px] shadow-md focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="rsvp-attendance"
              className="block font-serif-body text-[14px] font-medium text-white mb-1.5 [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]"
            >
              Konfirmasi Kehadiran <span className="text-[var(--theme-accent-bright)]">*</span>
            </label>
            <select
              id="rsvp-attendance"
              value={attendance}
              onChange={(e) =>
                setAttendance(e.target.value as 'Hadir' | 'Tidak Hadir')
              }
              className="w-full min-h-[44px] rounded-sm bg-white text-neutral-800 px-3.5 py-2 text-[14px] shadow-md focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)]"
            >
              <option value="Hadir">Hadir</option>
              <option value="Tidak Hadir">Tidak Hadir</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="rsvp-guests"
              className="block font-serif-body text-[14px] font-medium text-white mb-1.5 [text-shadow:0_1px_4px_rgba(0,0,0,0.65)]"
            >
              Jumlah <span className="text-[var(--theme-accent-bright)]">*</span>
            </label>
            <select
              id="rsvp-guests"
              value={guestCount}
              onChange={(e) => setGuestCount(e.target.value)}
              disabled={attendance === 'Tidak Hadir'}
              className="w-full min-h-[44px] rounded-sm bg-white text-neutral-800 px-3.5 py-2 text-[14px] shadow-md focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)] disabled:opacity-60"
            >
              <option value="1 Orang">1 Orang</option>
              <option value="2 Orang">2 Orang</option>
              <option value="3 Orang">3 Orang</option>
              <option value="4 Orang">4 Orang</option>
            </select>
          </div>

          {errorMsg && (
            <p role="alert" className="text-[13px] text-[#FFB3B6] font-medium text-center">
              {errorMsg}
            </p>
          )}

          {savedNotice && (
            <p className="text-[13px] text-[#CFE8D5] font-medium text-center flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{savedNotice}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={isSaving}
            className="w-full mt-2 inline-flex items-center justify-center gap-2.5 min-h-[46px] px-6 py-2.5 rounded-sm [background-image:var(--theme-gradient)] hover:brightness-110 active:scale-[0.98] disabled:opacity-65 text-white font-display text-[13px] font-semibold tracking-[0.2em] uppercase border border-[var(--theme-accent-bright)]/70 transition-all duration-200 shadow-[0_10px_28px_rgba(0,0,0,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">
              {isSaving ? 'Menyimpan...' : 'Submit'}
            </span>
          </button>

          {readyWaUrl && (
            <div className="pt-1 text-center">
              <a
                href={readyWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[13px] text-[#F7F0E2] underline underline-offset-4 hover:text-white"
              >
                Klik di sini jika WhatsApp belum terbuka otomatis
              </a>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
