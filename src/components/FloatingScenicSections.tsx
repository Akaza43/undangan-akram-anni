import { GiftConfirmSection } from './GiftConfirmSection';
import { LoveStorySection } from './LoveStorySection';
import { StickyBackdrop } from './SceneryAssets';
import { WeddingGiftSection } from './WeddingGiftSection';
import { WeddingGuideSection } from './WeddingGuideSection';

/**
 * ZONA B: Menggabungkan Bagian 7 (Love Story), 8 (Wedding Gift & Gift Confirm), dan 9 (Wedding Guide)
 * dalam SATU section besar yang berbagi SATU StickyBackdrop yang sama tanpa sambungan patah
 * dan tanpa ruang kosong lebar di antara semuanya.
 */
export function FloatingScenicSections() {
  return (
    <section
      aria-label="Love Story, Wedding Gift, Gift Confirm, dan Wedding Guide"
      className="relative w-full max-w-none min-w-0 bg-[var(--theme-bg)] overflow-x-clip"
    >
      {/* SATU latar diam melayang bersama (position: sticky; top: 0; height: 100lvh; z-index: 0) */}
      <StickyBackdrop overlayClass="from-[#2a1012]/32 via-transparent to-[#2a1012]/16" />

      {/* Konten bagian 7, 8, dan 9 meluncur rapat mulus di depan latar diam (-mt-[100lvh], z-10) */}
      <div className="relative z-10 -mt-[100lvh]">
        <LoveStorySection />
        <WeddingGiftSection />
        <GiftConfirmSection />
        <WeddingGuideSection />
      </div>
    </section>
  );
}
