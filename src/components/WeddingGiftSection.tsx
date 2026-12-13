import { Fragment, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, Heart } from 'lucide-react';
import { useWeddingSettings } from '../context/WeddingDataContext';
import {
  BugisHouse,
  FloralDividerOrnament,
  FlyingBirds,
  GiftBoxIcon,
  MarblePaperBackground,
} from './SceneryAssets';

export function WeddingGiftSection() {
  const settings = useWeddingSettings();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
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
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current));
    }, 2400);
  };

  return (
    <section
      aria-label="Wedding Gift"
      className="relative w-full max-w-none min-w-0 pt-4 pb-6 flex flex-col items-center overflow-x-clip"
    >
      {/* Kartu kubah/kapsul bevel gading klasik 1:1 (sama persis dengan Wedding Event, tanpa garis merah tebal) */}
      <motion.div
        initial={{ opacity: 0, y: 26 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-[88%] max-w-none md:max-w-[420px] rounded-t-[190px] rounded-b-[140px] border-[7px] border-[var(--theme-bg-card)]/95 ring-1 ring-[var(--theme-accent-soft)]/50 shadow-2xl p-[5px] bg-[var(--theme-bg-card-deep)]/92"
      >
        <div className="relative w-full rounded-t-[184px] rounded-b-[134px] overflow-hidden border border-[var(--theme-accent-soft)]/55 shadow-[inset_0_2px_10px_rgba(255,255,255,0.88),inset_0_-4px_12px_rgba(128,102,84,0.16)] bg-[var(--theme-bg-card)]">
          <div className="absolute inset-0 z-0 pointer-events-none select-none">
            <MarblePaperBackground />
          </div>

          <div className="relative z-10 px-7 pt-14 pb-16 text-center flex flex-col items-center">
            {/* Puncak kartu: mini rumah-bugis jelas + burung kecil beterbangan halus */}
            <div className="relative w-44 h-24 flex items-end justify-center mb-2">
              <div className="absolute top-0 inset-x-0 flex justify-center">
                <FlyingBirds color="var(--theme-primary)" dense />
              </div>
              <BugisHouse className="w-28 h-auto relative z-10" />
            </div>

            {/* Judul "Wedding" & "Gift" mengikuti warna tema */}
            <h2 className="flex flex-wrap items-baseline justify-center gap-x-2 mt-2 px-1">
              <motion.span
                initial={{ opacity: 0, x: -52 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="font-script text-[3rem] sm:text-[3.2rem] leading-[1.1] text-[var(--theme-text-heading)] inline-block"
              >
                Wedding
              </motion.span>
              <motion.span
                initial={{ opacity: 0, x: 52 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-[28px] sm:text-[31px] font-semibold tracking-[0.06em] text-[var(--theme-text-heading)] leading-none inline-block"
              >
                Gift
              </motion.span>
            </h2>

            <p className="font-serif-body italic text-[14.5px] leading-[1.65] text-[var(--theme-text-body)] mt-2.5 max-w-[270px]">
              {settings.texts.giftIntro}
            </p>

            {/* Daftar rekening bersih TANPA kotak pembungkus tebal di tiap bank */}
            <div className="w-full mt-6 flex flex-col items-center">
              {settings.weddingGift.accounts.map((acc, idx) => {
                const isCopied = copiedId === acc.id;
                return (
                  <Fragment key={acc.id}>
                    <div className="w-full py-2 flex flex-col items-center">
                      <p className="font-display text-[15px] font-bold tracking-[0.12em] text-[var(--theme-primary)] uppercase">
                        {acc.bank}
                      </p>
                      <p className="font-display text-[20px] font-bold tracking-[0.08em] text-[var(--theme-text-dark)] tabular-nums mt-1">
                        {acc.accountNumber}
                      </p>
                      <p className="font-serif-body text-[14px] text-[var(--theme-text-body)] mt-0.5">
                        {acc.accountHolder}
                      </p>

                      <button
                        type="button"
                        onClick={() => handleCopy(acc.id, acc.accountNumber)}
                        className="mt-3 inline-flex items-center justify-center gap-2 min-h-[42px] px-6 py-2 rounded-full [background-image:var(--theme-gradient)] hover:brightness-110 active:scale-[0.98] text-white font-display text-[12.5px] font-semibold tracking-[0.08em] border border-[var(--theme-accent-bright)]/55 transition-all duration-200 shadow-[0_6px_16px_rgba(var(--theme-shadow-rgb),0.26)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)] cursor-pointer"
                      >
                        <span className="whitespace-nowrap">
                          {isCopied ? 'Tersalin!' : 'Copy Rekening'}
                        </span>
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    {idx < settings.weddingGift.accounts.length - 1 && (
                      <div
                        className="flex items-center justify-center gap-2.5 w-40 my-4"
                        aria-hidden="true"
                      >
                        <span className="flex-1 h-[1px] bg-[var(--theme-primary)]/40" />
                        <Heart className="w-3 h-3 text-[var(--theme-primary)] fill-[var(--theme-primary)] shrink-0" />
                        <span className="flex-1 h-[1px] bg-[var(--theme-primary)]/40" />
                      </div>
                    )}
                  </Fragment>
                );
              })}
            </div>

            {/* Pembatas bunga garis tinta tema menuju Kirim Kado */}
            <div className="w-full flex items-center justify-center my-5" aria-hidden="true">
              <FloralDividerOrnament className="w-[78%] max-w-[235px] h-auto" />
            </div>

            {/* Blok Kirim Kado bersih tanpa kotak tebal */}
            <div className="w-full flex flex-col items-center">
              <GiftBoxIcon className="w-12 h-12 mb-1.5" />
              <h3 className="font-display text-[15px] font-bold tracking-[0.12em] uppercase text-[var(--theme-primary)]">
                Kirim Kado:
              </h3>
              <p className="font-serif-body text-[14.5px] font-semibold text-[var(--theme-text-dark)] mt-1">
                {settings.weddingGift.shippingAddress.recipient}
              </p>
              <p className="font-serif-body text-[13.5px] leading-[1.6] text-[var(--theme-text-body)] mt-1 max-w-[250px]">
                {settings.weddingGift.shippingAddress.address}
              </p>

              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    'address',
                    `${settings.weddingGift.shippingAddress.recipient} — ${settings.weddingGift.shippingAddress.address}`
                  )
                }
                className="mt-3.5 inline-flex items-center justify-center gap-2 min-h-[42px] px-6 py-2 rounded-full [background-image:var(--theme-gradient)] hover:brightness-110 active:scale-[0.98] text-white font-display text-[12.5px] font-semibold tracking-[0.08em] border border-[var(--theme-accent-bright)]/55 transition-all duration-200 shadow-[0_6px_16px_rgba(var(--theme-shadow-rgb),0.26)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-primary)] cursor-pointer"
              >
                <span className="whitespace-nowrap">
                  {copiedId === 'address' ? 'Alamat Tersalin!' : 'Copy Alamat'}
                </span>
                {copiedId === 'address' ? (
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
