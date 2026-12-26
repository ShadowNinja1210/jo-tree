"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** A small dialog over the board, for a ticket that was deleted or never existed. */
export default function NotFound() {
  const { projectKey, ticketKey } = useParams<{ projectKey: string; ticketKey: string }>();
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="missing-ticket"
      onClose={() => router.push(`/projects/${projectKey}`, { scroll: false })}
      onClick={(event) => event.target === ref.current && close()}
    >
      <div className="sheet-body gone">
        <h2 id="missing-ticket">{ticketKey.toUpperCase()} does not exist</h2>
        <p className="hint">It may have been deleted, or the number is wrong.</p>
        <div className="buttons">
          <button type="button" onClick={close}>
            Back to board
          </button>
        </div>
      </div>
    </dialog>
  );
}
