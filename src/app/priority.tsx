import type { ComponentProps } from "react";
import { PRIORITY_NAMES, TICKET_PRIORITIES, type TicketPriority } from "@/lib/ticket-fields";

// One line, two lines, then one, two and three arrows. Drawn here so the five match.
const SHAPES: Record<TicketPriority, string> = {
  low: "M3 8h10",
  medium: "M3 5.5h10M3 10.5h10",
  high: "M3 10.5l5-5 5 5",
  veryhigh: "M3 8.5l5-4 5 4M3 12.5l5-4 5 4",
  highest: "M3 6.5l5-4 5 4M3 10.5l5-4 5 4M3 14.5l5-4 5 4",
};

/**
 * Each level has its own shape as well as its colour. The name shows on hover and is read out,
 * unless the word is already written beside the icon (`decorative`).
 */
export function PriorityIcon({
  priority,
  decorative,
}: {
  priority: TicketPriority;
  decorative?: boolean;
}) {
  const name = `${PRIORITY_NAMES[priority]} priority`;
  return (
    <span
      className={`priority-mark ${priority}`}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": name, title: name })}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
        <path
          d={SHAPES[priority]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/** The five levels as options of a select, highest first. */
export const priorityOptions = [...TICKET_PRIORITIES].reverse().map((priority) => (
  <option key={priority} value={priority}>
    {PRIORITY_NAMES[priority]}
  </option>
));

/** A select with the chosen level's icon in it. An option list cannot hold icons. */
export function PriorityPick({
  chosen,
  children,
}: {
  chosen: string;
  children: ComponentProps<"span">["children"];
}) {
  const known = TICKET_PRIORITIES.find((priority) => priority === chosen);
  return (
    <span className="filter-pick">
      {known && <PriorityIcon priority={known} decorative />}
      {children}
    </span>
  );
}
