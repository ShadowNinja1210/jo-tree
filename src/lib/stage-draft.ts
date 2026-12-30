// What Settings holds about a project's stages until Save is pressed (JT-53).
import { type StageNames, TICKET_STATUSES, type TicketStatus } from "@/lib/ticket-fields";

export type StageDraft = {
  stages: TicketStatus[];
  names: StageNames;
  treeNames: boolean;
  /** Where the tickets of each stage being turned off will go. */
  moves: Partial<Record<TicketStatus, TicketStatus>>;
};

export type TicketCounts = Partial<Record<TicketStatus, number>>;

/** Where a stage's tickets are offered to go when it is turned off. */
export const FALLBACK: Partial<Record<TicketStatus, TicketStatus>> = {
  pruning: "growing",
  flowering: "growing",
  dormant: "sapling",
  fallen: "seed",
};

/** The stages whose tickets are on their way to this one. */
const arrivals = (draft: StageDraft, to: TicketStatus) =>
  TICKET_STATUSES.filter((from) => draft.moves[from] === to);

const total = (stages: TicketStatus[], counts: TicketCounts) =>
  stages.reduce((sum, status) => sum + (counts[status] ?? 0), 0);

/** How many tickets will move here once this is saved. */
export const arriving = (draft: StageDraft, counts: TicketCounts, status: TicketStatus) =>
  total(arrivals(draft, status), counts);

/** How many tickets would need a new home if this stage were turned off now. */
export const waiting = (draft: StageDraft, counts: TicketCounts, status: TicketStatus) =>
  total([status, ...arrivals(draft, status)], counts);

/** Turns a stage on in its usual place: after the last one that normally comes before it. */
export function turnOn(draft: StageDraft, status: TicketStatus): StageDraft {
  const before = TICKET_STATUSES.slice(0, TICKET_STATUSES.indexOf(status));
  const at = Math.max(-1, ...before.map((each) => draft.stages.indexOf(each))) + 1;
  const moves = { ...draft.moves };
  delete moves[status];
  return { ...draft, stages: draft.stages.toSpliced(at, 0, status), moves };
}

/** Turns a stage off. `to` takes its tickets, and any that were already on their way to it. */
export function turnOff(draft: StageDraft, status: TicketStatus, to?: TicketStatus): StageDraft {
  const moves = { ...draft.moves };
  if (to) for (const from of [status, ...arrivals(draft, status)]) moves[from] = to;
  return { ...draft, stages: draft.stages.filter((each) => each !== status), moves };
}

/** Puts a stage at a position, counted from 0. */
export function place(draft: StageDraft, status: TicketStatus, at: number): StageDraft {
  const others = draft.stages.filter((each) => each !== status);
  return { ...draft, stages: others.toSpliced(at, 0, status) };
}

/** The stages that are on, back in the usual order. */
export const usualOrder = (stages: TicketStatus[]) => TICKET_STATUSES.filter((each) => stages.includes(each));

export const sameSettings = (a: StageDraft, b: StageDraft) =>
  a.treeNames === b.treeNames &&
  a.stages.join() === b.stages.join() &&
  TICKET_STATUSES.every((status) => (a.names[status]?.trim() ?? "") === (b.names[status]?.trim() ?? ""));
