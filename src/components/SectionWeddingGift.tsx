import { useState } from 'react';
import { Check, Copy, CreditCard, Gift, Phone } from 'lucide-react';
import {
  resolveSectionBackgroundStyle,
  type WeddingData,
} from '../data/weddingData';
import { copyTextToClipboard } from '../utils/weddingHelpers';
import {
  RoyalCardOrnamentOverlay,
  SulapaEppaCrest,
  SulapaEppaDivider,
} from './BugisRevealAndOrnaments';
import { LuxuryReveal } from './LuxuryReveal';

interface SectionWeddingGiftProps {
  config: WeddingData;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function SectionWeddingGift({ config, onNotify }: SectionWeddingGiftProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (key: string, textToCopy: string, successLabel: string) => {
    const ok = await copyTextToClipboard(textToCopy);
    if (ok) {
      setCopiedKey(key);
      onNotify(successLabel);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } else {
      onNotify('Gagal menyalin otomatis. Silakan salin manual.', 'error');
    }
  };

  const bg = resolveSectionBackgroundStyle(config, 'saoraja');
  const fullPhysicalCopyText = [
    config.physicalGiftAddress.recipient,
    config.physicalGiftAddress.phone ? `HP: ${config.physicalGiftAddress.phone}` : '',
    config.physicalGiftAddress.address,
  ]
    .filter(Boolean)
    .join(' — ');

  return (
    <section
      id="wedding-gift"
      aria-label="Wedding Gift dan Amplop Digital"
      className="relative w-full px-5 py-16 bg-cover bg-center overflow-x-clip"
      style={{
        backgroundColor: bg.backgroundColor,
        backgroundImage: bg.backgroundImage,
      }}
    >
      {/* Rich Theme-Driven Atmospheric Blend */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, var(--theme-bg-mid) 0%, rgba(var(--theme-bg-mid-rgb), 0.8) 16%, rgba(var(--theme-bg-deep-rgb), 0.7) 50%, rgba(var(--theme-bg-mid-rgb), 0.84) 84%, var(--theme-bg-mid) 100%)',
        }}
      />

      <div className="relative z-10 w-full space-y-6">
        {/* Section Header */}
        <div className="text-center space-y-2.5 px-1">
          <LuxuryReveal variant="kinetic-blur-rise">
            <SulapaEppaCrest className="mb-1.5" />
            <h2 className="font-script text-[34px] sm:text-[36px] leading-[1.15] text-[var(--theme-accent-2)] drop-shadow-[0_3px_12px_rgba(0,0,0,0.72)]">
              {config.giftSection.heading}
            </h2>
          </LuxuryReveal>

          <LuxuryReveal variant="gold-line-draw" delayMs={80}>
            <SulapaEppaDivider />
          </LuxuryReveal>

          <LuxuryReveal variant="velvet-curtain-split" delayMs={140}>
            <p className="font-serif text-[15px] sm:text-[16px] leading-relaxed text-[var(--theme-text-light)] drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]">
              {config.giftSection.introNote}
            </p>
          </LuxuryReveal>
        </div>

