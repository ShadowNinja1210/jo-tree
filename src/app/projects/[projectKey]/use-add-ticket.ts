"use client";

import { useRouter } from "next/navigation";
import { addTicket, type FormState } from "@/app/actions";
import { type Card, filterCards } from "@/lib/board";
import { DEFAULT_TYPE, type TicketStatus } from "@/lib/ticket-fields";
import { useStages } from "./stages";
import { notify } from "./toast";

/** Whether the filters in the address would leave the new ticket off the board. */
function hidden(key: string, form: FormData) {
  const params = new URL(window.location.href).searchParams;
  const card = {
    key,
    title: String(form.get("title") ?? ""),
    priority: form.get("priority") || "medium",
    type: form.get("type") || DEFAULT_TYPE,
  } as Card;
  const [query, priority, type] = ["q", "priority", "type"].map((name) => params.get(name) ?? "");
  return filterCards([card], query, priority, type).length === 0;
}

/** Creates a ticket and says where it went, with a way to open it. */
export function useAddTicket(projectKey: string) {
  const router = useRouter();
  const stages = useStages();

  return async (previous: FormState, form: FormData) => {
    const next = await addTicket(projectKey, previous, form);
    if (next.key) {
      const status = (form.get("status") ?? "seed") as TicketStatus;
      notify({
        text: `${next.key} added to ${stages.name(status)}${
          hidden(next.key, form) ? ", but your filters hide it" : ""
        }`,
        added: status,
        action: "Open",
        run: () => router.push(`/projects/${projectKey}/tickets/${next.key}`, { scroll: false }),
      });
    }
    return next;
  };
}
