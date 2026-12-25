"use client";

import { FunnelIcon, MagnifyingGlassIcon } from "@phosphor-icons/react/ssr";
import { useRouter, useSearchParams, useSelectedLayoutSegment } from "next/navigation";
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

export function PriorityFilter() {
  const params = useSearchParams();

  return (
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
  );
}

/** Search and Create in the top bar. */
export function Toolbar({ projectKey, projectName }: { projectKey: string; projectName: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const onSettings = useSelectedLayoutSegment() === "settings";
  // On a phone the two fields hide behind buttons until asked for, or in use.
  const [opened, setOpened] = useState({ q: false, priority: false });
  const show = (name: "q" | "priority") => opened[name] || params.has(name);
  const toggle = (name: "q" | "priority") => {
    if (show(name)) setFilter(name, "");
    setOpened({ ...opened, [name]: !show(name) });
  };
  // Searching from the settings goes to the board, where the results are.
  const search = (value: string) => {
    if (onSettings) router.push(`/projects/${projectKey}?q=${encodeURIComponent(value)}`);
    else setFilter("q", value);
  };

  return (
    <div className={`toolbar${show("q") ? " show-q" : ""}${show("priority") ? " show-priority" : ""}`}>
      <span className="toggles">
        <button type="button" className="ghost icon" aria-label="Search" aria-expanded={show("q")} onClick={() => toggle("q")}>
          <MagnifyingGlassIcon size={20} aria-hidden />
        </button>
        {!onSettings && (
          <button type="button" className="ghost icon" aria-label="Filter" aria-expanded={show("priority")} onClick={() => toggle("priority")}>
            <FunnelIcon size={20} aria-hidden />
          </button>
        )}
      </span>
      <label className="search">
        <MagnifyingGlassIcon size={16} aria-hidden />
        <input
          type="search"
          aria-label="Search tickets"
          data-shortcut="search"
          placeholder="Search tickets"
          value={params.get("q") ?? ""}
          onChange={(event) => search(event.target.value)}
          onKeyDown={(event) => event.key === "Escape" && event.currentTarget.blur()}
        />
        <kbd className="on-desktop">/</kbd>
      </label>
      <CreateButton projectKey={projectKey} projectName={projectName} shortcut />
      <span className="on-phone phone-filter">
        <PriorityFilter />
      </span>
    </div>
  );
}
