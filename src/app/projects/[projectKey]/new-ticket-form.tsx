"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import { GrowthMark } from "@/app/growth-mark";
import { typeName } from "@/app/ticket-type";
import { DEFAULT_TYPE, TICKET_PRIORITIES, TICKET_TYPES } from "@/lib/ticket-fields";
import { useAddTicket } from "./use-add-ticket";

/** A title is enough. Description and priority are one tap away. */
type Props = { projectKey: string; onDone: () => void };

export function NewTicketForm({ projectKey, onDone }: Props) {
  const add = useAddTicket(projectKey);
  const [state, action, pending] = useActionState(async (previous: FormState, form: FormData) => {
    const next = await add(previous, form);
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
      <label>
        Type
        <select name="type" key={state.values?.type} defaultValue={state.values?.type ?? DEFAULT_TYPE}>
          {TICKET_TYPES.map((type) => (
            <option key={type} value={type}>
              {typeName(type)}
            </option>
          ))}
        </select>
      </label>
      <p className="hint goes">
        <GrowthMark status="seed" filled={false} decorative />
        Goes to Seed
      </p>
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
