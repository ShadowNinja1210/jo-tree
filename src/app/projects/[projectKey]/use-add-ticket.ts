"use client";

import { useRouter } from "next/navigation";
import { addTicket, type FormState } from "@/app/actions";
import type { TicketStatus } from "@/lib/ticket-fields";
import { notify } from "./toast";

/** Creates a ticket and says where it went, with a way to open it. */
export function useAddTicket(projectKey: string) {
  const router = useRouter();

  return async (previous: FormState, form: FormData) => {
    const next = await addTicket(projectKey, previous, form);
    if (next.key) {
      const status = (form.get("status") ?? "seed") as TicketStatus;
      notify({
        text: `${next.key} added to ${status[0].toUpperCase() + status.slice(1)}`,
        added: status,
        action: "Open",
        run: () => router.push(`/projects/${projectKey}/tickets/${next.key}`, { scroll: false }),
      });
    }
    return next;
  };
}