        {/* Full-Width Surface-Harmonized Bank & E-Wallet Cards */}
        <div className="w-full space-y-4">
          {config.gifts.map((gift, idx) => {
            const isCopied = copiedKey === gift.id;
            return (
              <LuxuryReveal
                key={gift.id || idx}
                variant={idx % 2 === 0 ? 'flip-3d-left' : 'flip-3d-right'}
                delayMs={idx * 110}
                durationMs={840}
                className="w-full"
              >
                <article
                  className="relative w-full rounded-2xl border shadow-xl p-6 overflow-hidden gold-sheen bugis-luxury-card-surface"
                  style={{
                    borderColor: 'rgba(var(--theme-accent-1-rgb), 0.85)',
                    color: 'var(--theme-surface-text)',
                  }}
                >
                  <RoyalCardOrnamentOverlay />

                  <div className="relative z-10 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-display text-[15px] font-bold tracking-[0.06em] uppercase text-[var(--theme-bg-mid)]">
                          {gift.bankName}
                        </p>
                        {gift.branch && (
                          <p className="font-sans text-[13px] text-[var(--theme-surface-text)] opacity-80 mt-0.5">
                            {gift.branch}
                          </p>
                        )}
                      </div>
                      <div
                        className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: 'rgba(var(--theme-bg-mid-rgb), 0.1)',
                          borderColor: 'rgba(var(--theme-accent-1-rgb), 0.6)',
                        }}
                      >
                        <CreditCard className="w-5 h-5 text-[var(--theme-bg-mid)]" aria-hidden="true" />
                      </div>
                    </div>

                    <div className="py-1 space-y-1">
                      <p className="font-mono text-[19px] sm:text-[22px] font-bold tracking-wider text-[var(--theme-surface-text)] tabular-nums break-all">
                        {gift.accountDisplay || gift.accountNumber}
                      </p>
                      <p className="font-serif text-[15px] sm:text-[16px] font-semibold text-[var(--theme-bg-light)]">
                        a.n. {gift.accountHolder}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          gift.id,
                          gift.accountNumber,
                          `Nomor rekening ${gift.bankName} berhasil disalin.`
                        )
                      }
                      style={{
                        background: 'var(--theme-cta-gradient)',
                        borderColor: 'var(--theme-accent-1)',
                        boxShadow: '0 8px 22px rgba(var(--theme-bg-deep-rgb), 0.3)',
                      }}
                      className="w-full min-h-[48px] py-3 px-5 rounded-xl border text-[var(--theme-text-light)] hover:brightness-110 active:scale-95 transition-all inline-flex items-center justify-center gap-2 text-sm sm:text-base font-semibold tracking-[0.06em] uppercase whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-accent-1)]"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-4 h-4 text-[var(--theme-accent-2)] shrink-0" aria-hidden="true" />
                          <span>Rekening Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 text-[var(--theme-accent-2)] shrink-0" aria-hidden="true" />
                          <span>{config.giftSection.copyAccountLabel || 'Salin Rekening'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              </LuxuryReveal>
            );
          })}
        </div>

        {/* Physical Gift Address ("Kirim Kado") Card */}
        <LuxuryReveal
          variant="royal-arch-unveil"
          delayMs={config.gifts.length * 110}
          durationMs={980}
          className="w-full"
        >
          <article
            className="relative w-full rounded-2xl border shadow-xl p-6 text-center overflow-hidden gold-sheen bugis-luxury-card-surface"
            style={{
              borderColor: 'rgba(var(--theme-accent-1-rgb), 0.85)',
              color: 'var(--theme-surface-text)',
            }}
          >
            <RoyalCardOrnamentOverlay />

            <div className="relative z-10 flex flex-col items-center space-y-3.5">
              <div
                className="w-11 h-11 rounded-full border flex items-center justify-center"
                style={{
                  backgroundColor: 'rgba(var(--theme-bg-mid-rgb), 0.1)',
                  borderColor: 'rgba(var(--theme-accent-1-rgb), 0.65)',
                }}
              >
                <Gift className="w-5 h-5 text-[var(--theme-bg-mid)]" aria-hidden="true" />
              </div>

              <div className="space-y-1">
                <h3 className="font-script text-[32px] leading-tight text-[var(--theme-bg-light)]">
                  {config.giftSection.physicalGiftHeading || 'Kirim Kado'}
                </h3>
                <p className="font-display text-[15px] sm:text-[16px] font-bold tracking-[0.04em] text-[var(--theme-surface-text)] pt-0.5">
                  {config.physicalGiftAddress.recipient}
                </p>
                {config.physicalGiftAddress.phone && (
                  <p className="inline-flex items-center justify-center gap-1.5 font-mono text-[13.5px] font-semibold text-[var(--theme-bg-mid)] pt-0.5">
                    <Phone className="w-3.5 h-3.5 text-[var(--theme-accent-1)] shrink-0" aria-hidden="true" />
                    <span>{config.physicalGiftAddress.phone}</span>
                  </p>
                )}
              </div>

              <p className="font-sans text-[15px] sm:text-[16px] leading-relaxed text-[var(--theme-surface-text)] opacity-90 max-w-[320px]">
                {config.physicalGiftAddress.address}
              </p>

              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    'physical-address',
                    fullPhysicalCopyText,
                    'Alamat pengiriman kado berhasil disalin.'
                  )
                }
                style={{
                  background: 'var(--theme-cta-gradient)',
                  borderColor: 'var(--theme-accent-1)',
                  boxShadow: '0 8px 22px rgba(var(--theme-bg-deep-rgb), 0.3)',
                }}
                className="w-full min-h-[48px] py-3 px-5 rounded-xl border text-[var(--theme-text-light)] hover:brightness-110 active:scale-95 transition-all inline-flex items-center justify-center gap-2 text-sm sm:text-base font-semibold tracking-[0.06em] uppercase whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-accent-1)]"
              >
                {copiedKey === 'physical-address' ? (
                  <>
                    <Check className="w-4 h-4 text-[var(--theme-accent-2)] shrink-0" aria-hidden="true" />
                    <span>Alamat Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[var(--theme-accent-2)] shrink-0" aria-hidden="true" />
                    <span>{config.giftSection.copyAddressLabel || 'Salin Alamat'}</span>
                  </>
                )}
              </button>
            </div>
          </article>
        </LuxuryReveal>
      </div>
    </section>
  );
}
