import { type RefObject, useEffect, useState } from 'react';

/** True selama elemen berada di layar (atau dalam jarak `rootMargin` darinya). */
export function useInView(ref: RefObject<Element | null>, rootMargin = '0px'): boolean {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => setInView(entries[entries.length - 1].isIntersecting),
      { rootMargin }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return inView;
}

/**
 * Satu pengamat untuk seluruh halaman tamu:
 * - `data-paused`: seksi di luar layar, semua animasi CSS di dalamnya dijeda.
 * - `data-far`: elemen `.rest-when-far` lebih dari 1 layar jauhnya, isinya berhenti digambar.
 * Atribut ditulis langsung ke DOM sehingga tidak memicu render ulang React saat scroll.
 */
export function useOffscreenSaver(rootRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const pauseObserver = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          target.toggleAttribute('data-paused', !isIntersecting);
        }
      },
      { rootMargin: '12% 0px' }
    );
    const farObserver = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          target.toggleAttribute('data-far', !isIntersecting);
        }
      },
      { rootMargin: '100% 0px' }
    );

    root.querySelectorAll('section').forEach((el) => pauseObserver.observe(el));
    root.querySelectorAll('.rest-when-far').forEach((el) => farObserver.observe(el));

    return () => {
      pauseObserver.disconnect();
      farObserver.disconnect();
    };
  }, [rootRef]);
}
