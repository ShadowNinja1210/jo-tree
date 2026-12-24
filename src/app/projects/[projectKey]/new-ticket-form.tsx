"use client";

import { useActionState } from "react";
import { addTicket } from "@/app/actions";
import { TICKET_PRIORITIES } from "@/lib/ticket-fields";

export function NewTicketForm({ projectKey }: { projectKey: string }) {
  const [state, action, pending] = useActionState(addTicket.bind(null, projectKey), {});

  return (
    <details>
      <summary className="card">New ticket</summary>
      <form action={action} className="card form">
        <label>
          Title
          <input name="title" required maxLength={200} defaultValue={state.values?.title} />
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
        <button disabled={pending}>Add ticket</button>
      </form>
    </details>
  );
}
