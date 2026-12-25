"use client";

import { CheckIcon, LinkIcon } from "@phosphor-icons/react/ssr";
import { useState } from "react";

export function CopyLink() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    // The ticket's own address, without the board's search and filter.
    try {
      await navigator.clipboard.writeText(window.location.origin + window.location.pathname);
    } catch {
      return; // the browser refused; the address bar still has it
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      <button type="button" className="ghost icon copy on-desktop" aria-label="Copy link" onClick={copy}>
        {copied ? <CheckIcon size={18} aria-hidden /> : <LinkIcon size={18} aria-hidden />}
      </button>
      <span role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
    </>
  );
}
