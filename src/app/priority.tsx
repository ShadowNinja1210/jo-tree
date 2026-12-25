import { ArrowDownIcon, ArrowUpIcon, MinusIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import type { TicketPriority } from "@/lib/ticket-fields";

const ICONS = { low: ArrowDownIcon, medium: MinusIcon, high: ArrowUpIcon, urgent: WarningCircleIcon };

/** Icon plus the word, so colour is never the only signal. */
export function Priority({ priority, iconOnly }: { priority: TicketPriority; iconOnly?: boolean }) {
  const Icon = ICONS[priority];
  return (
    <span className={`priority ${priority}`}>
      <Icon size={14} aria-hidden />
      {!iconOnly && priority}
    </span>
  );
}
