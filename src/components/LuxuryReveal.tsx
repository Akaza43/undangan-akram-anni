import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export type LuxuryRevealVariant =
  | 'curtain-unmask'
  | 'curtain-unmask-x'
  | 'royal-arch-unveil'
  | 'silk-iris-bloom'
  | 'velvet-curtain-split'
  | 'kinetic-blur-rise'
  | 'rise-settle'
  | 'slide-left-tilt'
  | 'slide-right-tilt'
  | 'flip-3d-left'
  | 'flip-3d-right'
  | 'gold-line-draw'
  | 'timeline-draw'
  | 'monogram-bloom'
  | 'ampersand-bloom'
  | 'date-pop'
  | 'card-flip-pop'
  | 'diagonal-left'
  | 'diagonal-right'
  | 'photo-zoom-settle'
  | 'tracking-expand';

interface LuxuryRevealProps {
  children: ReactNode;
  variant?: LuxuryRevealVariant;
  delayMs?: number;
  durationMs?: number;
  className?: string;
  /**
   * Optional controlled visibility (e.g., for Cover Gate entrance or Hero video end reveal).
   * When omitted, IntersectionObserver + scroll/rect safety check triggers automatically.
   */
  active?: boolean;
  /**
   * Optional viewport threshold for IntersectionObserver (defaults to 0.01).
   */
  threshold?: number;
}

const SLIDE_CLIP_VARIANTS = new Set<LuxuryRevealVariant>([
  'slide-left-tilt',
  'slide-right-tilt',
  'diagonal-left',
  'diagonal-right',
]);

function getHiddenTransform(variant: LuxuryRevealVariant): string {
  switch (variant) {
    case 'curtain-unmask':
      return 'translate3d(0, 26px, 0) scale3d(0.96, 0.96, 1)';
    case 'curtain-unmask-x':
      return 'translate3d(0, 12px, 0) scale3d(0.94, 0.96, 1)';
    case 'royal-arch-unveil':
      return 'translate3d(0, 22px, 0) scale3d(0.94, 0.94, 1)';
    case 'silk-iris-bloom':
      return 'scale3d(1.08, 1.08, 1)';
    case 'velvet-curtain-split':
      return 'scale3d(0.96, 1.02, 1)';
    case 'kinetic-blur-rise':
      return 'translate3d(0, 30px, 0) scale3d(0.95, 0.95, 1)';
    case 'rise-settle':
      return 'translate3d(0, 28px, 0) scale3d(0.97, 0.97, 1)';
    case 'slide-left-tilt':
      return 'translate3d(-44px, 16px, 0) rotate(-3deg) scale3d(0.95, 0.95, 1)';
    case 'slide-right-tilt':
      return 'translate3d(44px, 16px, 0) rotate(3deg) scale3d(0.95, 0.95, 1)';
    case 'flip-3d-left':
      return 'perspective(950px) rotateY(-16deg) translate3d(-28px, 16px, 0) scale3d(0.93, 0.93, 1)';
    case 'flip-3d-right':
      return 'perspective(950px) rotateY(16deg) translate3d(28px, 16px, 0) scale3d(0.93, 0.93, 1)';
    case 'gold-line-draw':
      return 'translate3d(0, 0, 0) scale3d(0.04, 1, 1)';
    case 'timeline-draw':
      return 'translate3d(0, 0, 0) scale3d(1, 0, 1)';
    case 'monogram-bloom':
      return 'translate3d(0, 14px, 0) rotate(-8deg) scale3d(0.65, 0.65, 1)';
    case 'ampersand-bloom':
      return 'rotate(-20deg) scale3d(0.48, 0.48, 1)';
    case 'date-pop':
      return 'translate3d(0, -10px, 0) scale3d(1.36, 1.36, 1)';
    case 'card-flip-pop':
      return 'perspective(850px) rotateX(22deg) translate3d(0, 24px, 0) scale3d(0.9, 0.9, 1)';
    case 'diagonal-left':
      return 'translate3d(-38px, 28px, 0) rotate(-2.2deg) scale3d(0.94, 0.94, 1)';
    case 'diagonal-right':
      return 'translate3d(38px, 28px, 0) rotate(2.2deg) scale3d(0.94, 0.94, 1)';
    case 'photo-zoom-settle':
      return 'translate3d(0, -1.2%, 0) scale3d(1.12, 1.12, 1)';
    case 'tracking-expand':
      return 'translate3d(0, 16px, 0) scale3d(1.15, 0.9, 1)';
    default:
      return 'translate3d(0, 24px, 0)';
  }
}

function getVisibleTransform(variant: LuxuryRevealVariant): string {
  if (variant === 'card-flip-pop') {
    return 'perspective(850px) rotateX(0deg) translate3d(0, 0, 0) scale3d(1, 1, 1)';
  }
  if (variant === 'flip-3d-left' || variant === 'flip-3d-right') {
    return 'perspective(950px) rotateY(0deg) translate3d(0, 0, 0) scale3d(1, 1, 1)';
  }
  if (
    variant === 'ampersand-bloom' ||
    variant === 'monogram-bloom' ||
    variant === 'slide-left-tilt' ||
    variant === 'slide-right-tilt' ||
    variant === 'diagonal-left' ||
    variant === 'diagonal-right'
  ) {
    return 'translate3d(0, 0, 0) rotate(0deg) scale3d(1, 1, 1)';
  }
  return 'translate3d(0, 0, 0) scale3d(1, 1, 1)';
}

