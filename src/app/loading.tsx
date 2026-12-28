"use client";

import { usePathname } from "next/navigation";
import { PlainFrame } from "./plain-frame";
import { BoardSkeleton, ProjectHeadSkeleton, ProjectsSkeleton, SettingsSkeleton, ShellSkeleton } from "./screens";

/** Stands in for a whole page, in the shape of the one being opened. */
export default function Loading() {
  const path = usePathname();
  const [, section, key, page] = path.split("/");

  if (path === "/") {
    return (
      <ShellSkeleton>
        <ProjectsSkeleton />
      </ShellSkeleton>
    );
  }
  if (section !== "projects" || !key) return <PlainFrame>{null}</PlainFrame>;

  const onSettings = page === "settings";
  return (
    <ShellSkeleton current={key.toUpperCase()}>
      <ProjectHeadSkeleton onSettings={onSettings} />
      {onSettings ? <SettingsSkeleton /> : <BoardSkeleton />}
    </ShellSkeleton>
  );
}
