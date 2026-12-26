import { BookmarkSimpleIcon, BugIcon, CheckSquareIcon, LightningIcon } from "@phosphor-icons/react/ssr";
import type { TicketType } from "@/lib/ticket-fields";

const ICONS = { bug: BugIcon, story: BookmarkSimpleIcon, task: CheckSquareIcon, feature: LightningIcon };

export const typeName = (type: TicketType) => type[0].toUpperCase() + type.slice(1);

/**
 * Each type has its own shape as well as its colour. The name shows on hover and is read out,
 * unless the word is already written beside the icon (`decorative`).
 */
export function TypeIcon({ type, decorative }: { type: TicketType; decorative?: boolean }) {
  const Icon = ICONS[type];
  const name = typeName(type);
  return (
    <span
      className={`type-mark ${type}`}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": name, title: name })}
    >
      <Icon size={14} weight="fill" aria-hidden />
    </span>
  );
}
