"use client";

import { MagnifyingGlassIcon } from "@phosphor-icons/react/ssr";
import { useRouter, useSearchParams, useSelectedLayoutSegment } from "next/navigation";
import { type ReactNode, useState } from "react";
import { PriorityPick, priorityOptions } from "@/app/priority";
import { typeName } from "@/app/ticket-type";
import { TICKET_TYPES } from "@/lib/ticket-fields";
import { CreateButton } from "./create-button";
import { RefreshButton } from "./refresh-button";

/** Puts a filter in the address, so it survives a reload and can be shared. */
export function setFilter(name: "q" | "priority" | "type", value: string) {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(name, value);
  else url.searchParams.delete(name);
  // Next.js notices this and updates useSearchParams, without asking the server.
  window.history.replaceState(null, "", url);
}

function Filter({ name }: { name: "priority" | "type" }) {
  const params = useSearchParams();
  const chosen = params.get(name) ?? "";
  const select = (
    <select
      className={chosen ? "on" : undefined}
      aria-label={`Filter by ${name}`}
      value={chosen}
      onChange={(event) => setFilter(name, event.target.value)}
    >
      <option value="">Any {name}</option>
      {name === "priority"
        ? priorityOptions
        : TICKET_TYPES.map((type) => (
            <option key={type} value={type}>
              {typeName(type)}
            </option>
          ))}
    </select>
  );
  return name === "priority" ? <PriorityPick chosen={chosen}>{select}</PriorityPick> : select;
}

export function clearFilters() {
  setFilter("q", "");
  setFilter("priority", "");
  setFilter("type", "");
}

/** The board's priority and type filters, side by side, after anything passed in. */
export function Filters({ children }: { children?: ReactNode }) {
  return (
    <div className="filters">
      {children}
      <Filter name="priority" />
      <Filter name="type" />
    </div>
  );
}

/** Search and Create in the top bar. */
export function Toolbar({ projectKey, projectName }: { projectKey: string; projectName: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const onSettings = useSelectedLayoutSegment() === "settings";
  // On a phone search and filter hide behind one button until asked for, or in use.
  const [opened, setOpened] = useState(false);
  const shown = opened || ["q", "priority", "type"].some((name) => params.has(name));
  const toggle = () => {
    if (shown) clearFilters();
    setOpened(!shown);
  };
  // Searching from the settings goes to the board, where the results are.
  const search = (value: string) => {
    if (onSettings) router.push(`/projects/${projectKey}?q=${encodeURIComponent(value)}`);
    else setFilter("q", value);
  };

  return (
    <div className={`toolbar${shown ? " show-find" : ""}`}>
      <span className="toggles">
        <button
          type="button"
          className="ghost icon"
          aria-label={onSettings ? "Search" : "Search and filter"}
          aria-expanded={shown}
          onClick={toggle}
        >
          <MagnifyingGlassIcon size={22} aria-hidden />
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
          onChange={(event) => search(event.target.value)}
          onKeyDown={(event) => event.key === "Escape" && event.currentTarget.blur()}
        />
        <kbd className="on-desktop">/</kbd>
      </label>
      <CreateButton projectKey={projectKey} projectName={projectName} shortcut />
      <RefreshButton auto className="on-phone" />
      {!onSettings && (
        <span className="on-phone phone-filter">
          <Filters />
        </span>
      )}
    </div>
  );
}
