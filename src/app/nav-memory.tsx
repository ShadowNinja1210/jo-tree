"use client";

import { useEffect } from "react";
import type { NavProject } from "./shell";

// The project list last shown, so the sidebar can stay while the next page loads.
// Filled only in the browser, after a page has drawn.
let remembered: NavProject[] | undefined;

export const rememberedProjects = () => remembered;

export function RememberNav({ projects }: { projects: NavProject[] }) {
  useEffect(() => {
    remembered = projects;
  }, [projects]);
  return null;
}
