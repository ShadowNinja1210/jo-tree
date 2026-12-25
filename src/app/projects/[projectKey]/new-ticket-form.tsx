"use client";

import { useActionState } from "react";
import { addTicket, type FormState } from "@/app/actions";
import { TICKET_PRIORITIES } from "@/lib/ticket-fields";

/** A title is enough. Description and priority are one tap away. */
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
        <input
          name="title"
          required
          autoFocus
          maxLength={200}
          enterKeyHint="go"
          defaultValue={state.values?.title}
        />
      </label>
      <p className="hint">Goes to Seed</p>
      <details open={Boolean(state.values?.description)}>
        <summary>Description and priority</summary>
        <div className="form">
          <label>
            Description
            <textarea name="description" rows={4} defaultValue={state.values?.description} />
          </label>
          <label>
            Priority
            <select
              name="priority"
              key={state.values?.priority}
              defaultValue={state.values?.priority ?? "medium"}
            >
              {TICKET_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority[0].toUpperCase() + priority.slice(1)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </details>
      {state.error && <p role="alert" className="down">{state.error}</p>}
      <div className="buttons">
        <button type="button" onClick={onDone}>
          Cancel
        </button>
        <button className="primary" disabled={pending}>
          {pending ? "Saving" : "Create"}
        </button>
      </div>
    </form>
  );
}
