"use client";

import { WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { PlainFrame } from "./plain-frame";

export default function PageError({ reset }: { reset: () => void }) {
  const router = useRouter();
  // Ask the server again, then clear the error.
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return (
    <PlainFrame>
      <title>Could not load | JoTree</title>
      <main className="blank">
        <WarningCircleIcon size={40} className="down" aria-hidden />
        <h1 role="alert">Could not load this page</h1>
        <p>Nothing was changed. Check your connection, then try again.</p>
        <button type="button" className="primary" onClick={retry}>
          Try again
        </button>
      </main>
    </PlainFrame>
  );
}
