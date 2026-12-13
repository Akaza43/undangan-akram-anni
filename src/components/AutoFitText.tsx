import { useLayoutEffect, useRef, useState } from 'react';

interface AutoFitTextProps {
  text: string;
  maxFontSize: number;
  minFontSize?: number;
  safetyPadding?: number;
  className?: string;
  as?: 'span' | 'h1' | 'h2' | 'p' | 'div';
  ariaLabel?: string;
}

/**
 * Komponen tipografi pintar yang otomatis mengukur lebar kontainer & font terpasang,
 * lalu menyesuaikan ukuran font secara presisi agar nama panjang tidak pernah keluar bingkai.
 */
export function AutoFitText({
  text,
  maxFontSize,
  minFontSize = 14,
  safetyPadding = 6,
  className = '',
  as: Tag = 'span',
  ariaLabel,
}: AutoFitTextProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLElement | null>(null);
  const [fontSize, setFontSize] = useState<number>(maxFontSize);
  const [allowWrap, setAllowWrap] = useState<boolean>(false);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const textEl = textRef.current;
    if (!container || !textEl) return;

    let cancelled = false;

    const fit = () => {
      if (cancelled) return;
      const available = container.clientWidth - safetyPadding;
      if (available <= 0) return;

      // Pastikan pengukuran selalu dilakukan dalam mode satu baris terlebih dahulu
      textEl.style.whiteSpace = 'nowrap';

      let low = minFontSize;
      let high = maxFontSize;
      let best = minFontSize;

      // Binary search presisi 0.5px untuk menemukan ukuran terbesar yang muat rapi
      for (let i = 0; i < 12; i++) {
        const mid = (low + high) / 2;
        textEl.style.fontSize = `${mid}px`;
        const measured = Math.max(
          textEl.scrollWidth,
          textEl.getBoundingClientRect().width
        );
        if (measured <= available) {
          best = mid;
          low = mid;
        } else {
          high = mid;
        }
      }

      const finalSize = Math.floor(best * 2) / 2;
      textEl.style.fontSize = `${finalSize}px`;

      const finalWidth = Math.max(
        textEl.scrollWidth,
        textEl.getBoundingClientRect().width
      );
      const shouldWrap = finalWidth > available && finalSize <= minFontSize;
      textEl.style.whiteSpace = shouldWrap ? 'normal' : 'nowrap';

      setAllowWrap(shouldWrap);
      setFontSize(finalSize);
    };

    fit();

    const ro = new ResizeObserver(() => {
      fit();
    });
    ro.observe(container);

    // Ukur ulang segera setelah webfont (Great Vibes / Playfair / Cormorant) selesai dimuat
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        fit();
      });
    }

    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [text, maxFontSize, minFontSize, safetyPadding]);

  return (
    <div
      ref={containerRef}
      className="w-full min-w-0 flex items-center justify-center overflow-hidden"
    >
      <Tag
        ref={textRef as never}
        aria-label={ariaLabel}
        style={{ fontSize: `${fontSize}px` }}
        className={`inline-block max-w-full text-center ${
          allowWrap ? 'whitespace-normal text-balance' : 'whitespace-nowrap'
        } ${className}`}
      >
        {text}
      </Tag>
    </div>
  );
}
