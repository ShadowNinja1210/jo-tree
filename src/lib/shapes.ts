// Drawings the website and the app share.
import type { TicketPriority } from "./ticket-fields";

export type BuildState = "passing" | "running" | "failing";

/** One line, two lines, then one, two and three arrows, in a 16 by 16 box. */
export const PRIORITY_SHAPES: Record<TicketPriority, string> = {
  low: "M3 8h10",
  medium: "M3 5.5h10M3 10.5h10",
  high: "M3 10.5l5-5 5 5",
  veryhigh: "M3 8.5l5-4 5 4M3 12.5l5-4 5 4",
  highest: "M3 6.5l5-4 5 4M3 10.5l5-4 5 4M3 14.5l5-4 5 4",
};

// The tree of a finished ticket, which is also JoTree's mark, in a 24 by 24 box.
export const TREE_CROWN =
  "M12 1.800c3.400 0 5.900 2 6.400 4.800 2.100.6 3.400 2.400 3.400 4.500 0 2.900-2.200 4.900-5.100 4.900H7.300c-2.900 0-5.100-2-5.100-4.900 0-2.100 1.300-3.900 3.400-4.500C6.100 3.800 8.600 1.800 12 1.800Z";
export const TREE_FRUIT = [
  [7.4, 11.2],
  [16.6, 11.2],
  [12, 11.7],
  [9.6, 6.9],
  [14.4, 6.9],
];
