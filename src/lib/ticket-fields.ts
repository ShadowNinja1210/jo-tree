/** Every stage a ticket can be in, in the usual order (JT-53). */
export const TICKET_STATUSES = [
  "seed",
  "sapling",
  "dormant",
  "growing",
  "pruning",
  "flowering",
  "tree",
  "fallen",
] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

/** The stages every project has, and all it has until others are added. */
export const DEFAULT_STAGES: readonly TicketStatus[] = ["seed", "sapling", "growing", "tree"];

/** A project's stages, in its own order. */
export const projectStages = (project: { stages?: string[] | null }) =>
  project.stages?.length ? (project.stages as TicketStatus[]) : [...DEFAULT_STAGES];

type StageSetup = { stages?: unknown; stageNames?: unknown; treeNames?: boolean | null };

/** A project's stages in its order, and what it calls them, for the website and the app. */
export function stageWords(project?: StageSetup) {
  const names = project?.stageNames as StageNames | undefined;
  const treeNames = project?.treeNames ?? true;
  const list = projectStages({ stages: project?.stages as string[] | undefined });
  return {
    list,
    // Where a ticket is set aside comes last in a list of places to move it.
    menu: [...list.filter((status) => !SET_ASIDE.includes(status)), ...list.filter((status) => SET_ASIDE.includes(status))],
    name: (status: TicketStatus) => shownStageName(status, names, treeNames),
    // The plain meaning explains a tree name, so plain names need none.
    hint: (status: TicketStatus) => (treeNames ? stageHint(status, names) : ""),
  };
}

/** Places a ticket waits or is given up, rather than steps on the way to Tree. */
export const SET_ASIDE: readonly TicketStatus[] = ["dormant", "fallen"];
/** The stages where someone is working on the ticket. */
export const WORKING: readonly TicketStatus[] = ["growing", "pruning", "flowering"];

/** A ticket's steps, which end at Tree wherever its column is, and what it can be set aside in. */
export const stagePaths = (stages: readonly TicketStatus[]) => ({
  steps: [...stages.filter((status) => status !== "tree" && !SET_ASIDE.includes(status)), "tree" as const],
  aside: stages.filter((status) => SET_ASIDE.includes(status)),
});

export const TICKET_PRIORITIES = ["low", "medium", "high", "veryhigh", "highest"] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];
export const PRIORITY_NAMES: Record<TicketPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  veryhigh: "Very high",
  highest: "Highest",
};

export const TICKET_TYPES = ["bug", "story", "task", "feature"] as const;
export type TicketType = (typeof TICKET_TYPES)[number];
/** What a ticket is when nobody says, including tickets made before types existed. */
export const DEFAULT_TYPE: TicketType = "task";

/** The plain meaning of each column, shown beside its name. */
export const STATUS_HINTS: Record<TicketStatus, string> = {
  seed: "Idea",
  sapling: "To do",
  growing: "In progress",
  pruning: "Review",
  flowering: "Testing",
  dormant: "On hold",
  tree: "Done",
  fallen: "Dropped",
};

/** A project's own names for its columns. A stage without one keeps the default. */
export type StageNames = Partial<Record<TicketStatus, string | null>>;
export const STAGE_NAME_LIMIT = 20;

export const defaultStageName = (status: TicketStatus) => status[0].toUpperCase() + status.slice(1);

export const stageName = (status: TicketStatus, names?: StageNames | null) =>
  names?.[status] || defaultStageName(status);

/** A custom name stands for the stage and its plain meaning, so nothing goes beside it. */
export const stageHint = (status: TicketStatus, names?: StageNames | null) =>
  names?.[status] ? "" : STATUS_HINTS[status];

/** The name a stage is shown under: the project's own, else the tree name or the plain one. */
export const shownStageName = (status: TicketStatus, names: StageNames | null | undefined, treeNames: boolean) =>
  names?.[status]?.trim() || (treeNames ? defaultStageName(status) : STATUS_HINTS[status]);

/** The name two of these stages would both be shown under, if any. Case is ignored. */
export function sharedStageName(stages: TicketStatus[], names: StageNames | null | undefined, treeNames: boolean) {
  const seen = new Set<string>();
  for (const status of stages) {
    const shown = shownStageName(status, names, treeNames);
    if (seen.has(shown.toLowerCase())) return shown;
    seen.add(shown.toLowerCase());
  }
}
