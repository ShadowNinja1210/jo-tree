"use client";

import { CheckIcon, CopyIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";

/** Copies the key, ready to start a commit message with. */
export function CopyKey({ ticketKey }: { ticketKey: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(ticketKey);
    } catch {
      return; // the browser refused; the key is right beside the button
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      <button type="button" className="ghost icon copy" aria-label="Copy ticket key" onClick={copy}>
        {copied ? <CheckIcon size={18} aria-hidden /> : <CopyIcon size={18} aria-hidden />}
      </button>
      <span role="status" className="sr-only">
        {copied ? `${ticketKey} copied` : ""}
      </span>
    </>
  );
}
