"use client";

import { useActionState } from "react";
import { addTicket, type FormState } from "@/app/actions";
import { TICKET_PRIORITIES } from "@/lib/ticket-fields";

export function NewTicketForm({ projectKey, onDone }: { projectKey: string; onDone: () => void }) {
  const [state, action, pending] = useActionState(async (previous: FormState, form: FormData) => {
    const next = await addTicket(projectKey, previous, form);
    if (!next.error) onDone();
    return next;
  }, {});

  return (
    <form action={action} className="form">
      <label>
        Title
        <input name="title" required autoFocus maxLength={200} defaultValue={state.values?.title} />
      </label>
      <label>
        Description
        <textarea name="description" rows={3} defaultValue={state.values?.description} />
      </label>
      <label>
        Priority
        <select
          name="priority"
          key={state.values?.priority}
          defaultValue={state.values?.priority ?? "medium"}
        >
          {TICKET_PRIORITIES.map((priority) => (
            <option key={priority}>{priority}</option>
          ))}
        </select>
      </label>
      {state.error && <p role="alert" className="down">{state.error}</p>}
      <button className="primary" disabled={pending}>
        Create
      </button>
    </form>
  );
}
