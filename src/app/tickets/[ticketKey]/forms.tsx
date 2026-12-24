"use client";

import { useActionState } from "react";
import { postComment, removeTicket, saveTicket } from "@/app/actions";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/ticket-fields";

type Ticket = {
  key: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
};

export function EditTicketForm({ ticket, version }: { ticket: Ticket; version: string }) {
  const [state, action, pending] = useActionState(saveTicket.bind(null, ticket.key), {});
  const shown = { ...ticket, ...state.values };

  return (
    <form action={action} className="card form">
      {/* Remount the fields when the saved ticket changes, so they show the new values. */}
      <fieldset key={version + JSON.stringify(state.values)} className="fields">
        <label>
          Title
          <input name="title" required maxLength={200} defaultValue={shown.title} />
        </label>
        <label>
          Description
          <textarea name="description" rows={6} defaultValue={shown.description} />
        </label>
        <label>
          Status
          <select name="status" defaultValue={shown.status}>
            {TICKET_STATUSES.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>
        <label>
          Priority
          <select name="priority" defaultValue={shown.priority}>
            {TICKET_PRIORITIES.map((priority) => (
              <option key={priority}>{priority}</option>
            ))}
          </select>
        </label>
      </fieldset>
      {state.error && <p role="alert" className="down">{state.error}</p>}
      <button disabled={pending}>Save changes</button>
    </form>
  );
}

export function CommentForm({ ticketKey }: { ticketKey: string }) {
  const [state, action, pending] = useActionState(postComment.bind(null, ticketKey), {});

  return (
    <form action={action} className="form">
      <label>
        New comment
        <textarea name="body" rows={3} required defaultValue={state.values?.body} />
      </label>
      {state.error && <p role="alert" className="down">{state.error}</p>}
      <button disabled={pending}>Add comment</button>
    </form>
  );
}

export function DeleteTicket({ ticketKey }: { ticketKey: string }) {
  const [state, action, pending] = useActionState(removeTicket.bind(null, ticketKey), {});

  // Two steps, so one stray tap cannot delete a ticket.
  return (
    <details>
      <summary className="card down">Delete ticket</summary>
      <form action={action} className="form">
        <p>This removes {ticketKey} and its comments. It cannot be undone.</p>
        {state.error && <p role="alert" className="down">{state.error}</p>}
        <button disabled={pending}>Yes, delete {ticketKey}</button>
      </form>
    </details>
  );
}
