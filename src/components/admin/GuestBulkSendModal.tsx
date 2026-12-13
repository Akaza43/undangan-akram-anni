import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Send,
  SkipForward,
  User,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  buildGuestWhatsAppUrl,
  DEFAULT_GUEST_TEMPLATES,
  getGuestCategoryMeta,
  GuestEntry,
  GuestTemplates,
  normalizeIndonesianPhone,
  renderGuestMessage,
} from '../../lib/guestBook';

interface GuestBulkSendModalProps {
  isOpen: boolean;
  titleLabel: string;
  queue: GuestEntry[];
  templates: GuestTemplates;
  gatewayToken: string;
  onMarkSent: (guestId: string) => Promise<void>;
  onClose: () => void;
}

export function GuestBulkSendModal({
  isOpen,
  titleLabel,
  queue,
  templates,
  gatewayToken,
  onMarkSent,
  onClose,
}: GuestBulkSendModalProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sentInSession, setSentInSession] = useState(0);
  const [isAutoSending, setIsAutoSending] = useState(false);
  const [autoSendProgress, setAutoSendProgress] = useState('');
  const [autoSendError, setAutoSendError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
      setSentInSession(0);
      setIsAutoSending(false);
      setAutoSendProgress('');
      setAutoSendError('');
    }
  }, [isOpen, queue.length]);

  if (!isOpen) return null;

  const total = queue.length;
  const isFinished = total === 0 || currentIndex >= total;
  const currentGuest = !isFinished ? queue[currentIndex] : null;

  const currentTemplate = currentGuest
    ? templates[currentGuest.category] || DEFAULT_GUEST_TEMPLATES.personal
    : '';
  const renderedMessage = currentGuest
    ? renderGuestMessage(
        currentTemplate,
        currentGuest.name,
        currentGuest.invitationLink
      )
    : '';
  const waHref = currentGuest
    ? buildGuestWhatsAppUrl(currentGuest, renderedMessage)
    : '#';

  const currentMeta = currentGuest
    ? getGuestCategoryMeta(currentGuest.category)
    : null;
  const hasPhoneForPersonal = Boolean(
    currentGuest &&
      currentGuest.category === 'personal' &&
      normalizeIndonesianPhone(currentGuest.phone).length >= 8
  );

  const gatewayEligibleGuests = queue
    .slice(currentIndex)
    .filter(
      (g) =>
        g.category === 'personal' &&
        normalizeIndonesianPhone(g.phone).length >= 8
    );

  const handleOpenWhatsAppAndMark = () => {
    if (!currentGuest) return;
    void onMarkSent(currentGuest.id);
    setSentInSession((n) => n + 1);
    setCurrentIndex((idx) => idx + 1);
  };

  const handleSkipCurrent = () => {
    setCurrentIndex((idx) => idx + 1);
  };

  const handleAutoSendViaGateway = async () => {
    if (!gatewayToken.trim() || gatewayEligibleGuests.length === 0 || isAutoSending) {
      return;
    }

    setIsAutoSending(true);
    setAutoSendError('');

    let sentOk = 0;
    for (let i = 0; i < gatewayEligibleGuests.length; i++) {
      const targetGuest = gatewayEligibleGuests[i];
      setAutoSendProgress(
        `Mengirim otomatis ${i + 1} dari ${gatewayEligibleGuests.length}: ${targetGuest.name}...`
      );

      const tmpl =
        templates[targetGuest.category] || DEFAULT_GUEST_TEMPLATES.personal;
      const msg = renderGuestMessage(
        tmpl,
        targetGuest.name,
        targetGuest.invitationLink
      );

      try {
        const res = await fetch('/api/wa-gateway/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token: gatewayToken.trim(),
            target: targetGuest.phone,
            message: msg,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
        };

        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Pengiriman otomatis terhenti.');
        }

        await onMarkSent(targetGuest.id);
        sentOk++;
        setSentInSession((n) => n + 1);

        if (i < gatewayEligibleGuests.length - 1) {
          await new Promise((resolve) => window.setTimeout(resolve, 1400));
        }
      } catch (err) {
        setAutoSendError(
          err instanceof Error
            ? err.message
            : 'Gagal mengirim via WA Gateway. Anda bisa melanjutkan dengan tombol WhatsApp biasa.'
        );
        setIsAutoSending(false);
        setAutoSendProgress('');
        return;
      }
    }

    setIsAutoSending(false);
    setAutoSendProgress('');
    if (sentOk > 0) {
      setCurrentIndex(total);
    }
  };

  const progressPct =
    total > 0 ? Math.min(100, Math.round((currentIndex / total) * 100)) : 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Antrean Kirim Cepat ${titleLabel}`}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-[460px] bg-white rounded-t-3xl sm:rounded-2xl border border-[#e6ddd2] shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        {/* Header Modal */}
        <div className="px-4 py-3.5 bg-[#fcfaf7] border-b border-[#efe8de] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="font-playfair text-[18px] font-bold text-[#241412] flex items-center gap-2 truncate">
              <Send className="w-4 h-4 text-[#68131d] shrink-0" aria-hidden="true" />
              <span className="truncate">Kirim Massal — {titleLabel}</span>
            </h3>
            <p className="text-[12px] text-[#705e56]">
              {isFinished
                ? `Selesai (${sentInSession} undangan terkirim)`
                : `Tamu ke ${currentIndex + 1} dari ${total} dalam antrean`}
            </p>
          </div>
          <button
            type="button"
            disabled={isAutoSending}
            onClick={onClose}
            aria-label="Tutup antrean kirim"
            className="w-9 h-9 rounded-xl bg-white border border-[#e2d7ca] text-[#5e4b45] hover:bg-[#f4ede4] flex items-center justify-center shrink-0 disabled:opacity-50 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Garis Progress */}
        <div className="h-1.5 w-full bg-[#efe8de] shrink-0">
          <div
            className="h-full bg-[#0c6b3b] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Isi Modal */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {isFinished ? (
            <div className="py-6 text-center space-y-3">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#ecfdf3] text-[#0c6b3b] flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
              </div>
              <h4 className="font-playfair text-[22px] font-bold text-[#241412]">
                Antrean Selesai!
              </h4>
              <p className="text-[13.5px] text-[#5e4b45] leading-relaxed">
                Sebanyak <strong>{sentInSession}</strong> undangan pada antrean ini telah diproses dan ditandai <strong>Sudah Dikirim</strong>.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[48px] rounded-xl bg-[#68131d] hover:bg-[#7d1824] text-white font-bold text-[14px] cursor-pointer"
              >
                Selesai &amp; Kembali ke Daftar Tamu
              </button>
            </div>
          ) : (
            currentGuest && (
              <>
                {/* Kartu Target Tamu Saat Ini */}
                <div className="rounded-2xl bg-[#fbf7f0] border border-[#e3d4c1] p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#8a6d5d]">
                      Penerima Berikutnya
                    </span>
                    {currentMeta && (() => {
                      const CatIcon =
                        currentMeta.id === 'keluarga'
                          ? Users
                          : currentMeta.id === 'alumni'
                          ? GraduationCap
                          : User;
                      return (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white border border-[#dfd2c3] text-[#4d3732]">
                          <CatIcon className="w-3 h-3 text-[#68131d]" aria-hidden="true" />
                          <span>{currentMeta.label}</span>
                        </span>
                      );
                    })()}
                  </div>

                  <p className="font-playfair text-[20px] font-bold text-[#241412] leading-tight break-words">
                    {currentGuest.name}
                  </p>

                  {hasPhoneForPersonal ? (
                    <p className="text-[12.5px] font-semibold text-[#0c6b3b] tabular-nums">
                      Nomor WhatsApp Tujuan: +{normalizeIndonesianPhone(currentGuest.phone)}
                    </p>
                  ) : (
                    <p className="text-[12.5px] text-[#6d5950]">
                      WhatsApp akan langsung terbuka — tinggal pilih grup atau kontak tujuan lalu tekan Kirim.
                    </p>
                  )}
                </div>

                {/* Pratinjau Isi Pesan */}
                <div>
                  <p className="text-[12px] font-bold text-[#5e4b45] mb-1.5">
                    Pratinjau Pesan &amp; Link Siap Kirim:
                  </p>
                  <div className="rounded-xl bg-[#fcfaf7] border border-[#e7dfd5] p-3 max-h-[175px] overflow-y-auto text-[12.5px] leading-relaxed text-[#382723] whitespace-pre-line break-words">
                    {renderedMessage}
                  </div>
                </div>

                {autoSendProgress && (
                  <div
                    role="status"
                    className="rounded-xl bg-[#fef9ec] border border-[#f2dca0] text-[#7a5813] px-3.5 py-2.5 text-[12.5px] font-semibold flex items-center gap-2"
                  >
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    <span>{autoSendProgress}</span>
                  </div>
                )}

                {autoSendError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] px-3.5 py-2.5 text-[12.5px] font-medium flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{autoSendError}</span>
                  </div>
                )}

                {/* Tombol Utama: Buka WhatsApp & Otomatis Tandai Sudah Dikirim */}
                <div className="space-y-2.5">
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleOpenWhatsAppAndMark}
                    className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-[#0c6b3b] hover:bg-[#09552e] active:scale-[0.99] text-white font-bold text-[14.5px] flex items-center justify-center gap-2 shadow-md transition-all"
                  >
                    <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      Kirim ke Tamu Berikutnya ({currentIndex + 1}/{total})
                    </span>
                  </a>

                  {gatewayToken.trim() && gatewayEligibleGuests.length > 0 && (
                    <button
                      type="button"
                      disabled={isAutoSending}
                      onClick={() => void handleAutoSendViaGateway()}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#68131d] hover:bg-[#7d1824] disabled:opacity-65 text-white font-semibold text-[13.5px] flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                    >
                      <Zap className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {isAutoSending
                          ? 'Sedang Mengirim Otomatis...'
                          : `Kirim Otomatis di Belakang Layar (${gatewayEligibleGuests.length} nomor WA)`}
                      </span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isAutoSending}
                      onClick={handleSkipCurrent}
                      className="min-h-[42px] px-3 py-2 rounded-xl border border-[#dfd4c7] bg-white hover:bg-[#f4ede4] text-[#4d3732] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Lewati Dulu</span>
                    </button>

                    <button
                      type="button"
                      disabled={isAutoSending}
                      onClick={onClose}
                      className="min-h-[42px] px-3 py-2 rounded-xl border border-[#dfd4c7] bg-white hover:bg-[#f4ede4] text-[#4d3732] text-[13px] font-semibold cursor-pointer"
                    >
                      Tutup Antrean
                    </button>
                  </div>
                </div>
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
}
