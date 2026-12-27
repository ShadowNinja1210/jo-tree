export const TICKET_STATUSES = ["seed", "sapling", "growing", "tree"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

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
  tree: "Done",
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
