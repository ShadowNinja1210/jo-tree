"use client";

import { CaretRightIcon } from "@phosphor-icons/react/ssr";
import { type ReactNode, useSyncExternalStore } from "react";

type Props = { name: string; place: "nav" | "page"; count: number; className: string; children: ReactNode };

// Which groups are closed is kept in this browser. Every group starts open.
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
function read(key: string) {
  try {
    return localStorage.getItem(key) === "closed";
  } catch {
    return false; // storage is switched off
  }
}

/** One group of projects that opens and closes on its own, leaving the others as they are. */
export function ProjectGroup({ name, place, count, className, children }: Props) {
  const key = `jotree:group:${place}:${name}`;
  const closed = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => false,
  );

  return (
    <details
      className={`project-group ${className}`}
      open={!closed}
      onToggle={(event) => {
        try {
          if (event.currentTarget.open) localStorage.removeItem(key);
          else localStorage.setItem(key, "closed");
        } catch {
          // Without storage the group still opens and closes; it is only not remembered.
        }
        listeners.forEach((listener) => listener());
      }}
    >
      <summary>
        <CaretRightIcon size={14} weight="bold" aria-hidden />
        <span className="name">{name}</span>
        <span className="total">{count === 1 ? "1 project" : `${count} projects`}</span>
      </summary>
      {children}
    </details>
  );
}
