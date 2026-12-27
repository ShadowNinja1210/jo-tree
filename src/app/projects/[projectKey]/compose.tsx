"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { FormState } from "@/app/actions";
import type { TicketStatus } from "@/lib/ticket-fields";
import { useStages } from "./stages";
import { useAddTicket } from "./use-add-ticket";

type Props = { projectKey: string; status: TicketStatus; close: () => void };

/** The box at the foot of a column. It stays open, so several tickets can be typed in a row. */
export function Compose({ projectKey, status, close }: Props) {
  const add = useAddTicket(projectKey);
  const stages = useStages();
  const [title, setTitle] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const [state, action, pending] = useActionState(async (previous: FormState, form: FormData) => {
    const next = await add(previous, form);
    if (!next.error) setTitle("");
    return next;
  }, {});

  // The new card lands above the box, which may push it out of view.
  useEffect(() => {
    field.current?.focus({ preventScroll: true });
    field.current?.form?.scrollIntoView({ block: "nearest" });
  }, [state]);

  return (
    <form action={action} className="compose on-desktop">
      <textarea
        ref={field}
        name="title"
        rows={2}
        required
        maxLength={200}
        aria-label={`Title for a new ticket in ${stages.name(status)}`}
        placeholder="What needs to be done?"
        value={title}
        onChange={(event) => setTitle(event.target.value.replace(/\n/g, " "))}
        onKeyDown={(event) => {
          if (event.key === "Escape") close();
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            if (title.trim() && !pending) event.currentTarget.form?.requestSubmit();
          }
        }}
      />
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="priority" value="medium" />
      {state.error && <p role="alert" className="down">{state.error}</p>}
      <div>
        <button type="button" className="ghost" onClick={close}>
          Cancel
        </button>
        <button className="primary" disabled={pending}>
          {pending ? "Saving" : "Create"}
        </button>
      </div>
    </form>
  );
}
