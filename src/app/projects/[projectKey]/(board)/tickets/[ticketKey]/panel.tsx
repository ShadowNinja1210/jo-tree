"use client";

import { ArrowLeftIcon, XIcon } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";

type Props = { projectKey: string; label: string; children: ReactNode };

/** Centred dialog on a wide screen, full screen on a phone. Closing goes back to the board. */
export function TicketPanel({ projectKey, label, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const close = () => ref.current?.close();

  useEffect(() => {
    if (ref.current?.open) return;
    ref.current?.showModal();
    ref.current?.querySelector<HTMLElement>(".panel-body")?.focus({ preventScroll: true });
  }, []);

  return (
    <dialog
      ref={ref}
      className="panel"
      aria-label={label}
      onClose={(event) => {
        // A dialog inside this one (delete) also reports closing.
        if (event.target !== ref.current) return;
        // Keep the search and filter that were on the board.
        router.push(`/projects/${projectKey}${window.location.search}`, { scroll: false });
      }}
      onClick={(event) => event.target === ref.current && close()}
    >
      <div className="panel-box">
        <button type="button" className="ghost icon panel-close" aria-label="Back to board" onClick={close}>
          <ArrowLeftIcon size={18} className="on-phone" aria-hidden />
          <XIcon size={18} className="on-desktop" aria-hidden />
        </button>
        {children}
      </div>
    </dialog>
  );
}
