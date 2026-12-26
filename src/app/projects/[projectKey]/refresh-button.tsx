"use client";

import { ArrowsClockwiseIcon } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { notify } from "./toast";

// Switching back and forth quickly should not ask the server every time.
const WAIT_MS = 5000;

/**
 * Fetches the page's tickets again, for changes made in another browser or through MCP.
 * With `auto`, it also does so by itself when you come back to the window.
 */
export function RefreshButton({ auto, className }: { auto?: boolean; className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const last = useRef(0);
  // Set by a press, so that the answer is given once the tickets have arrived.
  const asked = useRef(false);

  useEffect(() => {
    if (pending || !asked.current) return;
    asked.current = false;
    notify({ text: "Up to date" });
  }, [pending]);

  useEffect(() => {
    if (!auto) return;
    last.current = Date.now(); // the page has just loaded
    function back() {
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      if (Date.now() - last.current < WAIT_MS) return;
      last.current = Date.now();
      router.refresh();
    }
    // `focus` covers windows side by side, where the tab never becomes hidden.
    window.addEventListener("focus", back);
    document.addEventListener("visibilitychange", back);
    return () => {
      window.removeEventListener("focus", back);
      document.removeEventListener("visibilitychange", back);
    };
  }, [auto, router]);

  return (
    <span className={className ? `refresh ${className}` : "refresh"}>
      <button
        type="button"
        className="ghost icon"
        aria-label="Refresh"
        title="Refresh"
        aria-busy={pending}
        onClick={() => {
          if (!navigator.onLine) return notify({ text: "You are offline" });
          last.current = Date.now();
          asked.current = true;
          start(() => router.refresh());
        }}
      >
        <ArrowsClockwiseIcon size={20} className={pending ? "spinning" : undefined} aria-hidden />
      </button>
    </span>
  );
}
