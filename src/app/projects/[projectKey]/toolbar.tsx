"use client";

import { FunnelIcon, MagnifyingGlassIcon } from "@phosphor-icons/react/ssr";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { TICKET_PRIORITIES } from "@/lib/ticket-fields";
import { CreateButton } from "./create-button";

/** Puts a filter in the address, so it survives a reload and can be shared. */
export function setFilter(name: "q" | "priority", value: string) {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(name, value);
  else url.searchParams.delete(name);
  // Next.js notices this and updates useSearchParams, without asking the server.
  window.history.replaceState(null, "", url);
}

export function Toolbar({ projectKey, projectName }: { projectKey: string; projectName: string }) {
  const params = useSearchParams();
  // On a phone the two fields hide behind buttons until asked for, or in use.
  const [opened, setOpened] = useState({ q: false, priority: false });
  const show = (name: "q" | "priority") => opened[name] || params.has(name);
  const toggle = (name: "q" | "priority") => {
    if (show(name)) setFilter(name, "");
    setOpened({ ...opened, [name]: !show(name) });
  };

  return (
    <div className={`toolbar${show("q") ? " show-q" : ""}${show("priority") ? " show-priority" : ""}`}>
      <span className="toggles">
        <button type="button" className="ghost icon" aria-label="Search" aria-expanded={show("q")} onClick={() => toggle("q")}>
          <MagnifyingGlassIcon size={20} aria-hidden />
        </button>
        <button type="button" className="ghost icon" aria-label="Filter" aria-expanded={show("priority")} onClick={() => toggle("priority")}>
          <FunnelIcon size={20} aria-hidden />
        </button>
      </span>
      <label className="search">
        <MagnifyingGlassIcon size={16} aria-hidden />
        <input
          type="search"
          aria-label="Search tickets"
          data-shortcut="search"
          placeholder="Search tickets"
          value={params.get("q") ?? ""}
          onChange={(event) => setFilter("q", event.target.value)}
          onKeyDown={(event) => event.key === "Escape" && event.currentTarget.blur()}
        />
        <kbd className="on-desktop">/</kbd>
      </label>
      <select
        aria-label="Filter by priority"
        value={params.get("priority") ?? ""}
        onChange={(event) => setFilter("priority", event.target.value)}
      >
        <option value="">Any priority</option>
        {TICKET_PRIORITIES.map((priority) => (
          <option key={priority} value={priority}>
            {priority[0].toUpperCase() + priority.slice(1)}
          </option>
        ))}
      </select>
      <CreateButton projectKey={projectKey} projectName={projectName} shortcut />
    </div>
  );
}
