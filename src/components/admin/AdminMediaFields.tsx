import { ReactNode, useEffect, useId, useRef, useState } from 'react';
import {
  ChevronDown,
  ImagePlus,
  Link2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import type { MediaFitMode } from '../../data/weddingData';
import { isEmbeddedMedia } from '../../lib/firestoreMedia';
import {
  optimizeImageToWebP,
  readAudioFileAsDataUrl,
  readVideoFileAsDataUrl,
} from '../../lib/imageProcessor';
import { SmartImage } from '../SmartImage';

function FieldLabel({
  htmlFor,
  label,
  hint,
}: {
  htmlFor?: string;
  label: string;
  hint?: string;
}) {
  return (
    <div className="mb-1.5">
      <label
        htmlFor={htmlFor}
        className="block text-[13px] font-semibold text-[#2e1b18]"
      >
        {label}
      </label>
      {hint && <p className="text-[12px] text-[#78655e] mt-0.5">{hint}</p>}
    </div>
  );
}

export function AdminTextInput({
  id,
  label,
  hint,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  id?: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  type?: 'text' | 'url' | 'tel' | 'number' | 'datetime-local';
}) {
  const autoId = useId();
  const inputId = id || autoId;

  return (
    <div>
      <FieldLabel htmlFor={inputId} label={label} hint={hint} />
      <input
        id={inputId}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-11 px-3.5 rounded-xl border border-[#dfd5ca] bg-[#fcfbf9] text-sm text-[#241412] placeholder:text-[#a6958c] focus:outline-none focus:bg-white focus:border-[#68131d] focus:ring-2 focus:ring-[#68131d]/12 transition-colors"
      />
    </div>
  );
}

export function AdminTextArea({
  id,
  label,
  hint,
  value,
  onChange,
  placeholder,
  rows = 3,
  dir,
}: {
  id?: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  rows?: number;
  dir?: 'rtl' | 'ltr';
}) {
  const autoId = useId();
  const inputId = id || autoId;

  return (
    <div>
      <FieldLabel htmlFor={inputId} label={label} hint={hint} />
      <textarea
        id={inputId}
        rows={rows}
        dir={dir}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[#dfd5ca] bg-[#fcfbf9] px-3.5 py-2.5 text-sm leading-relaxed text-[#241412] placeholder:text-[#a6958c] focus:outline-none focus:bg-white focus:border-[#68131d] focus:ring-2 focus:ring-[#68131d]/12 transition-colors resize-y"
      />
    </div>
  );
}

export function AdminAccordionCard({
  icon,
  title,
  description,
  isOpen,
  onToggle,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full flex items-center gap-3.5 p-4 text-left hover:bg-[#fcfbf9] active:bg-[#f7f2eb] transition-colors cursor-pointer"
      >
        <span className="shrink-0 w-10 h-10 rounded-xl bg-[#68131d]/8 text-[#68131d] flex items-center justify-center">
          {icon}
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[15px] font-semibold text-[#241412] leading-snug">
            {title}
          </span>
          <span className="block text-xs text-[#75625b] truncate mt-0.5">
            {description}
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-[#68131d] bg-[#f8f5f0] transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        >
          <ChevronDown className="w-4 h-4" />
        </span>
      </button>

      {isOpen && (
        <div className="p-4 pt-3 border-t border-[#efe8de] space-y-4">
          {children}
        </div>
      )}
    </section>
  );
}

export function PhotoUploadField({
  label,
  hint,
  value,
  defaultValue,
  onChange,
  compact = false,
  preset = 'standard',
  fitMode,
  onFitModeChange,
}: {
  label: string;
  hint?: string;
  value: string;
  defaultValue?: string;
  onChange: (nextUrl: string) => void;
  compact?: boolean;
  preset?: 'fullscreen' | 'standard';
  fitMode?: MediaFitMode;
  onFitModeChange?: (mode: MediaFitMode) => void;
}) {
  const inputId = useId();
  const [isProcessing, setIsProcessing] = useState(false);
  const [sizeInfo, setSizeInfo] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [showUrlInput, setShowUrlInput] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg('');
    setIsProcessing(true);
    try {
      const maxDimension = preset === 'fullscreen' ? 1920 : 1440;
      const { dataUrl, sizeKb } = await optimizeImageToWebP(file, {
        maxDimension,
        quality: 0.88,
      });
      onChange(dataUrl);
      setSizeInfo(`Siap — Super HD ${sizeKb} KB`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memproses foto.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const activeFit: MediaFitMode = fitMode ?? 'auto';

  return (
    <div className="rounded-xl bg-[#fcfaf7] border border-[#e7dfd5] p-3">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-[#2e1b18] leading-snug">
            {label}
          </p>
          {hint && <p className="text-[11.5px] text-[#78655e] mt-0.5">{hint}</p>}
        </div>
        {sizeInfo && (
          <span className="shrink-0 text-[11px] font-semibold text-[#067647] bg-[#ecfdf3] border border-[#abefc6] px-2 py-0.5 rounded-md">
            {sizeInfo}
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div
          className={`shrink-0 ${
            compact ? 'w-14 h-14' : 'w-16 h-20'
          } rounded-lg overflow-hidden border border-[#dfd3c5] bg-[#1e1514] flex items-center justify-center`}
        >
          {value ? (
            <SmartImage
              src={value}
              alt={label}
              fitMode={activeFit}
              fallbackAspect={compact ? 1 : 0.8}
              objectPosition="object-top"
              loading="lazy"
              wrapperClassName="w-full h-full relative overflow-hidden"
            />
          ) : (
            <ImagePlus className="w-5 h-5 text-[#9c8a80]" aria-hidden="true" />
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-wrap items-center gap-2">
          <label
            htmlFor={inputId}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#68131d] hover:bg-[#7d1824] active:scale-[0.98] text-white text-[12.5px] font-semibold transition-all cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">
              {isProcessing ? 'Mengoptimalkan HD...' : 'Ganti Foto'}
            </span>
          </label>
          <input
            id={inputId}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="sr-only"
          />

          <button
            type="button"
            onClick={() => setShowUrlInput((prev) => !prev)}
            className="inline-flex items-center justify-center gap-1 min-h-[40px] px-3 py-2 rounded-xl bg-white border border-[#dfd3c5] hover:bg-[#f6f1ea] text-[#4d3732] text-[12px] font-medium cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">Tautan</span>
          </button>

          {defaultValue && value !== defaultValue && (
            <button
              type="button"
              onClick={() => {
                onChange(defaultValue);
                setSizeInfo('Foto asli');
              }}
              className="inline-flex items-center justify-center gap-1 min-h-[40px] px-3 py-2 rounded-xl bg-white border border-[#dfd3c5] hover:bg-[#f6f1ea] text-[#68131d] text-[12px] font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Asli</span>
            </button>
          )}
        </div>
      </div>

      {onFitModeChange && (
        <div className="mt-2.5 pt-2 border-t border-[#efe7dc] flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[#705e56]">
            Tampilan Foto:
          </span>
          <div className="inline-flex rounded-lg border border-[#dfd3c5] bg-white p-0.5">
            <button
              type="button"
              onClick={() => onFitModeChange('auto')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                activeFit !== 'cover'
                  ? 'bg-[#68131d] text-white'
                  : 'text-[#5a453e] hover:bg-[#f6f1ea]'
              }`}
            >
              Auto Rapi (Disarankan)
            </button>
            <button
              type="button"
              onClick={() => onFitModeChange('cover')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                activeFit === 'cover'
                  ? 'bg-[#68131d] text-white'
                  : 'text-[#5a453e] hover:bg-[#f6f1ea]'
              }`}
            >
              Penuh Layar
            </button>
          </div>
        </div>
      )}

      {showUrlInput && (
        <div className="mt-2.5">
          <input
            type="url"
            value={isEmbeddedMedia(value) ? '' : value}
            onChange={(e) => {
              onChange(e.target.value);
              setSizeInfo('');
            }}
            placeholder="Tempel tautan foto (https://...)"
            className="w-full min-h-[40px] rounded-xl bg-white border border-[#dfd3c5] px-3 py-2 text-[13px] text-[#241412] placeholder:text-[#a6958c] focus:outline-none focus:border-[#68131d]"
          />
        </div>
      )}

      {errorMsg && (
        <p role="alert" className="mt-2 text-[12px] font-medium text-[#9b1c1c]">
          {errorMsg}
        </p>
      )}
    </div>
  );
}

export function VideoUploadField({
  value,
  onChange,
  fitMode,
  onFitModeChange,
}: {
  value: string;
  onChange: (nextUrl: string) => void;
  fitMode: MediaFitMode;
  onFitModeChange: (mode: MediaFitMode) => void;
}) {
  const inputId = useId();
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg('');
    setStatusMsg('');
    setIsProcessing(true);
    try {
      const { dataUrl, sizeMb } = await readVideoFileAsDataUrl(file);
      onChange(dataUrl);
      setStatusMsg(`Video siap disimpan (${sizeMb} MB)`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membaca file video.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="rounded-xl bg-[#fcfaf7] border border-[#e7dfd5] p-3.5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[13px] font-semibold text-[#2e1b18] flex items-center gap-1.5">
            <Video className="w-4 h-4 text-[#68131d]" aria-hidden="true" />
            <span>Video Cinematic MP4 (Otomatis Putar Halus)</span>
          </p>
          <p className="text-[11.5px] text-[#78655e] mt-0.5">
            Unggah video pendek MP4 dari HP (maks 12 MB) atau tempel tautan langsung MP4.
          </p>
        </div>
        {statusMsg && (
          <span className="shrink-0 text-[11px] font-semibold text-[#067647] bg-[#ecfdf3] border border-[#abefc6] px-2 py-0.5 rounded-md">
            {statusMsg}
          </span>
        )}
      </div>

      {value && (
        <div className="rounded-xl overflow-hidden border border-[#dfd3c5] bg-black">
          <video
            src={value}
            controls
            muted
            playsInline
            preload="metadata"
            className="w-full max-h-56 object-contain mx-auto"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label
          htmlFor={inputId}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#68131d] hover:bg-[#7d1824] text-white text-[12.5px] font-semibold cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">
            {isProcessing ? 'Memproses Video...' : 'Unggah Video MP4'}
          </span>
        </label>
        <input
          id={inputId}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,.mp4,.webm"
          onChange={handleVideoFile}
          className="sr-only"
        />

        {value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setStatusMsg('');
            }}
            className="inline-flex items-center justify-center gap-1 min-h-[40px] px-3 py-2 rounded-xl bg-white border border-[#dfd3c5] hover:bg-[#fee2e2] text-[#9b1c1c] text-[12px] font-medium cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Hapus Video</span>
          </button>
        )}
      </div>

      <input
        type="url"
        value={isEmbeddedMedia(value) ? '' : value}
        onChange={(e) => {
          onChange(e.target.value);
          setStatusMsg('');
        }}
        placeholder="Atau tempel tautan langsung file video (.mp4)"
        className="w-full min-h-[40px] rounded-xl bg-white border border-[#dfd3c5] px-3 py-2 text-[13px] text-[#241412] placeholder:text-[#a6958c] focus:outline-none focus:border-[#68131d]"
      />

      <div className="pt-2 border-t border-[#efe7dc] flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[#705e56]">
          Tampilan Video:
        </span>
        <div className="inline-flex rounded-lg border border-[#dfd3c5] bg-white p-0.5">
          <button
            type="button"
            onClick={() => onFitModeChange('auto')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
              fitMode !== 'cover'
                ? 'bg-[#68131d] text-white'
                : 'text-[#5a453e] hover:bg-[#f6f1ea]'
            }`}
          >
            Auto Rapi (Disarankan)
          </button>
          <button
            type="button"
            onClick={() => onFitModeChange('cover')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
              fitMode === 'cover'
                ? 'bg-[#68131d] text-white'
                : 'text-[#5a453e] hover:bg-[#f6f1ea]'
            }`}
          >
            Penuh Layar
          </button>
        </div>
      </div>

      {errorMsg && (
        <p role="alert" className="text-[12px] font-medium text-[#9b1c1c]">
          {errorMsg}
        </p>
      )}
    </div>
  );
}

export function AudioUploadField({
  src,
  trackName,
  introStartSec,
  defaultMusic,
  onChange,
}: {
  src: string;
  trackName: string;
  introStartSec: number;
  defaultMusic: { src: string; trackName: string; introStartSec: number };
  onChange: (next: {
    src: string;
    trackName: string;
    introStartSec: number;
  }) => void;
}) {
  const inputId = useId();
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const audio = audioPreviewRef.current;
    if (audio) {
      audio.pause();
      setIsPlayingPreview(false);
    }
  }, [src]);

  const togglePreview = () => {
    const audio = audioPreviewRef.current;
    if (!audio) return;
    if (audio.paused) {
      if (introStartSec > 0 && audio.currentTime < introStartSec) {
        try {
          audio.currentTime = introStartSec;
        } catch {
          // Abaikan sebelum metadata siap
        }
      }
      audio
        .play()
        .then(() => setIsPlayingPreview(true))
        .catch(() => setErrorMsg('Tidak dapat memutar pratinjau audio ini.'));
    } else {
      audio.pause();
      setIsPlayingPreview(false);
    }
  };

  const handleAudioFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg('');
    setStatusMsg('');
    setIsReading(true);
    try {
      const { dataUrl, sizeMb } = await readAudioFileAsDataUrl(file);
      const cleanName = file.name.replace(/\.[^.]+$/, '');
      onChange({
        src: dataUrl,
        trackName: cleanName || 'Lagu Pilihan Admin',
        introStartSec: 0,
      });
      setStatusMsg(`Lagu siap disimpan (${sizeMb} MB)`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membaca file lagu.'
      );
    } finally {
      setIsReading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-[#fcfaf7] border border-[#e7dfd5] p-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={togglePreview}
            aria-label={isPlayingPreview ? 'Hentikan pratinjau lagu' : 'Putar pratinjau lagu'}
            className="shrink-0 w-12 h-12 rounded-full bg-[#68131d] hover:bg-[#7d1824] text-white flex items-center justify-center shadow-sm cursor-pointer"
          >
            {isPlayingPreview ? (
              <Pause className="w-5 h-5 fill-current" aria-hidden="true" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" aria-hidden="true" />
            )}
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-[#78655e] flex items-center gap-1">
              <Music className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lagu Aktif Saat Ini</span>
            </p>
            <p className="text-[14px] font-semibold text-[#241412] truncate">
              {trackName || 'Lagu Pernikahan'}
            </p>
            {statusMsg && (
              <p className="text-[11.5px] font-medium text-[#2F5233] mt-0.5">
                {statusMsg}
              </p>
            )}
          </div>
        </div>

        <audio
          ref={audioPreviewRef}
          src={src}
          onEnded={() => setIsPlayingPreview(false)}
          onPause={() => setIsPlayingPreview(false)}
          className="hidden"
        />

        <div className="mt-3 flex flex-wrap gap-2">
          <label
            htmlFor={inputId}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[#68131d] hover:bg-[#7d1824] text-white text-[13px] font-semibold cursor-pointer"
          >
            <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">
              {isReading ? 'Membaca file...' : 'Unggah Lagu Baru (MP3 / AAC)'}
            </span>
          </label>
          <input
            id={inputId}
            type="file"
            accept="audio/*,.mp3,.aac,.m4a,.ogg"
            onChange={handleAudioFile}
            className="sr-only"
          />

          {src !== defaultMusic.src && (
            <button
              type="button"
              onClick={() => {
                onChange(defaultMusic);
                setStatusMsg('Dikembalikan ke lagu asli');
              }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-[#dfd3c5] hover:bg-[#f6f1ea] text-[#68131d] text-[12.5px] font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Kembalikan Lagu Bawaan</span>
            </button>
          )}
        </div>

        {errorMsg && (
          <p role="alert" className="mt-2 text-[12.5px] font-medium text-[#9b1c1c]">
            {errorMsg}
          </p>
        )}
      </div>

      <AdminTextInput
        label="Judul Lagu (Catatan Admin)"
        value={trackName}
        onChange={(val) => onChange({ src, trackName: val, introStartSec })}
        placeholder="Contoh: Abi Rafdi - Sukkuru Nasaba Sukku"
      />

      <AdminTextInput
        label="Atau Tempel Tautan Lagu (Opsional)"
        hint="Kosongkan bila Anda sudah mengunggah file lagu dari HP."
        value={isEmbeddedMedia(src) ? '' : src}
        onChange={(val) =>
          onChange({
            src: val || defaultMusic.src,
            trackName,
            introStartSec: val ? 0 : defaultMusic.introStartSec,
          })
        }
        placeholder="https://contoh.com/lagu-pernikahan.mp3"
        type="url"
      />

      <AdminTextInput
        label="Lewati Jeda Awal Lagu (Detik)"
        hint="Isi 0 jika lagu langsung berbunyi, atau 1.4 untuk lagu asli."
        type="number"
        value={String(introStartSec)}
        onChange={(val) => {
          const parsed = Number.parseFloat(val);
          onChange({
            src,
            trackName,
            introStartSec: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
          });
        }}
      />
    </div>
  );
}
