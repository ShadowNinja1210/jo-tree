"use client";

import { GearIcon, KanbanIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useSearchParams, useSelectedLayoutSegment } from "next/navigation";
import { RefreshButton } from "./refresh-button";
import { clearFilters, Filters } from "./toolbar";

/** Board and Settings, with the board's filters beside them. Wide screens only. */
export function ProjectTabs({ projectKey }: { projectKey: string }) {
  const onSettings = useSelectedLayoutSegment() === "settings";
  const params = useSearchParams();
  const search = params.size ? `?${params}` : "";
  const filtering = ["q", "priority", "type"].some((name) => params.get(name)?.trim());

  return (
    <div className="project-tabs on-desktop">
      <nav aria-label="Project">
        <Link href={`/projects/${projectKey}${search}`} aria-current={onSettings ? undefined : "page"}>
          <KanbanIcon size={16} aria-hidden />
          Board
        </Link>
        <Link href={`/projects/${projectKey}/settings`} aria-current={onSettings ? "page" : undefined}>
          <GearIcon size={16} aria-hidden />
          Settings
        </Link>
      </nav>
      {!onSettings && (
        <Filters>
          {filtering && (
            <button type="button" className="ghost" onClick={clearFilters}>
              Clear
            </button>
          )}
          <RefreshButton />
        </Filters>
      )}
    </div>
  );
}