function getDefaultDuration(variant: LuxuryRevealVariant): number {
  switch (variant) {
    case 'photo-zoom-settle':
      return 1800;
    case 'royal-arch-unveil':
    case 'silk-iris-bloom':
      return 1080;
    case 'timeline-draw':
      return 1150;
    case 'curtain-unmask':
    case 'curtain-unmask-x':
    case 'velvet-curtain-split':
      return 920;
    case 'gold-line-draw':
    case 'monogram-bloom':
    case 'ampersand-bloom':
      return 880;
    case 'flip-3d-left':
    case 'flip-3d-right':
    case 'slide-left-tilt':
    case 'slide-right-tilt':
      return 860;
    case 'date-pop':
      return 720;
    case 'card-flip-pop':
      return 780;
    case 'kinetic-blur-rise':
    case 'tracking-expand':
      return 840;
    default:
      return 780;
  }
}

function getEasingCurve(variant: LuxuryRevealVariant): string {
  if (
    variant === 'monogram-bloom' ||
    variant === 'ampersand-bloom' ||
    variant === 'date-pop' ||
    variant === 'card-flip-pop'
  ) {
    return 'cubic-bezier(0.18, 1.24, 0.32, 1)';
  }
  return 'cubic-bezier(0.16, 1, 0.3, 1)';
}

/**
 * Cinematic 60fps Luxury Choreography Reveal Component
 * - Guarantees zero stuck-invisible elements via a low-threshold IntersectionObserver
 * - Features varied royal unmasks, 3D perspective card swings, iris blooms, kinetic typography & Ken Burns settles
 * - Animates only transform/opacity (GPU friendly) and drops will-change after settling
 */
export function LuxuryReveal({
  children,
  variant = 'rise-settle',
  delayMs = 0,
  durationMs,
  className = '',
  active,
  threshold = 0.01,
}: LuxuryRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [prefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const isControlled = typeof active === 'boolean';
  const [observedVisible, setObservedVisible] = useState<boolean>(prefersReducedMotion);
  const isVisible = prefersReducedMotion ? true : isControlled ? active : observedVisible;
  const [hasSettled, setHasSettled] = useState<boolean>(prefersReducedMotion);

  const effectiveDuration = durationMs ?? getDefaultDuration(variant);

  useEffect(() => {
    if (prefersReducedMotion || isControlled || observedVisible) return;
    const node = ref.current;
    if (!node) return;

    // One IntersectionObserver per element (no per-element scroll listeners, which made
    // scrolling stutter on low-end phones when dozens of reveals were on the page).
    if (typeof IntersectionObserver === 'undefined') {
      setObservedVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setObservedVisible(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: '120px 0px 120px 0px' }
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, [isControlled, observedVisible, prefersReducedMotion, threshold]);

  // Reset will-change: auto & strip clip-path/blur after transition completes
  useEffect(() => {
    if (prefersReducedMotion) {
      setHasSettled(true);
      return;
    }
    if (!isVisible) {
      setHasSettled(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setHasSettled(true);
    }, effectiveDuration + delayMs + 100);
    return () => window.clearTimeout(timer);
  }, [delayMs, effectiveDuration, isVisible, prefersReducedMotion]);

  const hiddenOpacity = variant === 'photo-zoom-settle' ? 0.85 : 0;

  // Only opacity + transform are animated: both run on the phone's graphics chip, so the
  // reveal stays smooth even on budget Android phones (blur & clip-path animations were
  // repainting every frame and caused stutter).
  const isAnimating = isVisible && !hasSettled;

  const getTransformOrigin = () => {
    if (variant === 'timeline-draw') return 'top center';
    if (
      variant === 'gold-line-draw' ||
      variant === 'ampersand-bloom' ||
      variant === 'monogram-bloom' ||
      variant === 'date-pop' ||
      variant === 'tracking-expand'
    ) {
      return 'center center';
    }
    if (variant === 'flip-3d-left') return 'left center';
    if (variant === 'flip-3d-right') return 'right center';
    return undefined;
  };

  const motionStyle: CSSProperties = prefersReducedMotion
    ? {
        opacity: 1,
        transform: 'none',
        willChange: 'auto',
      }
    : hasSettled
      ? {
          opacity: 1,
          transform: 'none',
          willChange: 'auto',
        }
      : {
          opacity: isVisible ? 1 : hiddenOpacity,
          transform: isVisible ? getVisibleTransform(variant) : getHiddenTransform(variant),
          transitionProperty: 'transform, opacity',
          transitionDuration: `${effectiveDuration}ms`,
          transitionDelay: delayMs > 0 ? `${delayMs}ms` : '0ms',
          transitionTimingFunction: getEasingCurve(variant),
          transformOrigin: getTransformOrigin(),
          willChange: isAnimating ? 'transform, opacity' : 'auto',
        };

  const innerElement = (
    <div
      ref={ref}
      style={motionStyle}
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget && isVisible) {
          setHasSettled(true);
        }
      }}
      className={SLIDE_CLIP_VARIANTS.has(variant) ? '' : className}
    >
      {children}
    </div>
  );

  if (SLIDE_CLIP_VARIANTS.has(variant)) {
    return <div className={`overflow-x-clip ${className}`}>{innerElement}</div>;
  }

  return innerElement;
}
