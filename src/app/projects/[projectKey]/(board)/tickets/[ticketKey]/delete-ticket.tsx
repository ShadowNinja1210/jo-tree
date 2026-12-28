"use client";

import { TrashIcon } from "@phosphor-icons/react/ssr";
import { useActionState } from "react";
import { removeTicket } from "@/app/actions";
import { Dialog } from "@/app/dialog";

type Props = { ticketKey: string; comments: number; files: number };

export function DeleteTicket({ ticketKey, comments, files }: Props) {
  const [state, action, pending] = useActionState(removeTicket.bind(null, ticketKey), {});
  const counted = (count: number, what: string) => count && `${count} ${what}${count === 1 ? "" : "s"}`;
  const extras = [counted(comments, "comment"), counted(files, "file")].filter(Boolean).join(" and ");
  const lost = extras && ` and its ${extras}`;

  return (
    <Dialog
      title={`Delete ${ticketKey}?`}
      triggerClass="ghost warn delete"
      trigger={
        <>
          <TrashIcon size={18} aria-hidden />
          Delete ticket
        </>
      }
    >
      {(close) => (
        <form action={action} className="form">
          <p>
            This removes the ticket{lost}. It cannot be undone.
          </p>
          {state.error && <p role="alert" className="down">{state.error}</p>}
          <div className="buttons">
            <button type="button" onClick={close}>
              Cancel
            </button>
            <button className="danger" disabled={pending}>
              Delete ticket
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
