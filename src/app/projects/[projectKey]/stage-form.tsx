"use client";

import { useActionState, useState } from "react";
import { saveStageNames, type StagesState } from "@/app/actions";
import { GrowthMark } from "@/app/growth-mark";
import {
  defaultStageName,
  STAGE_NAME_LIMIT,
  type StageNames,
  TICKET_STATUSES,
  type TicketStatus,
} from "@/lib/ticket-fields";

type Props = { projectKey: string; names: StageNames };

export function StageForm({ projectKey, names }: Props) {
  const [values, setValues] = useState(names);
  const [stored, setStored] = useState(names);
  const [state, action, pending] = useActionState(async (previous: StagesState, form: FormData) => {
    const next = await saveStageNames(projectKey, previous, form);
    // Show what was stored, such as a name without the spaces around it.
    if (next.saved) {
      setValues(next.saved);
      setStored(next.saved);
    }
    return next;
  }, {});
  const changed = TICKET_STATUSES.some((status) => (values[status] ?? "") !== (stored[status] ?? ""));
  const set = (status: TicketStatus, value: string) => setValues((old) => ({ ...old, [status]: value }));

  return (
    <form action={action} className="panel-form">
      <h2>Stage names</h2>
      {TICKET_STATUSES.map((status) => (
        <label key={status}>
          <span className="stage-label">
            <GrowthMark status={status} filled={false} decorative />
            {defaultStageName(status)}
          </span>
          <input
            name={status}
            maxLength={STAGE_NAME_LIMIT}
            autoComplete="off"
            placeholder={defaultStageName(status)}
            value={values[status] ?? ""}
            onChange={(event) => set(status, event.target.value)}
          />
        </label>
      ))}
      <p className="hint">Leave a box empty to keep the default name. Order, colours and icons stay the same.</p>
      {state.error && <p role="alert" className="down">{state.error}</p>}
      <div className="buttons">
        <span role="status" className="ok">
          {state.saved && !changed && !pending ? "Saved" : ""}
        </span>
        <button className="primary" disabled={pending || !changed}>
          {pending ? "Saving" : "Save names"}
        </button>
      </div>
    </form>
  );
}
