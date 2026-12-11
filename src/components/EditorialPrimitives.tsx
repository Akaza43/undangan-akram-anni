import { CheckCircle2, AlertCircle } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  type?: 'success' | 'error';
}

/**
 * Lightweight Theme-Aware Toast Notification Banner.
 * Shared across the main invitation shell and AdminDashboard.
 */
export function ToastBanner({
  toast,
  raised = false,
}: {
  toast: ToastMessage | null;
  /** Lift the toast above a sticky bottom bar / floating button so it never covers them. */
  raised?: boolean;
}) {
  if (!toast) return null;

  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className={`toast-banner-in fixed ${raised ? 'bottom-24' : 'bottom-6'} left-1/2 z-[75] w-[calc(100%-32px)] max-w-[390px] pointer-events-none flex justify-center`}
    >
      <div
        className="px-4 py-3 rounded-xl border shadow-[0_14px_34px_rgba(0,0,0,0.55)] flex items-center gap-2.5 text-xs font-sans font-medium text-[var(--theme-text-light)]"
        style={{
          backgroundColor:
            toast.type === 'error'
              ? 'var(--theme-bg-deep)'
              : 'var(--theme-bg-mid)',
          borderColor: 'rgba(var(--theme-accent-1-rgb), 0.8)',
        }}
      >
        {toast.type === 'error' ? (
          <AlertCircle className="w-4 h-4 text-[var(--theme-accent-2)] shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-[var(--theme-accent-2)] shrink-0" />
        )}
        <span className="leading-snug">{toast.text}</span>
      </div>
    </div>
  );
}
