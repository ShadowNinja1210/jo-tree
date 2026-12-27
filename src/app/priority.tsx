import type { ComponentProps } from "react";
import { PRIORITY_SHAPES } from "@/lib/shapes";
import { PRIORITY_NAMES, TICKET_PRIORITIES, type TicketPriority } from "@/lib/ticket-fields";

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
          d={PRIORITY_SHAPES[priority]}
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
