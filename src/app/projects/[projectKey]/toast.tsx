"use client";

import { useEffect, useState } from "react";

export type Notice = { id: number; text: string; action: string; run: () => void };

/** Stays while the pointer or the focus is on it, so there is time to reach Undo. */
export function Toast({ notice, dismiss }: { notice?: Notice; dismiss: () => void }) {
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!notice || held) return;
    const timer = setTimeout(dismiss, 6000);
    return () => clearTimeout(timer);
  }, [notice, held, dismiss]);

  // The live region is always there, so screen readers hear what appears in it.
  return (
    <div className="toasts" role="status">
      {notice && (
        <div
          key={notice.id}
          className="toast"
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => {
              setHeld(false);
              dismiss();
              notice.run();
            }}
          >
            {notice.action}
          </button>
        </div>
      )}
    </div>
  );
}
