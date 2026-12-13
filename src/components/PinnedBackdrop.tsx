import type { ReactNode } from 'react';

/**
 * Latar yang terkunci 1:1 ke layar selama seksinya lewat (parallax RSVP & Ucapan Doa).
 * Rel-nya 1 layar lebih panjang di atas dan bawah induk, dan kelebihannya dipotong oleh
 * `.pinned-window` (overflow: clip). Hasilnya identik dengan `position: fixed` + `clip-path`,
 * tetapi tidak memakai kombinasi yang sering membuat foto berkedip / hitam di HP.
 */
export function PinnedBackdrop({ children }: { children: ReactNode }) {
  return (
    <div className="pinned-rail" aria-hidden="true">
      <div className="pinned-view">{children}</div>
    </div>
  );
}
