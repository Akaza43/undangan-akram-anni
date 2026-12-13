import { useEffect, useState, type CSSProperties } from 'react';
import { useWeddingSettings } from '../context/WeddingDataContext';
import { SCENERY_ASSETS } from '../data/weddingData';
import { SmartImage } from './SmartImage';

/**
 * Lapisan 1: Latar pegunungan hangat & terang dengan kabut lembah dan kilau riak sungai lembut.
 */
function MountainBackground({
  className = '',
  eager = false,
}: {
  className?: string;
  eager?: boolean;
}) {
  const settings = useWeddingSettings();
  const backdropSrc = settings.media.sceneryBackdrop?.trim() || SCENERY_ASSETS.mountains;
  const isDefaultBackdrop = backdropSrc === SCENERY_ASSETS.mountains;
  const backdropFit =
    settings.mediaFit?.sceneryBackdrop ?? (isDefaultBackdrop ? 'cover' : 'auto');

  return (
    <div
      className={`relative w-full h-full overflow-clip bg-[var(--theme-bg)] select-none pointer-events-none ${className}`}
    >
      {/* Lapisan gambar dasar pemandangan pembuka (dapat diganti via Panel Admin) */}
      <SmartImage
        src={backdropSrc}
        alt="Latar pemandangan pembuka undangan"
        fitMode={backdropFit}
        fallbackAspect={0.65}
        objectPosition="object-[50%_62%]"
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        wrapperClassName="absolute inset-0 w-full h-full overflow-hidden select-none pointer-events-none"
        imgClassName="brightness-[1.04] saturate-[1.06] select-none pointer-events-none"
      />

      {/* Gradasi tepi atas lembut menyatu dengan warna latar tema */}
      <div
        className="absolute inset-x-0 top-0 h-[12%] bg-gradient-to-b from-[var(--theme-bg)] via-[var(--theme-bg)]/40 to-transparent pointer-events-none"
        aria-hidden="true"
      />

      {/* Efek kilau riak sungai & kabut lembah lembut */}
      <div
        className="absolute inset-x-0 top-[36%] h-[26%] animate-valley-mist"
        style={{
          background:
            'radial-gradient(ellipse 75% 55% at 50% 50%, rgba(246, 240, 228, 0.56) 0%, rgba(246, 240, 228, 0) 75%)',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 h-[26%] animate-river-shimmer"
        style={{
          background:
            'linear-gradient(110deg, rgba(246,240,228,0) 20%, rgba(255,250,238,0.44) 50%, rgba(246,240,228,0) 80%)',
        }}
        aria-hidden="true"
      />
    </div>
  );
}

export function MarblePaperBackground({ className = '' }: { className?: string }) {
  return (
    <img
      src={SCENERY_ASSETS.paperTexture}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={`w-full h-full object-cover object-center select-none pointer-events-none ${className}`}
    />
  );
}

const TREE_SOFT_MASK: CSSProperties = {
  WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 92%, transparent 100%)',
  maskImage: 'linear-gradient(to bottom, black 0%, black 92%, transparent 100%)',
};

/**
 * Ornamen botani panggung (bambu, pohon, semak, ranting, bunga). Sisi kanan dicerminkan.
 * Wadah luar milik animasi masuk, <img> di dalamnya hanya untuk goyangan angin.
 */
function StageOrnament({
  src,
  side,
  swayClass,
  imgClassName,
  wrapperStyle,
  eager,
}: {
  src: string;
  side: 'left' | 'right';
  swayClass: string;
  imgClassName: string;
  wrapperStyle?: CSSProperties;
  eager: boolean;
}) {
  return (
    <div
      className={`w-full h-full pointer-events-none select-none ${
        side === 'right' ? 'scale-x-[-1]' : ''
      }`}
      style={wrapperStyle}
    >
      <img
        src={src}
        alt=""
        aria-hidden="true"
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
        className={`block pointer-events-none select-none ${imgClassName} ${swayClass}`}
      />
    </div>
  );
}

/** Gambar rumah unggahan admin yang masih berlatar putih dibersihkan sekali, saat dibutuhkan. */
function useBugisHouseSrc(): string | null {
  const settings = useWeddingSettings();
  const chosen = settings.media.bugisHouse?.trim() || SCENERY_ASSETS.bugisHouse;
  const isDefault = chosen === SCENERY_ASSETS.bugisHouse;
  const [cutout, setCutout] = useState<{ from: string; url: string } | null>(null);

  useEffect(() => {
    if (isDefault) return;
    let active = true;
    import('../lib/cutout')
      .then(({ getCutoutUrl }) => getCutoutUrl(chosen))
      .catch(() => chosen)
      .then((url) => {
        if (active) setCutout({ from: chosen, url });
      });
    return () => {
      active = false;
    };
  }, [chosen, isDefault]);

  if (isDefault) return chosen;
  return cutout?.from === chosen ? cutout.url : null;
}

const HOUSE_TONE_CLASS =
  'contrast-[1.08] saturate-[1.16] brightness-[1.01] drop-shadow-[0_10px_24px_rgba(44,18,12,0.25)]';

/**
 * Lapisan 6: Rumah Adat Bugis berukuran besar (~84% layar), warna kayu hangat tajam (tidak pudar/abu-abu).
 */
export function BugisHouse({
  className = '',
  eager = false,
}: {
  className?: string;
  eager?: boolean;
}) {
  const src = useBugisHouseSrc();
  if (!src) return null;

  return (
    <img
      src={src}
      alt="Rumah Adat Bugis"
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      referrerPolicy="no-referrer"
      className={`block pointer-events-none select-none object-contain object-bottom ${HOUSE_TONE_CLASS} ${className}`}
    />
  );
}

const DRIFTING_PETALS_CLASSIC = [
  { id: 'p1', left: '10%', size: 11, duration: '11.5s', delay: '0s', color: '#e8a8b6' },
  { id: 'p2', left: '22%', size: 9, duration: '13.2s', delay: '2.4s', color: '#7a1c2a' },
  { id: 'p3', left: '36%', size: 12, duration: '10.8s', delay: '4.6s', color: '#f1bcc8' },
  { id: 'p4', left: '49%', size: 8, duration: '14.0s', delay: '1.2s', color: '#8c2232' },
  { id: 'p5', left: '62%', size: 11, duration: '12.4s', delay: '5.8s', color: '#eab0be' },
  { id: 'p6', left: '74%', size: 9, duration: '11.2s', delay: '3.1s', color: '#701826' },
  { id: 'p7', left: '84%', size: 10, duration: '13.6s', delay: '6.5s', color: '#f2c2cd' },
  { id: 'p8', left: '92%', size: 8, duration: '12.0s', delay: '0.8s', color: '#82202f' },
] as const;

const DRIFTING_PETALS_FAR = [
  { id: 'f1', left: '12%', size: 7.5, duration: '16.5s', delay: '-2.2s', color: '#e6a5b4' },
  { id: 'f2', left: '28%', size: 8.5, duration: '14.8s', delay: '-6.4s', color: '#7a1c2a' },
  { id: 'f3', left: '45%', size: 7, duration: '17.6s', delay: '-10.1s', color: '#f0bcc8' },
  { id: 'f4', left: '61%', size: 8, duration: '15.4s', delay: '-3.9s', color: '#8c2232' },
  { id: 'f5', left: '76%', size: 7.5, duration: '16.9s', delay: '-8.6s', color: '#e8adb9' },
  { id: 'f6', left: '89%', size: 8, duration: '15.0s', delay: '-1.3s', color: '#701826' },
] as const;

const DRIFTING_PETALS_NEAR = [
  { id: 'n1', left: '18%', size: 14, duration: '11.4s', delay: '-1.8s', color: '#f1bcc8' },
  { id: 'n2', left: '43%', size: 15, duration: '10.2s', delay: '-5.4s', color: '#862030' },
  { id: 'n3', left: '68%', size: 13.5, duration: '12.1s', delay: '-8.2s', color: '#eab0be' },
  { id: 'n4', left: '85%', size: 14.5, duration: '10.8s', delay: '-3.6s', color: '#7a1c2a' },
] as const;

function FallingPetals({
  className = '',
  depth = 'classic',
}: {
  className?: string;
  depth?: 'classic' | 'far' | 'near';
}) {
  const petals =
    depth === 'far'
      ? DRIFTING_PETALS_FAR
      : depth === 'near'
      ? DRIFTING_PETALS_NEAR
      : DRIFTING_PETALS_CLASSIC;

  const isNear = depth === 'near';
  const driftClass = isNear ? 'animate-petal-drift-near' : 'animate-petal-drift';
  const fillOpacity = isNear ? '0.52' : depth === 'far' ? '0.76' : '0.72';

  return (
    <div
      className={`pointer-events-none select-none absolute inset-0 overflow-clip ${className}`}
      aria-hidden="true"
    >
      {petals.map((petal) => (
        <span
          key={petal.id}
          className={`absolute top-0 block ${driftClass}`}
          style={{
            left: petal.left,
            width: `${petal.size}px`,
            height: `${Math.round(petal.size * 1.45)}px`,
            animationDuration: petal.duration,
            animationDelay: petal.delay,
          }}
        >
          <svg
            viewBox="0 0 12 18"
            className={`w-full h-full ${isNear ? 'blur-[1.3px]' : ''}`}
            fill="none"
          >
            <path
              d="M6 1 C10 4, 11 11, 6 17 C1 11, 2 4, 6 1 Z"
              fill={petal.color}
              fillOpacity={fillOpacity}
            />
          </svg>
        </span>
      ))}
    </div>
  );
}

/**
 * Lapisan 7: Hamparan bunga bawah marun utuh padat penuh selebar layar.
 * Bayangan lembutnya sudah menyatu di gambar; margin negatif menutup ruang bayangan itu.
 */
export function FloralBorder({ eager = false }: { eager?: boolean }) {
  return (
    <img
      src={SCENERY_ASSETS.bottomMaroonFlowers}
      alt=""
      aria-hidden="true"
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      className={`w-full h-auto block pointer-events-none select-none animate-bottom-flower-sway -mt-[8.33%]`}
    />
  );
}

type StageChoreoMode = 'static' | 'waiting' | 'active';

/**
 * Panggung 7 Lapisan Anti-Potong (belakang ke depan):
 * 1. bg-pegunungan (video/gambar hangat & terang + slow zoom-out & sunbeam emas pagi pada Pembuka)
 * 2. semak-marun-bawah & bambu-hiasan (kiri & kanan cermin, masuk 0.9s, idle sway terpisah di <img>)
 * 3. pohon-bingkai (daun marun pojok kiri-atas & kanan-atas cermin, masuk 0.5s, idle sway terpisah di <img>)
 * 4. pohon-tengah-rose & bunga-pink-samping (kanopi samping mengayun organik 1.8s, idle sway terpisah di <img>)
 * 5. [slot bingkai lengkung & teks ditempatkan di z-[5] oleh section induk]
 * 6. rumah-bugis (~82–84% lebar layar, rack-focus megah 1.3s + pendaran krem-emas atap)
 * 7. bunga-bawah-marun (penuh selebar layar naik lembut 3.1s mengunci komposisi)
 * + Kelopak bunga 2 kedalaman (jauh kecil tajam & dekat lembut samar).
 */
export function ScenicStageLayers({
  showBottomFlowers = true,
  choreoMode = 'static',
  showBirds = false,
  backdropVariant = 'hero',
  layerProfile = 'default',
  overlayClass = 'from-[var(--theme-bg)]/10 via-transparent to-transparent',
}: {
  showBottomFlowers?: boolean;
  choreoMode?: StageChoreoMode;
  showBirds?: boolean;
  backdropVariant?: 'hero' | 'sticky';
  layerProfile?: 'default' | 'closing';
  overlayClass?: string;
}) {
  const isSticky = backdropVariant === 'sticky';
  const isClosing = layerProfile === 'closing';
  const isChoreoStage = choreoMode !== 'static';
  const chosenHouse = useWeddingSettings().media.bugisHouse?.trim();
  const isDefaultHouse = !chosenHouse || chosenHouse === SCENERY_ASSETS.bugisHouse;
  const houseZClass = isClosing ? 'z-[30]' : 'z-[6]';
  const flowerZClass = isClosing ? 'z-[40]' : 'z-[7]';

  const choreo = (activeClass: string, waitingClass = 'hero-choreo-waiting') => {
    if (choreoMode === 'active') return activeClass;
    return choreoMode === 'waiting' ? waitingClass : '';
  };

  const bgZoomAnim = choreo('animate-hero-bg-zoom', 'hero-bg-waiting');
  const sunbeamAnim = choreo('animate-hero-sunbeam');
  const topTreeLeftAnim = choreo('animate-hero-top-tree-left');
  const topTreeRightAnim = choreo('animate-hero-top-tree-right');
  const backBushLeftAnim = choreo('animate-hero-back-foliage-left');
  const backBushRightAnim = choreo('animate-hero-back-foliage-right');
  const bambooAnim = choreo('animate-hero-bamboo-rise');
  const houseAnim = choreo('animate-hero-house-rack');
  const houseSoftAnim = choreo('animate-hero-house-soft');
  const houseSharpAnim = choreo('animate-hero-house-sharp', '');
  const roofHaloAnim = choreo('animate-hero-roof-halo');
  const midCanopyLeftAnim = choreo('animate-hero-mid-canopy-left');
  const midCanopyRightAnim = choreo('animate-hero-mid-canopy-right');
  const bottomFlowerAnim = choreo('animate-hero-bottom-flowers');
  const ambientInAnim = choreo('animate-hero-ambient-in');

  return (
    <div className="rest-when-far absolute inset-0 pointer-events-none">
      {/* 0.0s — Lapisan 1: Video/Gambar Pegunungan slow zoom-out mewah (1.08 -> 1.0, 3.2s) + sunbeam emas pagi */}
      <div className="absolute inset-0 z-[1] pointer-events-none overflow-clip">
        <div className={`w-full h-full ${bgZoomAnim}`}>
          <MountainBackground eager={isChoreoStage} />
        </div>
        <div
          className={`absolute inset-0 bg-gradient-to-b ${overlayClass}`}
          aria-hidden="true"
        />
        {isChoreoStage && (
          <div
            className={`absolute -top-[14%] -right-[16%] w-[115%] h-[78%] pointer-events-none select-none mix-blend-screen ${sunbeamAnim}`}
            style={{
              background:
                'radial-gradient(ellipse 68% 58% at 78% 16%, rgba(255, 244, 212, 0.42) 0%, rgba(255, 224, 158, 0.2) 34%, rgba(255, 212, 134, 0.07) 60%, rgba(255, 240, 200, 0) 82%)',
            }}
            aria-hidden="true"
          />
        )}
      </div>

      {/* 0.9s — Semak marun bawah: wadah luar khusus entrance, <img> dalam khusus idle sway */}
      <div
        className={`absolute bottom-0 left-0 w-[42%] md:max-w-[204px] z-[2] pointer-events-none overflow-visible ${backBushLeftAnim}`}
      >
        <StageOrnament
          src={SCENERY_ASSETS.bottomMaroonBush}
          side="left"
          swayClass="animate-bush-sway-a"
          imgClassName="w-full h-auto object-contain object-left-bottom"
          eager={isChoreoStage}
        />
      </div>
      <div
        className={`absolute bottom-0 right-0 w-[42%] md:max-w-[204px] z-[2] pointer-events-none overflow-visible ${backBushRightAnim}`}
      >
        <StageOrnament
          src={SCENERY_ASSETS.bottomMaroonBush}
          side="right"
          swayClass="animate-bush-sway-b"
          imgClassName="w-full h-auto object-contain object-left-bottom"
          eager={isChoreoStage}
        />
      </div>

      {/* 0.9s — Lapisan 2: Bambu hiasan: wadah luar khusus entrance, <img> dalam khusus idle sway */}
      <div
        className={`absolute bottom-0 left-[9%] w-[30%] md:max-w-[146px] h-[78%] z-[2] pointer-events-none overflow-visible flex items-end justify-start ${bambooAnim}`}
      >
        <StageOrnament
          src={SCENERY_ASSETS.bambooDecoration}
          side="left"
          swayClass="animate-bamboo-sway-a"
          imgClassName="w-full h-full object-contain object-bottom"
          eager={isChoreoStage}
        />
      </div>
      <div
        className={`absolute bottom-0 right-[9%] w-[30%] md:max-w-[146px] h-[78%] z-[2] pointer-events-none overflow-visible flex items-end justify-end ${bambooAnim}`}
      >
        <StageOrnament
          src={SCENERY_ASSETS.bambooDecoration}
          side="right"
          swayClass="animate-bamboo-sway-b"
          imgClassName="w-full h-full object-contain object-bottom"
          eager={isChoreoStage}
        />
      </div>

      {/* 0.5s — Lapisan 3: Tajuk pohon sudut atas: wadah luar khusus entrance, <img> dalam khusus idle sway */}
      <div
        className={`absolute top-0 left-0 w-[39%] md:max-w-[188px] z-[3] pointer-events-none overflow-visible ${topTreeLeftAnim}`}
      >
        <StageOrnament
          src={SCENERY_ASSETS.framingTree}
          side="left"
          swayClass="animate-tree-sway-a"
          imgClassName="w-full h-auto object-contain object-left-top"
          wrapperStyle={TREE_SOFT_MASK}
          eager={isChoreoStage}
        />
      </div>
      <div
        className={`absolute top-0 right-0 w-[39%] md:max-w-[188px] z-[3] pointer-events-none overflow-visible ${topTreeRightAnim}`}
      >
        <StageOrnament
          src={SCENERY_ASSETS.framingTree}
          side="right"
          swayClass="animate-tree-sway-b"
          imgClassName="w-full h-auto object-contain object-left-top"
          wrapperStyle={TREE_SOFT_MASK}
          eager={isChoreoStage}
        />
      </div>

      {/* Kelopak bunga kedalaman JAUH (kecil tajam melayang pelan di belakang rumah & kanopi) */}
      {isChoreoStage && <FallingPetals depth="far" className={`z-[3] ${ambientInAnim}`} />}

      {/* 1.8s — Ranting pohon tengah rose: wadah luar khusus entrance, <img> dalam khusus idle sway */}
      <div
        className={`absolute top-[36%] left-0 w-[34%] md:max-w-[164px] z-[4] pointer-events-none overflow-visible ${midCanopyLeftAnim}`}
      >
        <StageOrnament
          src={SCENERY_ASSETS.middleRoseBranch}
          side="left"
          swayClass="animate-rose-branch-sway-a"
          imgClassName="w-full h-auto object-contain object-left"
          eager={isChoreoStage}
        />
      </div>
      <div
        className={`absolute top-[36%] right-0 w-[34%] md:max-w-[164px] z-[4] pointer-events-none overflow-visible ${midCanopyRightAnim}`}
      >
        <StageOrnament
          src={SCENERY_ASSETS.middleRoseBranch}
          side="right"
          swayClass="animate-rose-branch-sway-b"
          imgClassName="w-full h-auto object-contain object-left"
          eager={isChoreoStage}
        />
      </div>

      {/* 1.8s — Lapisan 4: Kanopi bunga pink: wadah luar khusus entrance, <img> dalam khusus idle sway */}
      <div
        className={`absolute bottom-0 left-0 w-[42%] md:max-w-[204px] z-[4] pointer-events-none overflow-visible ${midCanopyLeftAnim}`}
      >
        <StageOrnament
          src={SCENERY_ASSETS.pinkSideFlowers}
          side="left"
          swayClass="animate-pink-sway-a"
          imgClassName="w-full h-auto object-contain object-left-bottom"
          eager={isChoreoStage}
        />
      </div>
      <div
        className={`absolute bottom-0 right-0 w-[42%] md:max-w-[204px] z-[4] pointer-events-none overflow-visible ${midCanopyRightAnim}`}
      >
        <StageOrnament
          src={SCENERY_ASSETS.pinkSideFlowers}
          side="right"
          swayClass="animate-pink-sway-b"
          imgClassName="w-full h-auto object-contain object-left-bottom"
          eager={isChoreoStage}
        />
      </div>

      {/* Kelopak klasik untuk panggung statis (StickyBackdrop & Penutup tetap utuh) */}
      {!isChoreoStage && <FallingPetals depth="classic" className="z-[4]" />}

      {/* Burung-burung kecil beterbangan halus di atas atap rumah adat */}
      {showBirds && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 ${houseZClass} pointer-events-none ${
            showBottomFlowers ? 'bottom-[38%]' : 'bottom-[31%]'
          } ${ambientInAnim}`}
        >
          <FlyingBirds color="var(--theme-primary-deep)" />
        </div>
      )}

      {/* 1.3s — Lapisan 6: Rumah Adat Bugis BESAR (~82–84% layar), rack-focus megah + pendaran krem-emas halus di belakang atap */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 ${houseZClass} pointer-events-none flex justify-center ${
          isSticky ? 'w-[82%] md:max-w-[392px]' : 'w-[84%] md:max-w-[404px]'
        } ${
          isClosing
            ? 'bottom-[34px] sm:bottom-[44px]'
            : showBottomFlowers
            ? 'bottom-[54px] sm:bottom-[64px]'
            : 'bottom-0'
        }`}
      >
        {isChoreoStage && (
          <div
            className={`absolute -top-[16%] left-1/2 -translate-x-1/2 w-[82%] h-[62%] rounded-full pointer-events-none select-none z-0 ${roofHaloAnim}`}
            style={{
              background:
                'radial-gradient(ellipse 65% 58% at 50% 48%, rgba(255, 246, 224, 0.56) 0%, rgba(238, 206, 146, 0.24) 44%, rgba(255, 244, 216, 0) 76%)',
            }}
            aria-hidden="true"
          />
        )}
        <div className={`relative z-10 w-full ${houseAnim}`}>
          {/* Efek fokus lensa: salinan buram memudar ke rumah tajam (tanpa filter blur per frame) */}
          {isChoreoStage && isDefaultHouse && (
            <img
              src={SCENERY_ASSETS.bugisHouseSoft}
              alt=""
              aria-hidden="true"
              decoding="async"
              className={`absolute max-w-none w-[112%] h-auto left-[-6%] top-1/2 -translate-y-1/2 ${houseSoftAnim}`}
            />
          )}
          <div className={isDefaultHouse ? houseSharpAnim : ''}>
            <BugisHouse eager={isChoreoStage} className="w-full h-auto" />
          </div>
        </div>
      </div>

      {/* Kelopak bunga kedalaman DEKAT (sedikit lebih besar & agak samar melayang pelan di lapis depan) */}
      {isChoreoStage && <FallingPetals depth="near" className={`z-[7] ${ambientInAnim}`} />}

      {/* 3.1s — Lapisan 7: Hamparan bunga bawah marun penuh 100% lebar layar: wadah luar khusus entrance, <img> dalam khusus idle sway */}
      {showBottomFlowers && (
        <div
          className={`absolute bottom-0 left-0 right-0 w-full ${flowerZClass} pointer-events-none flex items-end justify-center ${bottomFlowerAnim}`}
        >
          <FloralBorder eager={isChoreoStage} />
        </div>
      )}
    </div>
  );
}

/**
 * Latar diam melayang (True Fixed Parallax) menggunakan position: sticky; top: 0; height: 100lvh; z-index: 0.
 * Dipakai pada Zona A (Wedding Event) dan Zona B (Love Story + Wedding Gift + Gift Confirm).
 */
export function StickyBackdrop({
  overlayClass = 'from-[#281214]/22 via-transparent to-[#2D1412]/10',
}: {
  overlayClass?: string;
}) {
  return (
    <div className="sticky top-0 h-[100lvh] w-full z-0 pointer-events-none overflow-clip">
      <ScenicStageLayers
        showBottomFlowers
        showBirds
        backdropVariant="sticky"
        overlayClass={overlayClass}
      />
    </div>
  );
}

export function FlyingBirds({
  className = '',
  color = '#42080D',
  dense = false,
}: {
  className?: string;
  color?: string;
  dense?: boolean;
}) {
  return (
    <div className={`pointer-events-none select-none ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 28 16"
        className="w-5 h-3.5 animate-bird-a inline-block"
        fill="none"
      >
        <path
          d="M2 11 Q8 2 14 9 Q20 2 26 11"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          className="animate-bird-wing"
        />
      </svg>
      <svg
        viewBox="0 0 24 14"
        className="w-4 h-3 animate-bird-b inline-block ml-2 -mt-2"
        fill="none"
      >
        <path
          d="M2 10 Q7 2 12 8 Q17 2 22 10"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          className="animate-bird-wing"
        />
      </svg>
      <svg
        viewBox="0 0 22 12"
        className="w-3.5 h-2.5 animate-bird-a inline-block ml-1.5 mt-1"
        style={{ animationDelay: '2.4s' }}
        fill="none"
      >
        <path
          d="M2 9 Q6.5 2 11 7.5 Q15.5 2 20 9"
          stroke={color}
          strokeWidth="1.7"
          strokeLinecap="round"
          className="animate-bird-wing"
        />
      </svg>
      <svg
        viewBox="0 0 20 12"
        className="w-3.5 h-2.5 animate-bird-b inline-block ml-1.5 -mt-3"
        style={{ animationDelay: '3.7s' }}
        fill="none"
      >
        <path
          d="M2 8.5 Q6 2.5 10 7 Q14 2.5 18 8.5"
          stroke={color}
          strokeWidth="1.6"
          strokeLinecap="round"
          className="animate-bird-wing"
        />
      </svg>
      {dense && (
        <>
          <svg
            viewBox="0 0 22 12"
            className="w-4 h-2.5 animate-bird-a inline-block ml-1 -mt-1.5"
            style={{ animationDelay: '1.3s' }}
            fill="none"
          >
            <path
              d="M2 9 Q6.5 2 11 7.5 Q15.5 2 20 9"
              stroke={color}
              strokeWidth="1.65"
              strokeLinecap="round"
              className="animate-bird-wing"
            />
          </svg>
          <svg
            viewBox="0 0 18 10"
            className="w-3 h-2 animate-bird-b inline-block ml-1 mt-0.5"
            style={{ animationDelay: '5.1s' }}
            fill="none"
          >
            <path
              d="M2 8 Q5.5 2 9 6.5 Q12.5 2 16 8"
              stroke={color}
              strokeWidth="1.6"
              strokeLinecap="round"
              className="animate-bird-wing"
            />
          </svg>
        </>
      )}
    </div>
  );
}

/**
 * Ikon Kado garis tinta marun tajam (inline SVG) untuk blok Kirim Kado tanpa gambar rusak.
 */
export function GiftBoxIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Pita kupu-kupu di puncak tutup kado */}
      <path
        d="M32 20c-3.2-6.8-12.5-9.5-14.2-4.8-1.5 4.2 5.4 6.8 14.2 5.2Z"
        stroke="var(--theme-primary)"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M32 20c3.2-6.8 12.5-9.5 14.2-4.8 1.5 4.2-5.4 6.8-14.2 5.2Z"
        stroke="var(--theme-primary)"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="20.5" r="2.2" fill="var(--theme-primary)" />
      {/* Tutup kotak kado */}
      <rect
        x="11"
        y="21"
        width="42"
        height="9"
        rx="2"
        stroke="var(--theme-primary)"
        strokeWidth="2.1"
        fill="var(--theme-primary)"
        fillOpacity="0.06"
      />
      {/* Badan kotak kado */}
      <path
        d="M15 30h34v22a2.5 2.5 0 0 1-2.5 2.5h-29A2.5 2.5 0 0 1 15 52V30Z"
        stroke="var(--theme-primary)"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Pita vertikal di tengah */}
      <path
        d="M28.5 21v33.5M35.5 21v33.5"
        stroke="var(--theme-primary)"
        strokeWidth="1.9"
      />
      {/* Detail bayangan halus */}
      <path
        d="M15 34.5h34"
        stroke="var(--theme-primary)"
        strokeWidth="1.2"
        strokeOpacity="0.45"
      />
    </svg>
  );
}

/**
 * Pembatas bunga ukiran warna tema (inline SVG) untuk Wedding Gift tanpa gambar rusak.
 */
export function FloralDividerOrnament({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 32"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Garis melengkung halus kiri & kanan */}
      <path
        d="M8 16h78c8 0 14-5 20-5s10 5 14 5"
        stroke="var(--theme-primary)"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeOpacity="0.72"
      />
      <path
        d="M252 16h-78c-8 0-14-5-20-5s-10 5-14 5"
        stroke="var(--theme-primary)"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeOpacity="0.72"
      />
      {/* Sulur daun kiri */}
      <path
        d="M86 16c-4-5-11-7-16-5 3 4 9 6 16 5Z"
        fill="var(--theme-primary)"
        fillOpacity="0.65"
      />
      <path
        d="M98 16c-3 5-9 7-14 5 3-4 8-6 14-5Z"
        fill="var(--theme-primary)"
        fillOpacity="0.52"
      />
      {/* Sulur daun kanan */}
      <path
        d="M174 16c4-5 11-7 16-5-3 4-9 6-16 5Z"
        fill="var(--theme-primary)"
        fillOpacity="0.65"
      />
      <path
        d="M162 16c3 5 9 7 14 5-3-4-8-6-14-5Z"
        fill="var(--theme-primary)"
        fillOpacity="0.52"
      />
      {/* Bunga mawar kecil & kelopak di tengah */}
      <path
        d="M130 6.5c2.2 3.2 2.2 6.4 0 9.5-2.2-3.1-2.2-6.3 0-9.5Z"
        fill="var(--theme-primary)"
      />
      <path
        d="M130 25.5c2.2-3.2 2.2-6.4 0-9.5-2.2 3.1-2.2 6.3 0 9.5Z"
        fill="var(--theme-primary)"
      />
      <path
        d="M120.5 16c3.2-2.2 6.4-2.2 9.5 0-3.1 2.2-6.3 2.2-9.5 0Z"
        fill="var(--theme-primary)"
      />
      <path
        d="M139.5 16c-3.2-2.2-6.4-2.2-9.5 0 3.1 2.2 6.3 2.2 9.5 0Z"
        fill="var(--theme-primary)"
      />
      <circle cx="130" cy="16" r="2.2" fill="var(--theme-bg-card)" stroke="var(--theme-primary)" strokeWidth="1.2" />
      <circle cx="58" cy="16" r="1.6" fill="var(--theme-primary)" fillOpacity="0.65" />
      <circle cx="202" cy="16" r="1.6" fill="var(--theme-primary)" fillOpacity="0.65" />
    </svg>
  );
}
