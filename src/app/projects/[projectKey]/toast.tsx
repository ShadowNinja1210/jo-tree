"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { TicketStatus } from "@/lib/ticket-fields";

export type Notice = {
  id: number;
  text: string;
  action?: string;
  run?: () => void;
  /** Set when a ticket was just added to this column. */
  added?: TicketStatus;
};

const EVENT = "jotree-notice";

/** Any part of the page can raise a toast; the newest one replaces the last. */
export function notify(notice: Omit<Notice, "id">) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { ...notice, id: Date.now() } }));
}

export function onNotice(listen: (notice: Notice) => void) {
  const handle = (event: Event) => listen((event as CustomEvent<Notice>).detail);
  window.addEventListener(EVENT, handle);
  return () => window.removeEventListener(EVENT, handle);
}

/** Stays while the pointer or the focus is on it, so there is time to reach Undo. */
export function Toaster() {
  const [notice, setNotice] = useState<Notice>();
  const [held, setHeld] = useState(false);
  const dismiss = useCallback(() => {
    setHeld(false);
    setNotice(undefined);
  }, []);
  const deleted = useSearchParams().get("deleted");

  useEffect(() => onNotice(setNotice), []);

  // Deleting redirects, so the address says which ticket or project went.
  useEffect(() => {
    if (!deleted || !/^[A-Z0-9]+(-\d+)?$/.test(deleted)) return;
    notify({ text: `${deleted} deleted` });
    const url = new URL(window.location.href);
    url.searchParams.delete("deleted");
    window.history.replaceState(null, "", url);
  }, [deleted]);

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
          {notice.action && (
            <button
              type="button"
              onClick={() => {
                dismiss();
                notice.run?.();
              }}
            >
              {notice.action}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
