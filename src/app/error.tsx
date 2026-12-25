"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";

export default function PageError({ reset }: { reset: () => void }) {
  const router = useRouter();
  // Ask the server again, then clear the error.
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return (
    <main className="empty">
      <p role="alert" className="down">
        The page could not load.
      </p>
      <p className="hint">Nothing was changed.</p>
      <button type="button" className="primary" onClick={retry}>
        Try again
      </button>
    </main>
  );
}
