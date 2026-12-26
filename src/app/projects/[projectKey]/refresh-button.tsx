"use client";

import { ArrowsClockwiseIcon } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

// Switching back and forth quickly should not ask the server every time.
const WAIT_MS = 5000;

/**
 * Fetches the page's tickets again, for changes made in another browser or through MCP.
 * It also does so by itself when you come back to the window.
 */
export function RefreshButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const last = useRef(0);

  useEffect(() => {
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
  }, [router]);

  return (
    <span className="refresh">
      <button
        type="button"
        className="ghost icon"
        aria-label="Refresh"
        title="Refresh"
        aria-busy={pending}
        onClick={() => {
          last.current = Date.now();
          start(() => router.refresh());
        }}
      >
        <ArrowsClockwiseIcon size={20} className={pending ? "spinning" : undefined} aria-hidden />
      </button>
    </span>
  );
}
