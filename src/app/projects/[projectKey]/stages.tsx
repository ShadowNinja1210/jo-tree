"use client";

import { createContext, type ReactNode, useContext, useMemo } from "react";
import { DEFAULT_STAGES, type StageNames, stageWords, type TicketStatus } from "@/lib/ticket-fields";

type Project = { stages: readonly TicketStatus[]; names: StageNames; treeNames: boolean };

const Stages = createContext<Project>({ stages: DEFAULT_STAGES, names: {}, treeNames: true });

/** Gives everything on a project's pages its stages, in its order, and what it calls them. */
export function StagesProvider({ children, ...project }: Project & { children: ReactNode }) {
  return <Stages value={project}>{children}</Stages>;
}

export function useStages() {
  const { stages, names, treeNames } = useContext(Stages);
  return useMemo(() => stageWords({ stages, stageNames: names, treeNames }), [stages, names, treeNames]);
}
