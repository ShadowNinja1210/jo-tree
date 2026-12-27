"use client";

import { createContext, type ReactNode, useContext, useMemo } from "react";
import { stageHint, stageName, type StageNames, type TicketStatus } from "@/lib/ticket-fields";

const Names = createContext<StageNames>({});

/** Gives everything on a project's pages that project's column names. */
export function StageNamesProvider({ names, children }: { names: StageNames; children: ReactNode }) {
  return <Names value={names}>{children}</Names>;
}

export function useStages() {
  const names = useContext(Names);
  return useMemo(
    () => ({
      name: (status: TicketStatus) => stageName(status, names),
      hint: (status: TicketStatus) => stageHint(status, names),
    }),
    [names],
  );
}
