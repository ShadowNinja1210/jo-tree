export const TICKET_STATUSES = ["seed", "sapling", "growing", "tree"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

/** The plain meaning of each column, shown beside its name. */
export const STATUS_HINTS: Record<TicketStatus, string> = {
  seed: "Idea",
  sapling: "To do",
  growing: "In progress",
  tree: "Done",
};
